package com.agenthub.store.dto.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    @NotBlank(message = "昵称不能为空")
    @Size(max = 50)
    private String nickname;

    @Email(message = "邮箱格式不正确")
    @Size(max = 120)
    private String email;

    @Size(max = 255)
    private String avatar;
}
