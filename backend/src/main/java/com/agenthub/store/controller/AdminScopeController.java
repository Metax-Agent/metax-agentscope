package com.agenthub.store.controller;

import com.agenthub.store.common.ApiResponse;
import com.agenthub.store.dto.scope.ScopeProjectUpdateRequest;
import com.agenthub.store.service.ScopeContentService;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/scope/admin")
@RequiredArgsConstructor
public class AdminScopeController {

    private final ScopeContentService contentService;

    @GetMapping("/audit")
    public ApiResponse<java.util.List<java.util.Map<String, Object>>> audit() {
        return ApiResponse.success(contentService.auditLogs());
    }

    @GetMapping("/content")
    public ApiResponse<JsonNode> content() {
        return ApiResponse.success(contentService.publicContent());
    }

    @org.springframework.web.bind.annotation.PostMapping("/projects")
    public ApiResponse<JsonNode> importProject(
            @Valid @RequestBody com.agenthub.store.dto.scope.ScopeProjectImportRequest request) {
        return ApiResponse.success(contentService.importProject(request));
    }

    @PutMapping("/projects/{projectId}")
    public ApiResponse<JsonNode> updateProject(
            @PathVariable String projectId,
            @Valid @RequestBody ScopeProjectUpdateRequest request) {
        return ApiResponse.success(contentService.updateProject(projectId, request));
    }

    @PutMapping("/projects/{projectId}/materials/{materialId}")
    public ApiResponse<JsonNode> updateMaterial(
            @PathVariable String projectId,
            @PathVariable String materialId,
            @Valid @RequestBody com.agenthub.store.dto.scope.ScopeMaterialUpdateRequest request) {
        return ApiResponse.success(contentService.updateMaterial(projectId, materialId, request));
    }

    @DeleteMapping("/projects/{projectId}")
    public ApiResponse<Void> deleteProject(@PathVariable String projectId) {
        contentService.deleteProject(projectId);
        return ApiResponse.success();
    }

    @DeleteMapping("/shares/{shareId}")
    public ApiResponse<Void> deleteShare(@PathVariable String shareId) {
        contentService.deleteShare(shareId);
        return ApiResponse.success();
    }

    @PutMapping("/featured/{featuredId}")
    public ApiResponse<JsonNode> setFeatured(
            @PathVariable String featuredId,
            @RequestBody java.util.Map<String, Boolean> body) {
        return ApiResponse.success(contentService.setFeaturedEnabled(
                featuredId, Boolean.TRUE.equals(body.get("enabled"))));
    }

    @DeleteMapping("/questions/{questionId}")
    public ApiResponse<Void> deleteQuestion(@PathVariable String questionId) {
        contentService.deleteQuestion(questionId);
        return ApiResponse.success();
    }
}
