package com.agenthub.store.dto.scope;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ScopeProjectUpdateRequest {
    @Size(max = 200)
    private String title;
    @Size(max = 50)
    private String category;
    @Size(max = 1000)
    private String description;
    @Size(max = 2000)
    private String sourceUrl;
    @Size(max = 100)
    private String version;
    @Size(max = 1000000)
    private String body;
}
