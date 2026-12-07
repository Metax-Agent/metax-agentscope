package com.agenthub.store.vo;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class CommunityCommentVO {
    private String id;
    private String targetType;
    private String targetId;
    private CommunityAuthorVO author;
    private String content;
    private String parentId;
    private String rootId;
    private String replyToName;
    private int likeCount;
    private boolean liked;
    private boolean mine;
    private boolean canDelete;
    private String status;
    private String createdAt;
    private List<CommunityCommentVO> replies = new ArrayList<>();
}
