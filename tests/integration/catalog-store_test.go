package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestControlledStore(t *testing.T) {
	store := newControlledStore()
	request := func(method, path, body string) *httptest.ResponseRecorder {
		t.Helper()
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		req.RemoteAddr = "127.0.0.1:12345"
		rec := httptest.NewRecorder()
		store.ServeHTTP(rec, req)
		return rec
	}
	category := request(http.MethodGet, "/categories/printing", "")
	if category.Code != http.StatusOK || !strings.Contains(category.Body.String(), "/offer/1") || strings.Contains(category.Body.String(), "/store/offer/3") {
		t.Fatal("category listing differs")
	}
	storewide := request(http.MethodGet, "/store", "")
	if !strings.Contains(storewide.Body.String(), "/store/offer/3") || !strings.Contains(storewide.Body.String(), "/outside/4") {
		t.Fatal("store listing differs")
	}
	updated := request(http.MethodPost, "/control", `{"path":"/offer/1","price":"45.67","stock":"unavailable","status":429,"retry_after":"30"}`)
	if updated.Code != http.StatusOK {
		t.Fatalf("control status: %d", updated.Code)
	}
	fault := request(http.MethodGet, "/offer/1", "")
	if fault.Code != http.StatusTooManyRequests || fault.Header().Get("Retry-After") != "30" {
		t.Fatal("fault differs")
	}
	reset := request(http.MethodPost, "/control", `{"path":"/offer/1","status":0,"retry_after":""}`)
	if reset.Code != http.StatusOK {
		t.Fatal("reset failed")
	}
	offer := request(http.MethodGet, "/offer/1", "")
	if !strings.Contains(offer.Body.String(), `data-price="45.67"`) || !strings.Contains(offer.Body.String(), `data-stock="unavailable"`) {
		t.Fatal("offer fields differ")
	}
	counts := request(http.MethodGet, "/control/requests", "")
	if !strings.Contains(counts.Body.String(), `"/offer/1":2`) {
		t.Fatal("request count differs")
	}
	invalid := request(http.MethodPost, "/control", `{"path":"/offer/1","price":"10.00","stock":"bad"}`)
	if invalid.Code != http.StatusBadRequest {
		t.Fatal("invalid update succeeded")
	}
	if !strings.Contains(request(http.MethodGet, "/offer/1", "").Body.String(), `data-price="45.67"`) {
		t.Fatal("invalid update changed the offer")
	}
	captcha := request(http.MethodPost, "/control", `{"path":"/offer/2","delay_ms":1,"captcha":true}`)
	if captcha.Code != http.StatusOK || !strings.Contains(request(http.MethodGet, "/offer/2", "").Body.String(), "captcha") {
		t.Fatal("captcha control differs")
	}
	req := httptest.NewRequest(http.MethodPost, "/control", strings.NewReader(`{"path":"/offer/1"}`))
	req.RemoteAddr = "192.0.2.1:12345"
	denied := httptest.NewRecorder()
	store.ServeHTTP(denied, req)
	if denied.Code != http.StatusForbidden {
		t.Fatal("remote control succeeded")
	}
}
