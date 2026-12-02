import json
import sys
import time
import urllib.error
import urllib.request


def write_policy(base_url, policy_path):
    policy = {
        "source_id": "controlled-store",
        "host": "127.0.0.1",
        "base_url": base_url,
        "category": "controlled-products",
        "allowed_paths": ["/categories/printing", "/categories/other", "/store", "/offer/1", "/offer/2"],
        "allow_query": False,
        "allow_redirects": False,
        "minimum_interval_seconds": 10,
        "active_offer_limit": 100,
        "discovery_mode": "category",
        "entry_urls": [base_url + "/categories/printing"],
    }
    with open(policy_path, "x", encoding="utf-8") as policy_file:
        json.dump(policy, policy_file)


def read_offer(url):
    with urllib.request.urlopen(url, timeout=1) as response:
        return response.read().decode()


def check_offers(base_url):
    for attempt in range(50):
        try:
            first = read_offer(base_url + "/offer/1")
            break
        except urllib.error.URLError:
            if attempt == 49:
                raise
            time.sleep(0.1)

    second = read_offer(base_url + "/offer/2")
    for body, offer_id, price in ((first, "offer-1", "100.00"), (second, "offer-2", "120.00")):
        for value in (offer_id, price, 'data-gtin="00012345600012"', 'data-variant="blue"', 'data-package="single"', 'data-units="1"'):
            if value not in body:
                raise SystemExit("Controlled store returned an incorrect offer")


if __name__ == "__main__":
    store_url, destination = sys.argv[1:]
    write_policy(store_url, destination)
    check_offers(store_url)
