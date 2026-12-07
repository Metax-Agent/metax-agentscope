package com.agenthub.store.dto.community;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CommunityStatusRequest {
    @NotBlank
    private String status;
}
