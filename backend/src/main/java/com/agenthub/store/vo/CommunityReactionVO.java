package com.agenthub.store.vo;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class CommunityReactionVO {
    private boolean active;
    private int count;
}
