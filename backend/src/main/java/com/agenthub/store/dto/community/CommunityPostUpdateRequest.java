package com.agenthub.store.dto.community;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CommunityPostUpdateRequest {

    @Size(max = 64)
    private String projectId;

    @Size(max = 200)
    private String title;

    @Size(max = 50000)
    private String content;

    private String experienceType;
}
