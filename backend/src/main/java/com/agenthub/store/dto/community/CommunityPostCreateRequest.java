package com.agenthub.store.dto.community;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CommunityPostCreateRequest {

    @Size(max = 64)
    private String projectId;

    @NotBlank(message = "分享标题不能为空")
    @Size(max = 200)
    private String title;

    @NotBlank(message = "分享正文不能为空")
    @Size(max = 50000)
    private String content;

    @NotBlank(message = "请选择分享类型")
    private String experienceType;
}
