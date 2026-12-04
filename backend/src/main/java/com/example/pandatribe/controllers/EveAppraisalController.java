package com.example.pandatribe.controllers;

import com.example.pandatribe.logging.JsonLogger;
import com.example.pandatribe.models.dbmodels.appraisal.AppraisalData;
import com.example.pandatribe.models.requests.AppraisalRequest;
import com.example.pandatribe.models.results.CompressResult;
import com.example.pandatribe.models.results.ReprocessResult;
import com.example.pandatribe.services.contracts.AppraisalService;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

@RestController
@AllArgsConstructor
@RequestMapping("/api/v1/appraisal")
public class  EveAppraisalController {
    private static final Logger LOGGER = LoggerFactory.getLogger(EveAppraisalController.class);
    private final JsonLogger jsonLogger;
    private final AppraisalService appraisalService;
    // Each appraisal can trigger up to 1000 ESI fetches; a flood would burn ESI's error limit for the whole server.
    // ponytail: in-memory, one-minute windows per client IP; move to the proxy/Cloudflare if this runs on several nodes.
    static final int APPRAISALS_PER_MINUTE = 10;
    private final Cache<String, AtomicInteger> appraisalsPerClient = Caffeine.newBuilder()  //NOSONAR
            .expireAfterWrite(1, TimeUnit.MINUTES)
            .maximumSize(50_000)
            .build();

    @PostMapping()
    public ResponseEntity<String> getAppraisalPrices(@RequestBody AppraisalRequest request, HttpServletRequest http){
        int recent = appraisalsPerClient.asMap().computeIfAbsent(clientIp(http), ip -> new AtomicInteger()).incrementAndGet();
        if (recent > APPRAISALS_PER_MINUTE) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many appraisals from your connection. Wait a minute and try again.");
        }
        String requestId = UUID.randomUUID().toString();
        LOGGER.info("REQUEST for appraisal with id {} received: ",requestId);
        jsonLogger.println(request);
        String appraisalResult = appraisalService.generateAppraisalResult(request);
        LOGGER.info("RESPONSE for appraisal with id {} ready - {}: ",requestId, appraisalResult);
        return ResponseEntity.ok(appraisalResult);
    }

    /** The API sits behind Cloudflare, so the socket address is a Cloudflare edge; it passes the visitor's IP in this header. */
    private static String clientIp(HttpServletRequest http) {
        String cloudflare = http.getHeader("CF-Connecting-IP");
        return cloudflare != null && !cloudflare.isBlank() ? cloudflare : http.getRemoteAddr();
    }

    @GetMapping("/{id}")
    public ResponseEntity<AppraisalData> getAppraisalPrices(@PathVariable String id){
        LOGGER.info("REQUEST for appraisal with id {} received: ", id);
        AppraisalData appraisalResult = appraisalService.getAppraisalResult(id);
        LOGGER.info("RESPONSE for appraisal with id {} ready: ", id);
        jsonLogger.println(appraisalResult);
        return ResponseEntity.ok(appraisalResult);
    }

    @GetMapping("/{id}/reprocess")
    public ResponseEntity<ReprocessResult> getReprocessResult(
            @PathVariable String id,
            @RequestParam(defaultValue = "0.875") Double efficiency) {
        LOGGER.info("REQUEST for reprocess on appraisal {} efficiency={}", id, efficiency);
        return ResponseEntity.ok(appraisalService.getReprocessResult(id, efficiency));
    }

    @GetMapping("/{id}/compress")
    public ResponseEntity<CompressResult> getCompressResult(@PathVariable String id) {
        LOGGER.info("REQUEST for compress on appraisal {}", id);
        return ResponseEntity.ok(appraisalService.getCompressResult(id));
    }

}
