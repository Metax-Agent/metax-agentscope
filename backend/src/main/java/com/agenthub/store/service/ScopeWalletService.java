package com.agenthub.store.service;

import com.agenthub.store.common.DateTimeUtils;
import com.agenthub.store.entity.ScopeWallet;
import com.agenthub.store.entity.ScopeWalletEntry;
import com.agenthub.store.exception.BusinessException;
import com.agenthub.store.mapper.ScopeWalletEntryMapper;
import com.agenthub.store.mapper.ScopeWalletMapper;
import com.agenthub.store.security.SecurityUtils;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ScopeWalletService {

    private static final int INITIAL_POINTS = 100;
    private static final int INITIAL_QUOTA = 10_000;
    private static final int REDEEM_POINTS = 100;
    private static final int REDEEM_QUOTA = 5_000;
    private static final int MOCK_COST = 500;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final ScopeWalletMapper walletMapper;
    private final ScopeWalletEntryMapper entryMapper;

    @Transactional
    public Map<String, Object> adminAdjust(Long userId, int amount, String reason) {
        ScopeWallet wallet = walletMapper.selectOne(new LambdaQueryWrapper<ScopeWallet>()
                .eq(ScopeWallet::getUserId, userId));
        if (wallet == null) {
            throw BusinessException.notFound("该用户尚未开通积分钱包。");
        }
        if (amount == 0 || amount > 100000 || amount < -100000) {
            throw BusinessException.badRequest("积分调整须为非零整数，绝对值不超过 100000。");
        }
        if (wallet.getPoints() + amount < 0) {
            throw BusinessException.conflict("扣减后积分不能为负。");
        }
        wallet.setPoints(wallet.getPoints() + amount);
        walletMapper.updateById(wallet);
        append(wallet, "adjustment", amount, 0,
                reason == null || reason.isBlank() ? "管理员调整" : reason, null);
        return toSummary(wallet, null);
    }

    public List<Map<String, Object>> adminSummary() {
        return walletMapper.selectList(null).stream().map(wallet -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("userId", String.valueOf(wallet.getUserId()));
            row.put("points", wallet.getPoints());
            row.put("quota", wallet.getQuota());
            row.put("claimed", Boolean.TRUE.equals(wallet.getClaimed()));
            row.put("keyActive", Boolean.TRUE.equals(wallet.getKeyActive()));
            return row;
        }).toList();
    }

    @Transactional
    public Map<String, Object> summary() {
        ScopeWallet wallet = ensureWallet();
        return toSummary(wallet, null);
    }

    @Transactional
    public Map<String, Object> action(String action, Map<String, Object> input) {
        ScopeWallet wallet = ensureWallet();
        Map<String, Object> body = input == null ? Map.of() : input;
        String issuedKey = null;

        if (requiresRequestId(action)) {
            String requestId = stringValue(body.get("requestId"));
            if (requestId == null || requestId.length() > 64) {
                throw BusinessException.badRequest("请求编号无效。");
            }
            ScopeWalletEntry existing = entryMapper.selectOne(
                    new LambdaQueryWrapper<ScopeWalletEntry>()
                            .eq(ScopeWalletEntry::getRequestId, requestId));
            if (existing != null) {
                return toSummary(wallet, null);
            }
        }

        switch (action) {
            case "claim" -> {
                if (Boolean.TRUE.equals(wallet.getClaimed())) {
                    return toSummary(wallet, null);
                }
                wallet.setClaimed(true);
                wallet.setQuota(wallet.getQuota() + INITIAL_QUOTA);
                append(wallet, "claim", 0, INITIAL_QUOTA, null,
                        stringValue(body.get("requestId")));
                if (wallet.getDemoKeyHash() == null) {
                    issuedKey = issueKey(wallet);
                }
            }
            case "redeem" -> {
                if (wallet.getPoints() < REDEEM_POINTS) {
                    throw BusinessException.conflict("积分不足。");
                }
                wallet.setPoints(wallet.getPoints() - REDEEM_POINTS);
                wallet.setQuota(wallet.getQuota() + REDEEM_QUOTA);
                append(wallet, "redeem", -REDEEM_POINTS, REDEEM_QUOTA, null,
                        stringValue(body.get("requestId")));
                if (wallet.getDemoKeyHash() == null) {
                    issuedKey = issueKey(wallet);
                }
            }
            case "simulate" -> {
                String suppliedKey = stringValue(body.get("key"));
                if (suppliedKey == null || !Boolean.TRUE.equals(wallet.getKeyActive())
                        || !hash(suppliedKey).equals(wallet.getDemoKeyHash())) {
                    throw BusinessException.forbidden("演示 Key 无效或已撤销。");
                }
                if (wallet.getQuota() < MOCK_COST) {
                    throw BusinessException.conflict("模拟额度不足。");
                }
                wallet.setQuota(wallet.getQuota() - MOCK_COST);
                append(wallet, "simulate", 0, -MOCK_COST, null,
                        stringValue(body.get("requestId")));
            }
            case "revoke" -> {
                if (Boolean.TRUE.equals(wallet.getKeyActive())) {
                    wallet.setKeyActive(false);
                    append(wallet, "revoke", 0, 0, null, null);
                }
            }
            case "issue" -> {
                if (!Boolean.TRUE.equals(wallet.getClaimed()) && wallet.getQuota() == 0
                        && wallet.getDemoKeyHash() == null) {
                    throw BusinessException.conflict("请先领取初始额度或兑换。");
                }
                issuedKey = issueKey(wallet);
            }
            default -> throw BusinessException.notFound("额度操作不存在。");
        }

        walletMapper.updateById(wallet);
        return toSummary(wallet, issuedKey);
    }

    private ScopeWallet ensureWallet() {
        Long userId = SecurityUtils.currentUserId();
        ScopeWallet wallet = walletMapper.selectOne(new LambdaQueryWrapper<ScopeWallet>()
                .eq(ScopeWallet::getUserId, userId));
        if (wallet != null) return wallet;

        wallet = new ScopeWallet();
        wallet.setUserId(userId);
        wallet.setPoints(INITIAL_POINTS);
        wallet.setQuota(0);
        wallet.setClaimed(false);
        wallet.setKeyActive(false);
        walletMapper.insert(wallet);
        ScopeWalletEntry initial = new ScopeWalletEntry();
        initial.setWalletId(wallet.getId());
        initial.setKind("initial");
        initial.setPoints(INITIAL_POINTS);
        initial.setQuota(0);
        initial.setReason("初始积分");
        entryMapper.insert(initial);
        return wallet;
    }

    private void append(ScopeWallet wallet, String kind, int points, int quota,
                        String reason, String requestId) {
        ScopeWalletEntry entry = new ScopeWalletEntry();
        entry.setWalletId(wallet.getId());
        entry.setKind(kind);
        entry.setPoints(points);
        entry.setQuota(quota);
        entry.setReason(reason);
        entry.setRequestId(requestId);
        entryMapper.insert(entry);
    }

    private String issueKey(ScopeWallet wallet) {
        byte[] random = new byte[24];
        RANDOM.nextBytes(random);
        String raw = "DEMO_ONLY_" + Base64.getUrlEncoder().withoutPadding().encodeToString(random);
        wallet.setDemoKeyHash(hash(raw));
        wallet.setDemoKeySuffix(raw.substring(Math.max(0, raw.length() - 6)));
        wallet.setKeyActive(true);
        return raw;
    }

    private Map<String, Object> toSummary(ScopeWallet wallet, String issuedKey) {
        List<ScopeWalletEntry> entries = entryMapper.selectList(
                new LambdaQueryWrapper<ScopeWalletEntry>()
                        .eq(ScopeWalletEntry::getWalletId, wallet.getId())
                        .orderByDesc(ScopeWalletEntry::getCreatedAt)
                        .last("LIMIT 50"));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("rules", Map.of(
                "initialQuota", INITIAL_QUOTA,
                "redeemPoints", REDEEM_POINTS,
                "redeemQuota", REDEEM_QUOTA,
                "mockCost", MOCK_COST));
        result.put("points", wallet.getPoints());
        result.put("quota", wallet.getQuota());
        result.put("claimed", Boolean.TRUE.equals(wallet.getClaimed()));
        result.put("key", wallet.getDemoKeyHash() == null ? null : Map.of(
                "active", Boolean.TRUE.equals(wallet.getKeyActive()),
                "suffix", wallet.getDemoKeySuffix()));
        result.put("entries", entries.stream().map(entry -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", String.valueOf(entry.getId()));
            item.put("kind", entry.getKind());
            item.put("points", entry.getPoints());
            item.put("quota", entry.getQuota());
            item.put("at", DateTimeUtils.dateTime(entry.getCreatedAt()));
            item.put("reason", entry.getReason());
            return item;
        }).toList());
        if (issuedKey != null) result.put("issuedKey", issuedKey);
        return result;
    }

    private boolean requiresRequestId(String action) {
        return action.equals("redeem") || action.equals("simulate");
    }

    private String stringValue(Object value) {
        return value instanceof String text && !text.isBlank() ? text : null;
    }

    private String hash(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256")
                            .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }
}
