package com.agenthub.store.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("scope_wallet_entry")
public class ScopeWalletEntry {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long walletId;
    private String kind;
    private Integer points;
    private Integer quota;
    private String reason;
    private String requestId;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
}
