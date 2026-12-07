package com.agenthub.store.controller;

import com.agenthub.store.common.ApiResponse;
import com.agenthub.store.service.ScopeWalletService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/scope/admin")
@RequiredArgsConstructor
public class AdminScopeWalletController {

    private final ScopeWalletService walletService;

    @GetMapping("/points")
    public ApiResponse<List<Map<String, Object>>> points() {
        return ApiResponse.success(walletService.adminSummary());
    }

    @org.springframework.web.bind.annotation.PostMapping("/points/adjust")
    public ApiResponse<Map<String, Object>> adjust(
            @org.springframework.web.bind.annotation.RequestBody Map<String, Object> body) {
        Object id = body.get("userId");
        Object amount = body.get("amount");
        Long userId = id instanceof Number number ? number.longValue()
                : Long.valueOf(String.valueOf(id));
        int delta = amount instanceof Number number ? number.intValue()
                : Integer.parseInt(String.valueOf(amount));
        return ApiResponse.success(walletService.adminAdjust(
                userId, delta, body.get("reason") instanceof String text ? text : null));
    }
}
