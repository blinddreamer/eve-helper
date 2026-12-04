package com.example.pandatribe.exceptions;

import com.example.pandatribe.models.responses.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(BlueprintNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleBlueprintNotFound(BlueprintNotFoundException ex, HttpServletRequest request) {
        LOGGER.warn("Blueprint not found: {}", ex.getBlueprintName());
        return error(HttpStatus.NOT_FOUND, "BLUEPRINT_NOT_FOUND", ex.getMessage(), request,
                Map.of("blueprintName", ex.getBlueprintName()));
    }

    @ExceptionHandler(RequestNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleRequestNotFound(RequestNotFoundException ex, HttpServletRequest request) {
        LOGGER.warn("Request not found: {}", ex.getRequestId());
        return error(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", ex.getMessage(), request,
                Map.of("requestId", ex.getRequestId()));
    }

    @ExceptionHandler(InvalidRequestException.class)
    public ResponseEntity<ErrorResponse> handleInvalidRequest(InvalidRequestException ex, HttpServletRequest request) {
        LOGGER.warn("Invalid request: {}", ex.getMessage());
        Map<String, String> details = new HashMap<>();
        putIfPresent(details, "fieldName", ex.getFieldName());
        return error(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", ex.getMessage(), request, details);
    }

    @ExceptionHandler(MaterialNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleMaterialNotFound(MaterialNotFoundException ex, HttpServletRequest request) {
        LOGGER.warn("Material not found: {}", ex.getMessage());
        Map<String, String> details = new HashMap<>();
        putIfPresent(details, "typeId", ex.getTypeId());
        putIfPresent(details, "materialName", ex.getMaterialName());
        return error(HttpStatus.NOT_FOUND, "MATERIAL_NOT_FOUND", ex.getMessage(), request, details);
    }

    @ExceptionHandler(MarketDataUnavailableException.class)
    public ResponseEntity<ErrorResponse> handleMarketDataUnavailable(MarketDataUnavailableException ex, HttpServletRequest request) {
        LOGGER.error("Market data unavailable: {}", ex.getMessage());
        Map<String, String> details = new HashMap<>();
        putIfPresent(details, "typeId", ex.getTypeId());
        putIfPresent(details, "regionId", ex.getRegionId());
        putIfPresent(details, "orderType", ex.getOrderType());
        return error(HttpStatus.SERVICE_UNAVAILABLE, "MARKET_DATA_UNAVAILABLE", ex.getMessage(), request, details);
    }

    @ExceptionHandler(ExternalApiException.class)
    public ResponseEntity<ErrorResponse> handleExternalApiException(ExternalApiException ex, HttpServletRequest request) {
        LOGGER.error("External API error: {}", ex.getMessage(), ex);
        Map<String, String> details = new HashMap<>();
        details.put("apiName", ex.getApiName());
        putIfPresent(details, "statusCode", ex.getStatusCode());
        return error(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_API_ERROR", "External service temporarily unavailable",
                request, details);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationException(MethodArgumentNotValidException ex, HttpServletRequest request) {
        LOGGER.warn("Validation error: {}", ex.getMessage());
        Map<String, String> validationErrors = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e -> validationErrors.put(e.getField(), e.getDefaultMessage()));
        return error(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Validation failed for request", request, validationErrors);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
        LOGGER.warn("Type mismatch error: {}", ex.getMessage());
        String message = String.format("Invalid value '%s' for parameter '%s'", ex.getValue(), ex.getName());
        return error(HttpStatus.BAD_REQUEST, "TYPE_MISMATCH", message, request, Map.of("parameter", ex.getName()));
    }

    /** Statuses thrown on purpose (e.g. 429 from the appraisal rate limit); without this the catch-all made them 500s. */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleResponseStatus(ResponseStatusException ex, HttpServletRequest request) {
        HttpStatus status = HttpStatus.valueOf(ex.getStatusCode().value());
        LOGGER.warn("{} on {}: {}", status.value(), request.getRequestURI(), ex.getReason());
        return error(status, status.name(), ex.getReason(), request, null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGenericException(Exception ex, HttpServletRequest request) {
        LOGGER.error("Unexpected error occurred", ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_SERVER_ERROR",
                "An unexpected error occurred. Please try again later.", request, null);
    }

    private static ResponseEntity<ErrorResponse> error(HttpStatus status, String errorCode, String message,
                                                       HttpServletRequest request, Map<String, String> details) {
        ErrorResponse body = ErrorResponse.builder()
                .timestamp(LocalDateTime.now())
                .status(status.value())
                .error(status.getReasonPhrase())
                .message(message)
                .path(request.getRequestURI())
                .errorCode(errorCode)
                .details(details == null || details.isEmpty() ? null : details)
                .build();
        return ResponseEntity.status(status).body(body);
    }

    private static void putIfPresent(Map<String, String> details, String key, Object value) {
        if (value != null) {
            details.put(key, value.toString());
        }
    }
}
