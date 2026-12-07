package com.agenthub.store.dto.scope;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ScopeShareRequest {

    @NotBlank(message = "分享标题不能为空")
    @Size(max = 200)
    private String title;

    @NotBlank(message = "请选择关联项目")
    private String projectId;

    @NotBlank(message = "分享正文不能为空")
    @Size(max = 20000)
    private String body;

    @NotBlank(message = "请选择分享类型")
    private String experienceType;
}
