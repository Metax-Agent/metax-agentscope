package com.agenthub.store.dto.scope;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ScopeQuestionRequest {

    @NotBlank(message = "请指定讨论对象类型")
    private String targetKind;

    @NotBlank(message = "请指定讨论对象")
    private String targetId;

    @NotBlank(message = "留言内容不能为空")
    @Size(max = 5000)
    private String question;

    @Size(max = 64)
    private String parentId;
}
