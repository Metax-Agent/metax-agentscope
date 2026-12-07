package com.agenthub.store.controller;

import com.agenthub.store.common.ApiResponse;
import com.agenthub.store.common.PageResult;
import com.agenthub.store.dto.community.CommunityCommentCreateRequest;
import com.agenthub.store.dto.community.CommunityPostCreateRequest;
import com.agenthub.store.dto.community.CommunityPostUpdateRequest;
import com.agenthub.store.service.CommunityService;
import com.agenthub.store.vo.CommunityCommentVO;
import com.agenthub.store.vo.CommunityPostVO;
import com.agenthub.store.vo.CommunityProjectStatsVO;
import com.agenthub.store.vo.CommunityReactionVO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/community")
@RequiredArgsConstructor
public class CommunityController {

    private final CommunityService communityService;

    @GetMapping("/posts")
    public ApiResponse<PageResult<CommunityPostVO>> posts(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "latest") String sort,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String projectId,
            @RequestParam(required = false) String q) {
        return ApiResponse.success(communityService.listPosts(page, size, sort, type, projectId, q));
    }

    @GetMapping("/posts/{id}")
    public ApiResponse<CommunityPostVO> post(@PathVariable String id) {
        return ApiResponse.success(communityService.getPost(id));
    }

    @PostMapping("/posts")
    public ApiResponse<CommunityPostVO> createPost(
            @Valid @RequestBody CommunityPostCreateRequest request) {
        return ApiResponse.success(communityService.createPost(request));
    }

    @PutMapping("/posts/{id}")
    public ApiResponse<CommunityPostVO> updatePost(
            @PathVariable String id,
            @Valid @RequestBody CommunityPostUpdateRequest request) {
        return ApiResponse.success(communityService.updatePost(id, request));
    }

    @DeleteMapping("/posts/{id}")
    public ApiResponse<Void> deletePost(@PathVariable String id) {
        communityService.deletePost(id);
        return ApiResponse.success();
    }

    @PostMapping("/posts/{id}/like")
    public ApiResponse<CommunityReactionVO> likePost(@PathVariable String id) {
        return ApiResponse.success(communityService.togglePostReaction(id, "LIKE"));
    }

    @DeleteMapping("/posts/{id}/like")
    public ApiResponse<CommunityReactionVO> unlikePost(@PathVariable String id) {
        return ApiResponse.success(communityService.togglePostReaction(id, "LIKE"));
    }

    @PostMapping("/posts/{id}/favorite")
    public ApiResponse<CommunityReactionVO> favoritePost(@PathVariable String id) {
        return ApiResponse.success(communityService.togglePostReaction(id, "FAVORITE"));
    }

    @DeleteMapping("/posts/{id}/favorite")
    public ApiResponse<CommunityReactionVO> unfavoritePost(@PathVariable String id) {
        return ApiResponse.success(communityService.togglePostReaction(id, "FAVORITE"));
    }

    @GetMapping("/posts/{id}/comments")
    public ApiResponse<PageResult<CommunityCommentVO>> postComments(
            @PathVariable String id,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "latest") String sort) {
        return ApiResponse.success(communityService.listComments("POST", id, page, size, sort));
    }

    @GetMapping("/projects/{projectId}/comments")
    public ApiResponse<PageResult<CommunityCommentVO>> projectComments(
            @PathVariable String projectId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "latest") String sort) {
        return ApiResponse.success(communityService.listComments("PROJECT", projectId, page, size, sort));
    }

    @GetMapping("/projects/{projectId}/stats")
    public ApiResponse<CommunityProjectStatsVO> projectStats(@PathVariable String projectId) {
        return ApiResponse.success(communityService.projectStats(projectId));
    }

    @PostMapping("/projects/{projectId}/like")
    public ApiResponse<CommunityReactionVO> likeProject(@PathVariable String projectId) {
        return ApiResponse.success(communityService.toggleProjectReaction(projectId, "LIKE"));
    }

    @PostMapping("/projects/{projectId}/favorite")
    public ApiResponse<CommunityReactionVO> favoriteProject(@PathVariable String projectId) {
        return ApiResponse.success(communityService.toggleProjectReaction(projectId, "FAVORITE"));
    }

    @PostMapping("/comments")
    public ApiResponse<CommunityCommentVO> createComment(
            @Valid @RequestBody CommunityCommentCreateRequest request) {
        return ApiResponse.success(communityService.createComment(request));
    }

    @DeleteMapping("/comments/{id}")
    public ApiResponse<Void> deleteComment(@PathVariable String id) {
        communityService.deleteComment(id);
        return ApiResponse.success();
    }

    @PostMapping("/comments/{id}/like")
    public ApiResponse<CommunityReactionVO> likeComment(@PathVariable String id) {
        return ApiResponse.success(communityService.toggleCommentLike(id));
    }

    @DeleteMapping("/comments/{id}/like")
    public ApiResponse<CommunityReactionVO> unlikeComment(@PathVariable String id) {
        return ApiResponse.success(communityService.toggleCommentLike(id));
    }

    @GetMapping("/me/posts")
    public ApiResponse<PageResult<CommunityPostVO>> myPosts(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.success(communityService.listMyPosts(page, size));
    }

    @GetMapping("/me/favorites")
    public ApiResponse<List<CommunityPostVO>> myFavorites() {
        return ApiResponse.success(communityService.listMyFavorites());
    }

    @GetMapping("/me/comments")
    public ApiResponse<PageResult<CommunityCommentVO>> myComments(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success(communityService.listMyComments(page, size));
    }
}
