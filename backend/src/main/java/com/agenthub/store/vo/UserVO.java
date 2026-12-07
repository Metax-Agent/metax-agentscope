package com.agenthub.store.vo;

import lombok.Data;

import java.io.Serializable;
import java.util.List;

@Data
public class UserVO implements Serializable {
    private String id;
    private String username;
    private String nickname;
    private String email;
    private String avatar;
    private Integer status;
    private List<String> roles;
    private String lastLoginAt;
    private String createdAt;
}
