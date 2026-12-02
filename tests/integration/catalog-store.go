package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"html"
	"io"
	"log"
	"net"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
)

type offerState struct {
	ID         string `json:"id"`
	Price      string `json:"price"`
	Stock      string `json:"stock"`
	DelayMS    int    `json:"delay_ms"`
	Status     int    `json:"status"`
	RetryAfter string `json:"retry_after"`
	Captcha    bool   `json:"captcha"`
}

var pricePattern = regexp.MustCompile(`^[0-9]+(?:\.[0-9]{1,2})?$`)

type offerUpdate struct {
	Path       string  `json:"path"`
	Price      *string `json:"price"`
	Stock      *string `json:"stock"`
	DelayMS    *int    `json:"delay_ms"`
	Status     *int    `json:"status"`
	RetryAfter *string `json:"retry_after"`
	Captcha    *bool   `json:"captcha"`
}

type controlledStore struct {
	mu     sync.Mutex
	offers map[string]offerState
	counts map[string]int
}

func newControlledStore() *controlledStore {
	return &controlledStore{offers: map[string]offerState{
		"/offer/1":                   {ID: "offer-1", Price: "100.00", Stock: "available"},
		"/offer/2":                   {ID: "offer-2", Price: "120.00", Stock: "available"},
		"/store/offer/3":             {ID: "offer-3", Price: "140.00", Stock: "available"},
		"/outside/4":                 {ID: "offer-4", Price: "160.00", Stock: "available"},
		"/categories/printing/robot-1": {ID: "offer-5", Price: "180.00", Stock: "available"},
		"/categories/printing/robot-2": {ID: "offer-6", Price: "200.00", Stock: "available"},
		"/categories/other/robot-3":    {ID: "offer-7", Price: "220.00", Stock: "available"},
		"/store/robot-4":               {ID: "offer-8", Price: "240.00", Stock: "available"},
	}, counts: make(map[string]int)}
}

func (s *controlledStore) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path == "/control" || r.URL.Path == "/control/requests" {
		s.control(w, r)
		return
	}
	s.mu.Lock()
	s.counts[r.URL.Path]++
	offer, found := s.offers[r.URL.Path]
	s.mu.Unlock()
	if r.Method != http.MethodGet {
		http.Error(w, "Use an allowed method", http.StatusMethodNotAllowed)
		return
	}
	if found {
		if offer.DelayMS > 0 {
			timer := time.NewTimer(time.Duration(offer.DelayMS) * time.Millisecond)
			defer timer.Stop()
			select {
			case <-timer.C:
			case <-r.Context().Done():
				return
			}
		}
		if offer.RetryAfter != "" {
			w.Header().Set("Retry-After", offer.RetryAfter)
		}
		if offer.Status != 0 {
			http.Error(w, http.StatusText(offer.Status), offer.Status)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		if offer.Captcha {
			_, _ = io.WriteString(w, "<!doctype html><html><body>captcha</body></html>")
			return
		}
		_, _ = fmt.Fprintf(w, `<!doctype html><html><body><article data-id="%s" data-gtin="00012345600012" data-variant="blue" data-package="single" data-units="1" data-stock="%s" data-currency="BRL" data-price="%s" data-payment="pix">Controlled offer</article></body></html>`, html.EscapeString(offer.ID), html.EscapeString(offer.Stock), html.EscapeString(offer.Price))
		return
	}
	var links []string
	switch r.URL.Path {
	case "/categories/printing":
		links = []string{"/offer/1", "/offer/2", "/categories/printing/robot-1", "/categories/printing/robot-2", "/categories/other/robot-3"}
	case "/categories/other":
		links = []string{"/store/offer/3", "/categories/other/robot-3"}
	case "/store":
		links = []string{"/offer/1", "/offer/2", "/store/offer/3", "/outside/4", "/categories/printing/robot-1", "/categories/printing/robot-2", "/categories/other/robot-3", "/store/robot-4"}
	default:
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_, _ = io.WriteString(w, "<!doctype html><html><body>")
	for _, link := range links {
		_, _ = fmt.Fprintf(w, `<a href="%s">Offer</a>`, link)
	}
	_, _ = io.WriteString(w, "</body></html>")
}

func (s *controlledStore) control(w http.ResponseWriter, r *http.Request) {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil || net.ParseIP(host) == nil || !net.ParseIP(host).IsLoopback() {
		http.Error(w, "Use a local connection", http.StatusForbidden)
		return
	}
	if r.URL.Path == "/control/requests" && r.Method == http.MethodGet {
		s.mu.Lock()
		defer s.mu.Unlock()
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(s.counts)
		return
	}
	if r.URL.Path != "/control" || r.Method != http.MethodPost {
		http.Error(w, "Use an allowed method", http.StatusMethodNotAllowed)
		return
	}
	var update offerUpdate
	decoder := json.NewDecoder(io.LimitReader(r.Body, 4096))
	decoder.DisallowUnknownFields()
	if decoder.Decode(&update) != nil || decoder.Decode(&struct{}{}) != io.EOF {
		http.Error(w, "Correct the input", http.StatusBadRequest)
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	state, found := s.offers[update.Path]
	if !found {
		http.NotFound(w, r)
		return
	}
	if update.Price != nil {
		price, err := strconv.ParseFloat(*update.Price, 64)
		if err != nil || price <= 0 || !pricePattern.MatchString(*update.Price) {
			http.Error(w, "Correct the input", http.StatusBadRequest)
			return
		}
		state.Price = *update.Price
	}
	if update.Stock != nil {
		if *update.Stock != "available" && *update.Stock != "unavailable" && *update.Stock != "unknown" {
			http.Error(w, "Correct the input", http.StatusBadRequest)
			return
		}
		state.Stock = *update.Stock
	}
	if update.DelayMS != nil {
		if *update.DelayMS < 0 || *update.DelayMS > 30000 {
			http.Error(w, "Correct the input", http.StatusBadRequest)
			return
		}
		state.DelayMS = *update.DelayMS
	}
	if update.Status != nil {
		if *update.Status != 0 && (*update.Status < 400 || *update.Status > 599) {
			http.Error(w, "Correct the input", http.StatusBadRequest)
			return
		}
		state.Status = *update.Status
	}
	if update.RetryAfter != nil {
		if strings.ContainsAny(*update.RetryAfter, "\r\n") {
			http.Error(w, "Correct the input", http.StatusBadRequest)
			return
		}
		state.RetryAfter = *update.RetryAfter
	}
	if update.Captcha != nil {
		state.Captcha = *update.Captcha
	}
	s.offers[update.Path] = state
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(state)
}

func main() {
	address := flag.String("address", "127.0.0.1:0", "listen address")
	flag.Parse()
	log.Fatal(http.ListenAndServe(*address, newControlledStore()))
}
