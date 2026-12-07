package com.agenthub.store.vo;

import lombok.Data;

@Data
public class CommunityProjectStatsVO {
    private String projectId;
    private int commentCount;
    private int likeCount;
    private int favoriteCount;
}
