package com.agenthub.store.controller;

import com.agenthub.store.common.ApiResponse;
import com.agenthub.store.service.ScopeWalletService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/scope/wallet")
@RequiredArgsConstructor
public class ScopeWalletController {

    private final ScopeWalletService walletService;

    @GetMapping
    public ApiResponse<Map<String, Object>> summary() {
        return ApiResponse.success(walletService.summary());
    }

    @PostMapping("/{action}")
    public ApiResponse<Map<String, Object>> action(
            @PathVariable String action,
            @RequestBody(required = false) Map<String, Object> body) {
        return ApiResponse.success(walletService.action(action, body));
    }
}
