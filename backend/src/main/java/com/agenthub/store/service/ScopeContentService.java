package com.agenthub.store.service;

import com.agenthub.store.dto.scope.ScopeQuestionRequest;
import com.agenthub.store.dto.scope.ScopeShareRequest;
import com.agenthub.store.entity.ScopeContentSnapshot;
import com.agenthub.store.exception.BusinessException;
import com.agenthub.store.mapper.ScopeContentSnapshotMapper;
import com.agenthub.store.security.SecurityUtils;
import com.agenthub.store.security.UserPrincipal;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ScopeContentService {

    private static final int SNAPSHOT_ID = 1;

    private final ScopeContentSnapshotMapper snapshotMapper;
    private final ObjectMapper objectMapper;
    private final JdbcTemplate jdbcTemplate;
    private volatile ObjectNode content;

    @PostConstruct
    synchronized void init() throws Exception {
        ScopeContentSnapshot snapshot = snapshotMapper.selectById(SNAPSHOT_ID);
        if (snapshot == null) {
            try (InputStream inputStream = new ClassPathResource(
                    "seed/agentscope-content.json").getInputStream()) {
                ObjectNode seed = (ObjectNode) objectMapper.readTree(inputStream);
                save(seed);
                content = seed;
            }
            return;
        }
        content = (ObjectNode) objectMapper.readTree(snapshot.getContentJson());
    }

    public JsonNode publicContent() {
        return content;
    }

    public boolean projectExists(String projectId) {
        return findById(array("projects"), projectId) != null;
    }

    public String projectTitle(String projectId) {
        if (projectId == null || projectId.isBlank()) return null;
        ObjectNode project = findById(array("projects"), projectId);
        return project == null ? null : project.path("title").asText();
    }

    public synchronized ObjectNode updateProject(String projectId,
                                                 com.agenthub.store.dto.scope.ScopeProjectUpdateRequest request) {
        ObjectNode project = findById(array("projects"), projectId);
        if (project == null) {
            throw BusinessException.notFound("项目不存在。");
        }
        if (request.getTitle() != null) project.put("title", request.getTitle().trim());
        if (request.getCategory() != null) project.put("category", request.getCategory().trim());
        if (request.getDescription() != null) project.put("description", request.getDescription());
        if (request.getSourceUrl() != null) project.put("sourceUrl", request.getSourceUrl().trim());
        if (request.getVersion() != null) project.put("version", request.getVersion().trim());
        if (request.getBody() != null) project.put("body", request.getBody());
        project.put("revision", project.path("revision").asInt(1) + 1);
        save(content);
        audit("保存项目", "project/" + projectId, request.getTitle());
        return project;
    }

    public synchronized ObjectNode setFeaturedEnabled(String featuredId, boolean enabled) {
        ObjectNode item = findById(array("featured"), featuredId);
        if (item == null) {
            throw BusinessException.notFound("精选内容不存在。");
        }
        item.put("enabled", enabled);
        save(content);
        audit(enabled ? "启用精选" : "停用精选", "featured/" + featuredId, null);
        return item;
    }

    public synchronized void deleteProject(String projectId) {
        ArrayNode projects = array("projects");
        if (findById(projects, projectId) == null) {
            throw BusinessException.notFound("项目不存在。");
        }
        for (int index = projects.size() - 1; index >= 0; index--) {
            if (projects.get(index).path("id").asText().equals(projectId)) projects.remove(index);
        }
        ArrayNode shares = array("shares");
        for (int index = shares.size() - 1; index >= 0; index--) {
            if (shares.get(index).path("projectId").asText().equals(projectId)) shares.remove(index);
        }
        ArrayNode questions = array("questions");
        for (int index = questions.size() - 1; index >= 0; index--) {
            JsonNode q = questions.get(index);
            if (q.path("targetId").asText().equals(projectId)) questions.remove(index);
        }
        save(content);
        audit("删除项目", "project/" + projectId, null);
    }

    public synchronized ObjectNode importProject(
            com.agenthub.store.dto.scope.ScopeProjectImportRequest request) {
        ObjectNode project = objectMapper.createObjectNode();
        project.put("id", "import-" + UUID.randomUUID());
        project.put("title", request.getTitle().trim());
        project.put("category", request.getCategory().trim());
        project.put("description", request.getDescription() == null ? "" : request.getDescription());
        project.put("sourceUrl", request.getSourceUrl() == null ? "" : request.getSourceUrl().trim());
        project.put("version", request.getVersion() == null ? "" : request.getVersion().trim());
        project.put("body", request.getBody() == null ? "" : request.getBody());
        project.put("isDemo", false);
        project.put("publishedAt", Instant.now().toString());
        project.put("releaseNumber", 1);
        project.putArray("materials");
        ((ArrayNode) content.withArray("projects")).insert(0, project);
        save(content);
        audit("导入项目", "project/" + project.path("id").asText(), request.getTitle());
        return project;
    }

    public synchronized ObjectNode updateMaterial(String projectId, String materialId,
                                                  com.agenthub.store.dto.scope.ScopeMaterialUpdateRequest request) {
        ObjectNode project = findById(array("projects"), projectId);
        if (project == null) throw BusinessException.notFound("项目不存在。");
        ArrayNode materials = (ArrayNode) project.withArray("materials");
        ObjectNode material = findById(materials, materialId);
        if (material == null) throw BusinessException.notFound("验证材料不存在。");
        if (request.getTitle() != null) material.put("title", request.getTitle().trim());
        if (request.getVersion() != null) material.put("version", request.getVersion().trim());
        if (request.getEnvironment() != null) material.put("environment", request.getEnvironment().trim());
        if (request.getBody() != null) material.put("body", request.getBody());
        save(content);
        audit("保存验证材料", "material/" + materialId, projectId);
        return material;
    }

    public synchronized void deleteQuestion(String questionId) {
        ArrayNode questions = array("questions");
        for (int index = questions.size() - 1; index >= 0; index--) {
            if (questions.get(index).path("id").asText().equals(questionId)) {
                questions.remove(index);
                save(content);
                audit("删除留言", "question/" + questionId, null);
                return;
            }
        }
        throw BusinessException.notFound("留言不存在。");
    }

    public synchronized void deleteShare(String shareId) {
        ArrayNode shares = array("shares");
        ObjectNode share = findById(shares, shareId);
        if (share == null) {
            throw BusinessException.notFound("分享不存在。");
        }
        for (int index = shares.size() - 1; index >= 0; index--) {
            if (shares.get(index).path("id").asText().equals(shareId)) {
                shares.remove(index);
            }
        }
        ArrayNode questions = array("questions");
        for (int index = questions.size() - 1; index >= 0; index--) {
            JsonNode question = questions.get(index);
            if (question.path("targetKind").asText().equals("share")
                    && question.path("targetId").asText().equals(shareId)) {
                questions.remove(index);
            }
        }
        save(content);
    }

    public synchronized ObjectNode addShare(ScopeShareRequest request) {
        ObjectNode project = findById(array("projects"), request.getProjectId());
        if (project == null) {
            throw BusinessException.badRequest("关联项目不存在。");
        }
        if (!java.util.Set.of("experience", "failure", "question")
                .contains(request.getExperienceType())) {
            throw BusinessException.badRequest("分享类型不合法。");
        }

        UserPrincipal user = SecurityUtils.currentUser();
        ObjectNode share = objectMapper.createObjectNode();
        share.put("id", "member-" + UUID.randomUUID());
        share.put("title", request.getTitle().trim());
        share.put("projectId", request.getProjectId());
        share.put("author", user.getNickname());
        share.put("body", request.getBody().trim());
        share.put("experienceType", request.getExperienceType());
        share.put("isDemo", false);
        share.put("visitorSubmitted", true);
        share.put("publishedAt", Instant.now().toString());
        share.put("releaseNumber", 1);
        ((ArrayNode) content.withArray("shares")).insert(0, share);
        save(content);
        return share;
    }

    public synchronized ObjectNode addQuestion(ScopeQuestionRequest request) {
        if (!request.getTargetKind().equals("project")
                && !request.getTargetKind().equals("share")) {
            throw BusinessException.badRequest("讨论对象类型不合法。");
        }
        ArrayNode targets = array(request.getTargetKind().equals("project")
                ? "projects" : "shares");
        if (findById(targets, request.getTargetId()) == null) {
            throw BusinessException.badRequest("讨论对象不存在。");
        }

        UserPrincipal user = SecurityUtils.currentUser();
        ObjectNode question = objectMapper.createObjectNode();
        question.put("id", "question-" + UUID.randomUUID());
        question.put("targetKind", request.getTargetKind());
        question.put("targetId", request.getTargetId());
        question.put("author", user.getNickname());
        question.put("question", request.getQuestion().trim());
        question.put("answer", "");
        question.put("answerAuthor", "");
        question.put("resolved", false);
        question.put("isDemo", false);
        question.put("visitorSubmitted", true);
        if (request.getParentId() != null) {
            question.put("parentId", request.getParentId());
        }
        question.put("publishedAt", Instant.now().toString());
        question.put("releaseNumber", 1);
        ((ArrayNode) content.withArray("questions")).insert(0, question);
        save(content);
        return question;
    }

    public List<java.util.Map<String, Object>> auditLogs() {
        return jdbcTemplate.queryForList(
                "SELECT id, actor_name AS actorName, action, target, detail, created_at AS createdAt " +
                "FROM scope_audit_log ORDER BY id DESC LIMIT 100");
    }

    private void audit(String action, String target, String detail) {
        UserPrincipal user = SecurityUtils.currentUser();
        jdbcTemplate.update(
                "INSERT INTO scope_audit_log(actor_id, actor_name, action, target, detail) VALUES (?,?,?,?,?)",
                user.getId(), user.getNickname(), action, target, detail);
    }

    private ArrayNode array(String field) {
        return (ArrayNode) content.withArray(field);
    }

    private ObjectNode findById(ArrayNode items, String id) {
        for (JsonNode item : items) {
            if (item.path("id").asText().equals(id) && item instanceof ObjectNode object) {
                return object;
            }
        }
        return null;
    }

    private void save(ObjectNode value) {
        ScopeContentSnapshot snapshot = new ScopeContentSnapshot();
        snapshot.setId(SNAPSHOT_ID);
        snapshot.setContentJson(value.toString());
        if (snapshotMapper.selectById(SNAPSHOT_ID) == null) {
            snapshotMapper.insert(snapshot);
        } else {
            snapshotMapper.updateById(snapshot);
        }
    }
}
