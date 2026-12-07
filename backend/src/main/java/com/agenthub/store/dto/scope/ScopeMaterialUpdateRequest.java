package com.agenthub.store.dto.scope;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ScopeMaterialUpdateRequest {
    @Size(max = 200)
    private String title;
    @Size(max = 100)
    private String version;
    @Size(max = 500)
    private String environment;
    @Size(max = 1000000)
    private String body;
}
