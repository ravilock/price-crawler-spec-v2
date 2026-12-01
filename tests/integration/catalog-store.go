package main

import (
	"flag"
	"log"
	"net/http"
)

func main() {
	address := flag.String("address", "127.0.0.1:0", "listen address")
	flag.Parse()
	mux := http.NewServeMux()
	mux.HandleFunc("/offer/1", offer("offer-1", "100.00"))
	mux.HandleFunc("/offer/2", offer("offer-2", "120.00"))
	log.Fatal(http.ListenAndServe(*address, mux))
}

func offer(id, price string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write([]byte(`<!doctype html><html><body><article data-id="` + id + `" data-gtin="00012345600012" data-variant="blue" data-package="single" data-units="1" data-stock="available" data-currency="BRL" data-price="` + price + `" data-payment="pix">Controlled offer</article></body></html>`))
	}
}
