package com.agenthub.store.vo;

import lombok.Data;

import java.io.Serializable;

@Data
public class AuthTokenVO implements Serializable {
    private String accessToken;
    private String tokenType = "Bearer";
    private String expiresAt;
    private UserVO user;
}
