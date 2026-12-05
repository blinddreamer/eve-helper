package com.example.pandatribe.controllers;

import com.example.pandatribe.services.LoyaltyService;
import com.example.pandatribe.utils.PerClientRateLimit;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/api/v1/loyalty")
public class EveLoyaltyController {

    private final LoyaltyService loyaltyService;
    // A search can price up to LoyaltyService.SEARCH_LIMIT offers, each a few uncached ESI fetches, and every new
    // query misses the caches
    static final int SEARCHES_PER_MINUTE = 30;
    private final PerClientRateLimit searchLimit = new PerClientRateLimit(SEARCHES_PER_MINUTE,
            "Too many LP store searches from your connection. Wait a minute and try again.");
    // A store nobody opened in 15 minutes is priced cold (a few hundred ESI lookups); stepping through all 181 shouldn't
    // be scriptable. Only browsers call these two: the Next server would share one limit for everyone.
    static final int STORES_PER_MINUTE = 30;
    private final PerClientRateLimit storeLimit = new PerClientRateLimit(STORES_PER_MINUTE,
            "Too many LP stores opened from your connection. Wait a minute and try again.");

    /** Corporations that have an LP store, by name. Empty for the first minute after a restart. */
    @GetMapping("/corporations")
    public ResponseEntity<List<LoyaltyService.Corporation>> getCorporations() {
        return ResponseEntity.ok(loyaltyService.getCorporations());
    }

    /** A store's offers with Jita prices. The first view of a store in 15 minutes can take a while. */
    @GetMapping("/corporations/{corporationId}/offers")
    public ResponseEntity<List<LoyaltyService.PricedOffer>> getOffers(@PathVariable Integer corporationId, HttpServletRequest http) {
        storeLimit.check(http);
        return ResponseEntity.ok(loyaltyService.getOffers(corporationId));
    }

    /** A store's offers by name, without prices: instant, so a page can render the store while prices load. */
    @GetMapping("/corporations/{corporationId}/catalog")
    public ResponseEntity<List<LoyaltyService.PricedOffer>> getCatalog(@PathVariable Integer corporationId) {
        return ResponseEntity.ok(loyaltyService.getCatalog(corporationId));
    }

    /** Offers in every store whose item name contains q (at least 3 letters), with prices. */
    @GetMapping("/search")
    public ResponseEntity<LoyaltyService.SearchResult> search(@RequestParam String q, HttpServletRequest http) {
        searchLimit.check(http);
        return ResponseEntity.ok(loyaltyService.search(q));
    }

    /** The LP stores that sell an item, for the market page. */
    @GetMapping("/types/{typeId}/stores")
    public ResponseEntity<List<LoyaltyService.StoreRef>> getStoresSelling(@PathVariable Integer typeId) {
        return ResponseEntity.ok(loyaltyService.getStoresSelling(typeId));
    }
}
