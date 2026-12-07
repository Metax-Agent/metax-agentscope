package com.agenthub.store.service;

import com.agenthub.store.common.DateTimeUtils;
import com.agenthub.store.common.PageResult;
import com.agenthub.store.dto.community.CommunityCommentCreateRequest;
import com.agenthub.store.dto.community.CommunityPostCreateRequest;
import com.agenthub.store.dto.community.CommunityPostUpdateRequest;
import com.agenthub.store.entity.CommunityComment;
import com.agenthub.store.entity.CommunityPost;
import com.agenthub.store.entity.CommunityProjectStat;
import com.agenthub.store.entity.CommunityReaction;
import com.agenthub.store.entity.SysUser;
import com.agenthub.store.exception.BusinessException;
import com.agenthub.store.mapper.CommunityCommentMapper;
import com.agenthub.store.mapper.CommunityPostMapper;
import com.agenthub.store.mapper.CommunityProjectStatMapper;
import com.agenthub.store.mapper.CommunityReactionMapper;
import com.agenthub.store.mapper.SysUserMapper;
import com.agenthub.store.security.SecurityUtils;
import com.agenthub.store.vo.CommunityAuthorVO;
import com.agenthub.store.vo.CommunityCommentVO;
import com.agenthub.store.vo.CommunityPostVO;
import com.agenthub.store.vo.CommunityProjectStatsVO;
import com.agenthub.store.vo.CommunityReactionVO;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CommunityService {

    private static final String POST = "POST";
    private static final String PROJECT = "PROJECT";
    private static final String COMMENT = "COMMENT";
    private static final String LIKE = "LIKE";
    private static final String FAVORITE = "FAVORITE";
    private static final String PUBLISHED = "PUBLISHED";
    private static final Set<String> EXPERIENCE_TYPES =
            Set.of("experience", "failure", "question");

    private final CommunityPostMapper postMapper;
    private final CommunityCommentMapper commentMapper;
    private final CommunityReactionMapper reactionMapper;
    private final CommunityProjectStatMapper projectStatMapper;
    private final SysUserMapper userMapper;
    private final ScopeContentService contentService;

    public PageResult<CommunityPostVO> listPosts(int page, int size, String sort,
                                                 String type, String projectId, String query) {
        Page<CommunityPost> result = postMapper.selectPage(
                new Page<>(normalizePage(page), normalizeSize(size)), postWrapper(sort, type, projectId, query)
                        .eq(CommunityPost::getStatus, PUBLISHED));
        return postPage(result);
    }

    public PageResult<CommunityPostVO> listMyPosts(int page, int size) {
        Long userId = SecurityUtils.currentUserId();
        Page<CommunityPost> result = postMapper.selectPage(
                new Page<>(normalizePage(page), normalizeSize(size)),
                new LambdaQueryWrapper<CommunityPost>()
                        .eq(CommunityPost::getAuthorId, userId)
                        .ne(CommunityPost::getStatus, "DELETED")
                        .orderByDesc(CommunityPost::getUpdatedAt));
        return postPage(result);
    }

    public List<CommunityPostVO> listMyFavorites() {
        Long userId = SecurityUtils.currentUserId();
        List<CommunityReaction> reactions = reactionMapper.selectList(
                new LambdaQueryWrapper<CommunityReaction>()
                        .eq(CommunityReaction::getUserId, userId)
                        .eq(CommunityReaction::getTargetType, POST)
                        .eq(CommunityReaction::getReaction, FAVORITE)
                        .orderByDesc(CommunityReaction::getCreatedAt)
                        .last("LIMIT 100"));
        if (reactions.isEmpty()) return List.of();
        List<String> ids = reactions.stream().map(CommunityReaction::getTargetId).toList();
        Map<String, CommunityPost> posts = postMapper.selectBatchIds(ids).stream()
                .filter(post -> PUBLISHED.equals(post.getStatus()))
                .collect(java.util.stream.Collectors.toMap(CommunityPost::getId, post -> post));
        List<CommunityPost> ordered = ids.stream().map(posts::get).filter(java.util.Objects::nonNull).toList();
        Map<Long, CommunityAuthorVO> authors = authors(ordered.stream().map(CommunityPost::getAuthorId).toList());
        Set<String> favorites = new HashSet<>(ids);
        Set<String> likes = interactionIds(POST, LIKE, ids, userId);
        return ordered.stream().map(post -> toPostVO(post, userId, authors, likes, favorites, false)).toList();
    }

    public PageResult<CommunityCommentVO> listMyComments(int page, int size) {
        Long userId = SecurityUtils.currentUserId();
        Page<CommunityComment> result = commentMapper.selectPage(
                new Page<>(normalizePage(page), normalizeSize(size)),
                new LambdaQueryWrapper<CommunityComment>()
                        .eq(CommunityComment::getAuthorId, userId)
                        .ne(CommunityComment::getStatus, "DELETED")
                        .orderByDesc(CommunityComment::getCreatedAt));
        Map<Long, CommunityAuthorVO> authors = authors(result.getRecords().stream().map(CommunityComment::getAuthorId).toList());
        return new PageResult<>(
                result.getRecords().stream().map(comment -> toCommentVO(comment, userId, authors,
                        interactionIds(COMMENT, LIKE, List.of(comment.getId()), userId), Map.of())).toList(),
                result.getTotal(), result.getCurrent(), result.getSize());
    }

    @Transactional
    public CommunityPostVO getPost(String id) {
        CommunityPost post = requirePost(id);
        Long userId = SecurityUtils.currentUserIdOrNull();
        if (!PUBLISHED.equals(post.getStatus()) && !canManage(post, userId)) {
            throw BusinessException.notFound("分享不存在。");
        }
        if (PUBLISHED.equals(post.getStatus())) {
            postMapper.incrementView(id);
            post = postMapper.selectById(id);
        }
        Map<Long, CommunityAuthorVO> authors = authors(List.of(post.getAuthorId()));
        Set<String> likes = interactionIds(POST, LIKE, List.of(id), userId);
        Set<String> favorites = interactionIds(POST, FAVORITE, List.of(id), userId);
        return toPostVO(post, userId, authors, likes, favorites, true);
    }

    @Transactional
    public CommunityPostVO createPost(CommunityPostCreateRequest request) {
        Long userId = SecurityUtils.currentUserId();
        validateExperienceType(request.getExperienceType());
        if (StringUtils.hasText(request.getProjectId()) && !contentService.projectExists(request.getProjectId())) {
            throw BusinessException.badRequest("关联项目不存在。");
        }
        CommunityPost post = new CommunityPost();
        post.setId("post-" + UUID.randomUUID());
        post.setAuthorId(userId);
        post.setProjectId(blankToNull(request.getProjectId()));
        post.setTitle(request.getTitle().trim());
        post.setContent(request.getContent().trim());
        post.setExperienceType(request.getExperienceType());
        post.setStatus(PUBLISHED);
        post.setPinned(false);
        post.setViewCount(0);
        post.setLikeCount(0);
        post.setFavoriteCount(0);
        post.setCommentCount(0);
        post.setPublishedAt(LocalDateTime.now());
        postMapper.insert(post);
        return getPost(post.getId());
    }

    @Transactional
    public CommunityPostVO updatePost(String id, CommunityPostUpdateRequest request) {
        CommunityPost post = requirePost(id);
        Long userId = SecurityUtils.currentUserId();
        if (!canManage(post, userId)) throw BusinessException.forbidden("无权编辑这篇分享。");
        if (request.getProjectId() != null && StringUtils.hasText(request.getProjectId())
                && !contentService.projectExists(request.getProjectId())) {
            throw BusinessException.badRequest("关联项目不存在。");
        }
        if (request.getProjectId() != null) post.setProjectId(blankToNull(request.getProjectId()));
        if (request.getTitle() != null && StringUtils.hasText(request.getTitle())) post.setTitle(request.getTitle().trim());
        if (request.getContent() != null && StringUtils.hasText(request.getContent())) post.setContent(request.getContent().trim());
        if (request.getExperienceType() != null) {
            validateExperienceType(request.getExperienceType());
            post.setExperienceType(request.getExperienceType());
        }
        postMapper.updateById(post);
        return getPost(id);
    }

    @Transactional
    public void deletePost(String id) {
        CommunityPost post = requirePost(id);
        Long userId = SecurityUtils.currentUserId();
        if (!canManage(post, userId)) throw BusinessException.forbidden("无权删除这篇分享。");
        post.setStatus("DELETED");
        post.setPinned(false);
        postMapper.updateById(post);
    }

    @Transactional
    public CommunityReactionVO togglePostReaction(String id, String reaction) {
        CommunityPost post = requirePublishedPost(id);
        Long userId = SecurityUtils.currentUserId();
        String type = normalizeReaction(reaction);
        boolean active = toggleReaction(userId, POST, id, type);
        if (LIKE.equals(type)) postMapper.addLikeCount(id, active ? 1 : -1);
        else postMapper.addFavoriteCount(id, active ? 1 : -1);
        CommunityPost updated = postMapper.selectById(post.getId());
        return new CommunityReactionVO(active,
                LIKE.equals(type) ? updated.getLikeCount() : updated.getFavoriteCount());
    }

    @Transactional
    public CommunityReactionVO toggleProjectReaction(String projectId, String reaction) {
        if (!contentService.projectExists(projectId)) throw BusinessException.notFound("项目不存在。");
        Long userId = SecurityUtils.currentUserId();
        String type = normalizeReaction(reaction);
        boolean active = toggleReaction(userId, PROJECT, projectId, type);
        projectStatMapper.addCounts(projectId, 0,
                LIKE.equals(type) ? (active ? 1 : -1) : 0,
                FAVORITE.equals(type) ? (active ? 1 : -1) : 0);
        CommunityProjectStat stat = projectStatMapper.selectById(projectId);
        return new CommunityReactionVO(active,
                LIKE.equals(type) ? stat.getLikeCount() : stat.getFavoriteCount());
    }

    public CommunityProjectStatsVO projectStats(String projectId) {
        if (!contentService.projectExists(projectId)) throw BusinessException.notFound("项目不存在。");
        CommunityProjectStat stat = projectStatMapper.selectById(projectId);
        CommunityProjectStatsVO vo = new CommunityProjectStatsVO();
        vo.setProjectId(projectId);
        vo.setCommentCount(stat == null ? 0 : stat.getCommentCount());
        vo.setLikeCount(stat == null ? 0 : stat.getLikeCount());
        vo.setFavoriteCount(stat == null ? 0 : stat.getFavoriteCount());
        return vo;
    }

    public PageResult<CommunityCommentVO> listComments(String targetType, String targetId,
                                                       int page, int size, String sort) {
        String type = normalizeTargetType(targetType);
        validateTarget(type, targetId, false);
        Page<CommunityComment> roots = commentMapper.selectPage(
                new Page<>(normalizePage(page), normalizeSize(size)),
                new LambdaQueryWrapper<CommunityComment>()
                        .eq(CommunityComment::getTargetType, type)
                        .eq(CommunityComment::getTargetId, targetId)
                        .eq(CommunityComment::getStatus, PUBLISHED)
                        .isNull(CommunityComment::getParentId)
                        .orderByDesc("hot".equals(sort), CommunityComment::getLikeCount)
                        .orderByDesc(CommunityComment::getCreatedAt));
        List<CommunityComment> rootList = roots.getRecords();
        if (rootList.isEmpty()) {
            return new PageResult<>(List.of(), roots.getTotal(), roots.getCurrent(), roots.getSize());
        }
        List<String> rootIds = rootList.stream().map(CommunityComment::getId).toList();
        List<CommunityComment> replies = commentMapper.selectList(
                new LambdaQueryWrapper<CommunityComment>()
                        .in(CommunityComment::getRootId, rootIds)
                        .eq(CommunityComment::getStatus, PUBLISHED)
                        .orderByAsc(CommunityComment::getCreatedAt));
        List<CommunityComment> all = new ArrayList<>(rootList);
        all.addAll(replies);
        Map<Long, CommunityAuthorVO> authors = authors(all.stream().map(CommunityComment::getAuthorId).toList());
        Long userId = SecurityUtils.currentUserIdOrNull();
        Set<String> liked = interactionIds(COMMENT, LIKE, all.stream().map(CommunityComment::getId).toList(), userId);
        Map<String, String> parentNames = new HashMap<>();
        for (CommunityComment comment : all) {
            authors.computeIfAbsent(comment.getAuthorId(), ignored -> fallbackAuthor(comment.getAuthorName()));
            CommunityAuthorVO author = authorFor(comment.getAuthorId(), comment.getAuthorName(), authors);
            parentNames.put(comment.getId(), author.getNickname());
        }
        Map<String, List<CommunityComment>> replyMap = new LinkedHashMap<>();
        for (CommunityComment reply : replies) {
            replyMap.computeIfAbsent(reply.getRootId(), ignored -> new ArrayList<>()).add(reply);
        }
        List<CommunityCommentVO> records = new ArrayList<>();
        for (CommunityComment root : rootList) {
            CommunityCommentVO vo = toCommentVO(root, userId, authors, liked, parentNames);
            for (CommunityComment reply : replyMap.getOrDefault(root.getId(), List.of())) {
                vo.getReplies().add(toCommentVO(reply, userId, authors, liked, parentNames));
            }
            records.add(vo);
        }
        return new PageResult<>(records, roots.getTotal(), roots.getCurrent(), roots.getSize());
    }

    @Transactional
    public CommunityCommentVO createComment(CommunityCommentCreateRequest request) {
        Long userId = SecurityUtils.currentUserId();
        String type = normalizeTargetType(request.getTargetType());
        validateTarget(type, request.getTargetId(), true);
        CommunityComment parent = null;
        if (StringUtils.hasText(request.getParentId())) {
            parent = commentMapper.selectById(request.getParentId());
            if (parent == null || !PUBLISHED.equals(parent.getStatus())
                    || !type.equals(parent.getTargetType())
                    || !request.getTargetId().equals(parent.getTargetId())) {
                throw BusinessException.badRequest("回复目标不存在。");
            }
        }
        CommunityComment comment = new CommunityComment();
        comment.setId("comment-" + UUID.randomUUID());
        comment.setTargetType(type);
        comment.setTargetId(request.getTargetId());
        comment.setAuthorId(userId);
        comment.setContent(request.getContent().trim());
        comment.setLikeCount(0);
        comment.setStatus(PUBLISHED);
        if (parent != null) {
            comment.setParentId(parent.getId());
            comment.setRootId(parent.getRootId() == null ? parent.getId() : parent.getRootId());
        }
        commentMapper.insert(comment);
        if (POST.equals(type)) postMapper.addCommentCount(request.getTargetId(), 1);
        else projectStatMapper.addCounts(request.getTargetId(), 1, 0, 0);

        Map<Long, CommunityAuthorVO> authors = authors(List.of(userId));
        return toCommentVO(comment, userId, authors, Set.of(), Map.of());
    }

    @Transactional
    public void deleteComment(String id) {
        CommunityComment comment = commentMapper.selectById(id);
        if (comment == null || "DELETED".equals(comment.getStatus())) {
            throw BusinessException.notFound("评论不存在。");
        }
        Long userId = SecurityUtils.currentUserId();
        if (!canManageComment(comment, userId)) throw BusinessException.forbidden("无权删除这条评论。");
        int removed = 1;
        if (comment.getParentId() == null) {
            List<CommunityComment> replies = commentMapper.selectList(
                    new LambdaQueryWrapper<CommunityComment>()
                            .eq(CommunityComment::getRootId, comment.getId())
                            .eq(CommunityComment::getStatus, PUBLISHED));
            removed += replies.size();
            commentMapper.update(null, new LambdaUpdateWrapper<CommunityComment>()
                    .eq(CommunityComment::getRootId, comment.getId())
                    .eq(CommunityComment::getStatus, PUBLISHED)
                    .set(CommunityComment::getStatus, "DELETED"));
        }
        comment.setStatus("DELETED");
        commentMapper.updateById(comment);
        if (POST.equals(comment.getTargetType())) postMapper.addCommentCount(comment.getTargetId(), -removed);
        else projectStatMapper.addCounts(comment.getTargetId(), -removed, 0, 0);
    }

    @Transactional
    public CommunityReactionVO toggleCommentLike(String id) {
        CommunityComment comment = commentMapper.selectById(id);
        if (comment == null || !PUBLISHED.equals(comment.getStatus())) {
            throw BusinessException.notFound("评论不存在。");
        }
        Long userId = SecurityUtils.currentUserId();
        boolean active = toggleReaction(userId, COMMENT, id, LIKE);
        commentMapper.addLikeCount(id, active ? 1 : -1);
        return new CommunityReactionVO(active, commentMapper.selectById(id).getLikeCount());
    }

    public PageResult<CommunityPostVO> adminListPosts(int page, int size, String status, String query) {
        LambdaQueryWrapper<CommunityPost> wrapper = new LambdaQueryWrapper<CommunityPost>()
                .orderByDesc(CommunityPost::getPinned)
                .orderByDesc(CommunityPost::getPublishedAt);
        if (StringUtils.hasText(status)) wrapper.eq(CommunityPost::getStatus, status);
        if (StringUtils.hasText(query)) {
            wrapper.and(w -> w.like(CommunityPost::getTitle, query.trim())
                    .or().like(CommunityPost::getContent, query.trim()));
        }
        Page<CommunityPost> result = postMapper.selectPage(
                new Page<>(normalizePage(page), normalizeSize(size)), wrapper);
        return postPage(result);
    }

    public void adminSetPostStatus(String id, String status) {
        if (!Set.of("PUBLISHED", "HIDDEN", "DELETED").contains(status)) {
            throw BusinessException.badRequest("状态不合法。");
        }
        CommunityPost post = requirePost(id);
        post.setStatus(status);
        if (!PUBLISHED.equals(status)) post.setPinned(false);
        postMapper.updateById(post);
    }

    public void adminPinPost(String id, boolean pinned) {
        CommunityPost post = requirePost(id);
        post.setPinned(pinned);
        postMapper.updateById(post);
    }

    public PageResult<CommunityCommentVO> adminListComments(int page, int size, String targetType,
                                                            String targetId, String status) {
        LambdaQueryWrapper<CommunityComment> wrapper = new LambdaQueryWrapper<CommunityComment>()
                .orderByDesc(CommunityComment::getCreatedAt);
        if (StringUtils.hasText(targetType)) wrapper.eq(CommunityComment::getTargetType, targetType);
        if (StringUtils.hasText(targetId)) wrapper.eq(CommunityComment::getTargetId, targetId);
        if (StringUtils.hasText(status)) wrapper.eq(CommunityComment::getStatus, status);
        Page<CommunityComment> result = commentMapper.selectPage(
                new Page<>(normalizePage(page), normalizeSize(size)), wrapper);
        Map<Long, CommunityAuthorVO> authors = authors(result.getRecords().stream()
                .map(CommunityComment::getAuthorId).toList());
        Long userId = SecurityUtils.currentUserIdOrNull();
        Set<String> liked = interactionIds(COMMENT, LIKE,
                result.getRecords().stream().map(CommunityComment::getId).toList(), userId);
        return new PageResult<>(
                result.getRecords().stream()
                        .map(comment -> toCommentVO(comment, userId, authors, liked, Map.of())).toList(),
                result.getTotal(), result.getCurrent(), result.getSize());
    }

    private PageResult<CommunityPostVO> postPage(Page<CommunityPost> result) {
        Map<Long, CommunityAuthorVO> authors = authors(result.getRecords().stream()
                .map(CommunityPost::getAuthorId).toList());
        Long userId = SecurityUtils.currentUserIdOrNull();
        List<String> ids = result.getRecords().stream().map(CommunityPost::getId).toList();
        Set<String> likes = interactionIds(POST, LIKE, ids, userId);
        Set<String> favorites = interactionIds(POST, FAVORITE, ids, userId);
        return new PageResult<>(result.getRecords().stream()
                .map(post -> toPostVO(post, userId, authors, likes, favorites, false)).toList(),
                result.getTotal(), result.getCurrent(), result.getSize());
    }

    private LambdaQueryWrapper<CommunityPost> postWrapper(String sort, String type,
                                                           String projectId, String query) {
        LambdaQueryWrapper<CommunityPost> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(type)) wrapper.eq(CommunityPost::getExperienceType, type);
        if (StringUtils.hasText(projectId)) wrapper.eq(CommunityPost::getProjectId, projectId);
        if (StringUtils.hasText(query)) {
            wrapper.and(w -> w.like(CommunityPost::getTitle, query.trim())
                    .or().like(CommunityPost::getContent, query.trim()));
        }
        if ("hot".equals(sort)) {
            wrapper.orderByDesc(CommunityPost::getPinned)
                    .orderByDesc(CommunityPost::getLikeCount)
                    .orderByDesc(CommunityPost::getCommentCount)
                    .orderByDesc(CommunityPost::getPublishedAt);
        } else {
            wrapper.orderByDesc(CommunityPost::getPinned)
                    .orderByDesc(CommunityPost::getPublishedAt);
        }
        return wrapper;
    }

    private CommunityPostVO toPostVO(CommunityPost post, Long currentUserId,
                                     Map<Long, CommunityAuthorVO> authors,
                                     Set<String> likes, Set<String> favorites,
                                     boolean includeContent) {
        CommunityPostVO vo = new CommunityPostVO();
        vo.setId(post.getId());
        vo.setTitle(post.getTitle());
        vo.setExcerpt(excerpt(post.getContent()));
        vo.setContent(includeContent ? post.getContent() : null);
        vo.setAuthor(authorFor(post.getAuthorId(), post.getAuthorName(), authors));
        vo.setProjectId(post.getProjectId());
        vo.setProjectTitle(contentService.projectTitle(post.getProjectId()));
        vo.setExperienceType(post.getExperienceType());
        vo.setStatus(post.getStatus());
        vo.setPinned(Boolean.TRUE.equals(post.getPinned()));
        vo.setViewCount(value(post.getViewCount()));
        vo.setLikeCount(value(post.getLikeCount()));
        vo.setFavoriteCount(value(post.getFavoriteCount()));
        vo.setCommentCount(value(post.getCommentCount()));
        vo.setLiked(likes.contains(post.getId()));
        vo.setFavorited(favorites.contains(post.getId()));
        vo.setMine(currentUserId != null && currentUserId.equals(post.getAuthorId()));
        vo.setCanEdit(vo.isMine() || SecurityUtils.isAdmin());
        vo.setCanDelete(vo.isMine() || SecurityUtils.isAdmin());
        vo.setReadMinutes(Math.max(1, post.getContent().length() / 300));
        vo.setPublishedAt(DateTimeUtils.dateTime(post.getPublishedAt()));
        vo.setCreatedAt(DateTimeUtils.dateTime(post.getCreatedAt()));
        return vo;
    }

    private CommunityCommentVO toCommentVO(CommunityComment comment, Long currentUserId,
                                           Map<Long, CommunityAuthorVO> authors,
                                           Set<String> liked, Map<String, String> parentNames) {
        CommunityCommentVO vo = new CommunityCommentVO();
        vo.setId(comment.getId());
        vo.setTargetType(comment.getTargetType());
        vo.setTargetId(comment.getTargetId());
        vo.setAuthor(authorFor(comment.getAuthorId(), comment.getAuthorName(), authors));
        vo.setContent(comment.getContent());
        vo.setParentId(comment.getParentId());
        vo.setRootId(comment.getRootId());
        vo.setReplyToName(comment.getParentId() == null ? null : parentNames.get(comment.getParentId()));
        vo.setLikeCount(value(comment.getLikeCount()));
        vo.setLiked(liked.contains(comment.getId()));
        vo.setMine(currentUserId != null && currentUserId.equals(comment.getAuthorId()));
        vo.setCanDelete(vo.isMine() || SecurityUtils.isAdmin());
        vo.setStatus(comment.getStatus());
        vo.setCreatedAt(DateTimeUtils.dateTime(comment.getCreatedAt()));
        return vo;
    }

    private Map<Long, CommunityAuthorVO> authors(Collection<Long> userIds) {
        List<Long> ids = userIds.stream().filter(java.util.Objects::nonNull).distinct().toList();
        Map<Long, CommunityAuthorVO> result = new LinkedHashMap<>();
        if (ids.isEmpty()) return result;
        for (SysUser user : userMapper.selectBatchIds(ids)) {
            result.put(user.getId(), authorFor(user, false));
        }
        for (Long id : ids) {
            CommunityAuthorVO author = result.get(id);
            if (author != null) author.setAdmin(userMapper.selectRoleCodes(id).contains("ADMIN"));
        }
        return result;
    }

    private CommunityAuthorVO authorFor(Long userId, String overrideName,
                                        Map<Long, CommunityAuthorVO> authors) {
        CommunityAuthorVO author = authors.get(userId);
        if (author == null) {
            author = fallbackAuthor(overrideName);
            author.setId(String.valueOf(userId));
            authors.put(userId, author);
        }
        if (StringUtils.hasText(overrideName)) author.setNickname(overrideName);
        return author;
    }

    private CommunityAuthorVO authorFor(SysUser user, boolean admin) {
        CommunityAuthorVO author = new CommunityAuthorVO();
        author.setId(String.valueOf(user.getId()));
        author.setNickname(user.getNickname());
        author.setAvatar(user.getAvatar());
        author.setAdmin(admin);
        return author;
    }

    private CommunityAuthorVO fallbackAuthor(String name) {
        CommunityAuthorVO author = new CommunityAuthorVO();
        author.setId("0");
        author.setNickname(StringUtils.hasText(name) ? name : "社区成员");
        author.setAdmin(false);
        return author;
    }

    private Set<String> interactionIds(String targetType, String reaction,
                                       List<String> ids, Long userId) {
        if (userId == null || ids.isEmpty()) return Set.of();
        return reactionMapper.selectList(new LambdaQueryWrapper<CommunityReaction>()
                        .eq(CommunityReaction::getUserId, userId)
                        .eq(CommunityReaction::getTargetType, targetType)
                        .eq(CommunityReaction::getReaction, reaction)
                        .in(CommunityReaction::getTargetId, ids))
                .stream().map(CommunityReaction::getTargetId).collect(java.util.stream.Collectors.toSet());
    }

    private boolean toggleReaction(Long userId, String targetType, String targetId, String reaction) {
        CommunityReaction existing = reactionMapper.selectOne(
                new LambdaQueryWrapper<CommunityReaction>()
                        .eq(CommunityReaction::getUserId, userId)
                        .eq(CommunityReaction::getTargetType, targetType)
                        .eq(CommunityReaction::getTargetId, targetId)
                        .eq(CommunityReaction::getReaction, reaction));
        if (existing != null) {
            reactionMapper.deleteById(existing.getId());
            return false;
        }
        CommunityReaction created = new CommunityReaction();
        created.setUserId(userId);
        created.setTargetType(targetType);
        created.setTargetId(targetId);
        created.setReaction(reaction);
        reactionMapper.insert(created);
        return true;
    }

    private void validateTarget(String type, String targetId, boolean requirePublished) {
        if (POST.equals(type)) {
            CommunityPost post = postMapper.selectById(targetId);
            if (post == null || (requirePublished && !PUBLISHED.equals(post.getStatus()))) {
                throw BusinessException.notFound("分享不存在。");
            }
            if (!requirePublished) {
                Long userId = SecurityUtils.currentUserIdOrNull();
                if (!PUBLISHED.equals(post.getStatus()) && !canManage(post, userId)) {
                    throw BusinessException.notFound("分享不存在。");
                }
            }
        } else if (PROJECT.equals(type)) {
            if (!contentService.projectExists(targetId)) throw BusinessException.notFound("项目不存在。");
        } else {
            throw BusinessException.badRequest("评论目标类型不合法。");
        }
    }

    private CommunityPost requirePost(String id) {
        CommunityPost post = postMapper.selectById(id);
        if (post == null) throw BusinessException.notFound("分享不存在。");
        return post;
    }

    private CommunityPost requirePublishedPost(String id) {
        CommunityPost post = requirePost(id);
        if (!PUBLISHED.equals(post.getStatus())) throw BusinessException.notFound("分享不存在。");
        return post;
    }

    private boolean canManage(CommunityPost post, Long userId) {
        return SecurityUtils.isAdmin() || (userId != null && userId.equals(post.getAuthorId()));
    }

    private boolean canManageComment(CommunityComment comment, Long userId) {
        return SecurityUtils.isAdmin() || userId.equals(comment.getAuthorId());
    }

    private String normalizeReaction(String reaction) {
        if (LIKE.equalsIgnoreCase(reaction)) return LIKE;
        if (FAVORITE.equalsIgnoreCase(reaction)) return FAVORITE;
        throw BusinessException.badRequest("互动类型不合法。");
    }

    private String normalizeTargetType(String targetType) {
        if (targetType == null) throw BusinessException.badRequest("评论目标类型不能为空。");
        String type = targetType.toUpperCase();
        if (!POST.equals(type) && !PROJECT.equals(type)) {
            throw BusinessException.badRequest("评论目标类型不合法。");
        }
        return type;
    }

    private void validateExperienceType(String type) {
        if (!EXPERIENCE_TYPES.contains(type)) throw BusinessException.badRequest("分享类型不合法。");
    }

    private String excerpt(String content) {
        String plain = content.replaceAll("[#>*_`\\[\\]()~-]", " ")
                .replaceAll("\\s+", " ").trim();
        return plain.length() > 180 ? plain.substring(0, 180) + "…" : plain;
    }

    private String blankToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private int value(Integer value) {
        return value == null ? 0 : value;
    }

    private int normalizePage(int page) {
        return Math.max(1, page);
    }

    private int normalizeSize(int size) {
        return Math.min(50, Math.max(1, size));
    }
}
