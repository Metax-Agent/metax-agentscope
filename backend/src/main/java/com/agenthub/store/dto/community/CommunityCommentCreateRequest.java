package com.agenthub.store.dto.community;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CommunityCommentCreateRequest {

    @NotBlank(message = "评论目标类型不能为空")
    private String targetType;

    @NotBlank(message = "评论目标不能为空")
    private String targetId;

    @NotBlank(message = "评论内容不能为空")
    @Size(max = 5000)
    private String content;

    @Size(max = 64)
    private String parentId;
}
