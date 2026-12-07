package com.agenthub.store.vo;

import lombok.Data;

@Data
public class CommunityPostVO {
    private String id;
    private String title;
    private String excerpt;
    private String content;
    private CommunityAuthorVO author;
    private String projectId;
    private String projectTitle;
    private String experienceType;
    private String status;
    private boolean pinned;
    private int viewCount;
    private int likeCount;
    private int favoriteCount;
    private int commentCount;
    private boolean liked;
    private boolean favorited;
    private boolean mine;
    private boolean canEdit;
    private boolean canDelete;
    private int readMinutes;
    private String publishedAt;
    private String createdAt;
}
