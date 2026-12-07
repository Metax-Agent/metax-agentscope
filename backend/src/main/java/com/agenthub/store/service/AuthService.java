package com.agenthub.store.service;

import com.agenthub.store.common.DateTimeUtils;
import com.agenthub.store.common.ErrorCode;
import com.agenthub.store.common.enums.RoleCode;
import com.agenthub.store.dto.auth.LoginRequest;
import com.agenthub.store.dto.auth.RegisterRequest;
import com.agenthub.store.entity.SysRole;
import com.agenthub.store.entity.SysUser;
import com.agenthub.store.entity.SysUserRole;
import com.agenthub.store.exception.BusinessException;
import com.agenthub.store.mapper.SysRoleMapper;
import com.agenthub.store.mapper.SysUserMapper;
import com.agenthub.store.mapper.SysUserRoleMapper;
import com.agenthub.store.security.JwtTokenProvider;
import com.agenthub.store.security.TokenBlacklistService;
import com.agenthub.store.security.UserPrincipal;
import com.agenthub.store.vo.AuthTokenVO;
import com.agenthub.store.vo.UserVO;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final SysUserRoleMapper userRoleMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final TokenBlacklistService tokenBlacklistService;
    private final UserService userService;

    @Transactional
    public UserVO register(RegisterRequest request) {
        if (userMapper.selectCount(new LambdaQueryWrapper<SysUser>()
                .eq(SysUser::getUsername, request.getUsername())) > 0) {
            throw BusinessException.conflict("用户名已存在");
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()
                && userMapper.selectCount(new LambdaQueryWrapper<SysUser>()
                .eq(SysUser::getEmail, request.getEmail())) > 0) {
            throw BusinessException.conflict("邮箱已被使用");
        }

        SysUser user = new SysUser();
        user.setUsername(request.getUsername());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setNickname(request.getNickname());
        user.setEmail(blankToNull(request.getEmail()));
        user.setStatus(1);
        userMapper.insert(user);

        SysRole role = roleMapper.selectOne(new LambdaQueryWrapper<SysRole>()
                .eq(SysRole::getCode, RoleCode.USER.name()));
        if (role == null) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "系统角色未初始化");
        }
        userRoleMapper.insertIgnore(user.getId(), role.getId());

        return userService.toVO(user);
    }

    public AuthTokenVO login(LoginRequest request) {
        SysUser user = userMapper.selectOne(new LambdaQueryWrapper<SysUser>()
                .eq(SysUser::getUsername, request.getUsername()));
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "用户名或密码错误");
        }
        if (!Integer.valueOf(1).equals(user.getStatus())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "账号已被禁用");
        }

        List<String> roles = userMapper.selectRoleCodes(user.getId());
        UserPrincipal principal = new UserPrincipal(
                user.getId(), user.getUsername(), user.getPasswordHash(),
                user.getNickname(), user.getEmail(), true, roles);

        JwtTokenProvider.IssuedToken issuedToken = tokenProvider.issue(principal);
        user.setLastLoginAt(LocalDateTime.now());
        userMapper.updateById(user);

        AuthTokenVO response = new AuthTokenVO();
        response.setAccessToken(issuedToken.token());
        response.setExpiresAt(DateTimeUtils.instant(issuedToken.expiresAt()));
        response.setUser(userService.toVO(user));
        return response;
    }

    public void logout(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return;
        }
        try {
            Claims claims = tokenProvider.parse(authorizationHeader.substring(7).trim());
            tokenBlacklistService.blacklist(claims.getId(), tokenProvider.remainingSeconds(claims));
        } catch (Exception ignored) {
            // 无效 Token 本身无需注销，直接返回成功即可。
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
