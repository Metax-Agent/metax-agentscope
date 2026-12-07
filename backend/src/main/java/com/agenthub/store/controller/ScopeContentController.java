package com.agenthub.store.controller;

import com.agenthub.store.common.ApiResponse;
import com.agenthub.store.dto.scope.ScopeQuestionRequest;
import com.agenthub.store.dto.scope.ScopeShareRequest;
import com.agenthub.store.service.ScopeContentService;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ScopeContentController {

    private final ScopeContentService contentService;

    @GetMapping("/content")
    public ResponseEntity<JsonNode> content() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(contentService.publicContent());
    }

    @PostMapping("/scope/shares")
    public ApiResponse<JsonNode> createShare(
            @Valid @RequestBody ScopeShareRequest request) {
        return ApiResponse.success(contentService.addShare(request));
    }

    @PostMapping("/scope/questions")
    public ApiResponse<JsonNode> createQuestion(
            @Valid @RequestBody ScopeQuestionRequest request) {
        return ApiResponse.success(contentService.addQuestion(request));
    }
}
