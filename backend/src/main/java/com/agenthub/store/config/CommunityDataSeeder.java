package com.agenthub.store.config;

import com.agenthub.store.entity.CommunityComment;
import com.agenthub.store.entity.CommunityPost;
import com.agenthub.store.entity.SysUser;
import com.agenthub.store.mapper.CommunityCommentMapper;
import com.agenthub.store.mapper.CommunityPostMapper;
import com.agenthub.store.mapper.SysUserMapper;
import com.agenthub.store.service.ScopeContentService;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;

@Slf4j
@Component
@Order(3)
@RequiredArgsConstructor
public class CommunityDataSeeder implements ApplicationRunner {

    private final CommunityPostMapper postMapper;
    private final CommunityCommentMapper commentMapper;
    private final SysUserMapper userMapper;
    private final ScopeContentService contentService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        SysUser admin = userMapper.selectOne(new LambdaQueryWrapper<SysUser>()
                .eq(SysUser::getUsername, "admin"));
        if (admin == null) return;

        JsonNode content = contentService.publicContent();
        if (postMapper.selectCount(null) == 0) {
            for (JsonNode share : content.path("shares")) {
                CommunityPost post = new CommunityPost();
                post.setId(share.path("id").asText("legacy-" + UUID.randomUUID()));
                post.setAuthorId(admin.getId());
                post.setAuthorName(share.path("author").asText(admin.getNickname()));
                post.setProjectId(share.path("projectId").asText(null));
                post.setTitle(share.path("title").asText());
                post.setContent(share.path("body").asText());
                post.setExperienceType(share.path("experienceType").asText("experience"));
                post.setStatus("PUBLISHED");
                post.setPinned(false);
                post.setViewCount(0);
                post.setLikeCount(0);
                post.setFavoriteCount(0);
                post.setCommentCount(0);
                post.setPublishedAt(parseTime(share.path("publishedAt").asText()));
                post.setCreatedAt(post.getPublishedAt());
                postMapper.insert(post);
            }
        }

        if (commentMapper.selectCount(null) == 0) {
            for (JsonNode question : content.path("questions")) {
                String targetKind = question.path("targetKind").asText();
                String targetId = question.path("targetId").asText();
                if (targetKind.equals("share") && postMapper.selectById(targetId) == null) continue;
                if (targetKind.equals("project") && !contentService.projectExists(targetId)) continue;

                CommunityComment comment = new CommunityComment();
                comment.setId(question.path("id").asText("legacy-comment-" + UUID.randomUUID()));
                comment.setTargetType(targetKind.equals("share") ? "POST" : "PROJECT");
                comment.setTargetId(targetId);
                comment.setAuthorId(admin.getId());
                comment.setAuthorName(question.path("author").asText(admin.getNickname()));
                comment.setContent(question.path("question").asText());
                comment.setLikeCount(0);
                comment.setStatus("PUBLISHED");
                comment.setCreatedAt(parseTime(question.path("publishedAt").asText()));
                commentMapper.insert(comment);
            }
        }

        log.info("Community seed check completed: posts={}, comments={}",
                postMapper.selectCount(null), commentMapper.selectCount(null));
    }

    private LocalDateTime parseTime(String value) {
        try {
            return Instant.parse(value).atZone(ZoneId.systemDefault()).toLocalDateTime();
        } catch (Exception ignored) {
            return LocalDateTime.now();
        }
    }
}
