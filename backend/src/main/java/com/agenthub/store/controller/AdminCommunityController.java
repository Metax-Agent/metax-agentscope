package com.agenthub.store.controller;

import com.agenthub.store.common.ApiResponse;
import com.agenthub.store.common.PageResult;
import com.agenthub.store.dto.community.CommunityPinRequest;
import com.agenthub.store.dto.community.CommunityStatusRequest;
import com.agenthub.store.service.CommunityService;
import com.agenthub.store.vo.CommunityCommentVO;
import com.agenthub.store.vo.CommunityPostVO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/scope/admin/community")
@RequiredArgsConstructor
public class AdminCommunityController {

    private final CommunityService communityService;

    @GetMapping("/posts")
    public ApiResponse<PageResult<CommunityPostVO>> posts(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q) {
        return ApiResponse.success(communityService.adminListPosts(page, size, status, q));
    }

    @PutMapping("/posts/{id}/status")
    public ApiResponse<Void> setStatus(
            @PathVariable String id,
            @Valid @RequestBody CommunityStatusRequest request) {
        communityService.adminSetPostStatus(id, request.getStatus());
        return ApiResponse.success();
    }

    @PutMapping("/posts/{id}/pin")
    public ApiResponse<Void> pin(
            @PathVariable String id,
            @RequestBody CommunityPinRequest request) {
        communityService.adminPinPost(id, request.isPinned());
        return ApiResponse.success();
    }

    @DeleteMapping("/posts/{id}")
    public ApiResponse<Void> deletePost(@PathVariable String id) {
        communityService.deletePost(id);
        return ApiResponse.success();
    }

    @GetMapping("/comments")
    public ApiResponse<PageResult<CommunityCommentVO>> comments(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String targetType,
            @RequestParam(required = false) String targetId,
            @RequestParam(required = false) String status) {
        return ApiResponse.success(communityService.adminListComments(
                page, size, targetType, targetId, status));
    }
}
