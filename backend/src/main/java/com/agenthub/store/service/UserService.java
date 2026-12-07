package com.agenthub.store.service;

import com.agenthub.store.common.DateTimeUtils;
import com.agenthub.store.common.ErrorCode;
import com.agenthub.store.dto.user.ChangePasswordRequest;
import com.agenthub.store.dto.user.UpdateProfileRequest;
import com.agenthub.store.entity.SysUser;
import com.agenthub.store.exception.BusinessException;
import com.agenthub.store.mapper.SysUserMapper;
import com.agenthub.store.security.SecurityUtils;
import com.agenthub.store.vo.UserVO;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final SysUserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    public UserVO getCurrentUser() {
        return getById(SecurityUtils.currentUserId());
    }

    public UserVO getById(Long userId) {
        SysUser user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        return toVO(user);
    }

    @Transactional
    public UserVO updateProfile(UpdateProfileRequest request) {
        Long userId = SecurityUtils.currentUserId();
        SysUser user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        String email = request.getEmail() == null || request.getEmail().isBlank()
                ? null : request.getEmail().trim();
        if (email != null) {
            Long emailCount = userMapper.selectCount(new LambdaQueryWrapper<SysUser>()
                    .eq(SysUser::getEmail, email)
                    .ne(SysUser::getId, userId));
            if (emailCount > 0) {
                throw BusinessException.conflict("邮箱已被使用");
            }
        }
        user.setNickname(request.getNickname().trim());
        user.setEmail(email);
        user.setAvatar(request.getAvatar());
        userMapper.updateById(user);
        return toVO(user);
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        Long userId = SecurityUtils.currentUserId();
        SysUser user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        if (!passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
            throw BusinessException.badRequest("原密码不正确");
        }
        if (request.getOldPassword().equals(request.getNewPassword())) {
            throw BusinessException.badRequest("新密码不能与原密码相同");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userMapper.updateById(user);
    }

    public UserVO toVO(SysUser user) {
        UserVO vo = new UserVO();
        vo.setId(String.valueOf(user.getId()));
        vo.setUsername(user.getUsername());
        vo.setNickname(user.getNickname());
        vo.setEmail(user.getEmail());
        vo.setAvatar(user.getAvatar());
        vo.setStatus(user.getStatus());
        vo.setRoles(userMapper.selectRoleCodes(user.getId()));
        vo.setLastLoginAt(DateTimeUtils.dateTime(user.getLastLoginAt()));
        vo.setCreatedAt(DateTimeUtils.dateTime(user.getCreatedAt()));
        return vo;
    }

    public UserVO requireUser(Long userId) {
        SysUser user = userMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "用户不存在");
        }
        return toVO(user);
    }

    public List<String> roleCodes(Long userId) {
        return userMapper.selectRoleCodes(userId);
    }
}
