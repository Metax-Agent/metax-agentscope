package com.agenthub.store.config;

import com.agenthub.store.common.enums.RoleCode;
import com.agenthub.store.entity.SysRole;
import com.agenthub.store.entity.SysUser;
import com.agenthub.store.mapper.SysRoleMapper;
import com.agenthub.store.mapper.SysUserMapper;
import com.agenthub.store.mapper.SysUserRoleMapper;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Component
@Order(2)
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "app.demo", name = "seed-enabled",
        havingValue = "true", matchIfMissing = true)
public class DemoDataSeeder implements ApplicationRunner {

    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final SysUserRoleMapper userRoleMapper;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        ensureUser("admin", "平台管理员", "admin@agenthub.local",
                properties.getDemo().getAdminPassword(), RoleCode.ADMIN);
        ensureUser("demo", "演示成员", "demo@agenthub.local",
                properties.getDemo().getUserPassword(), RoleCode.USER);
        log.info("AgentScope demo accounts are ready");
    }

    private void ensureUser(String username, String nickname, String email,
                            String rawPassword, RoleCode roleCode) {
        SysUser user = userMapper.selectOne(new LambdaQueryWrapper<SysUser>()
                .eq(SysUser::getUsername, username));
        if (user == null) {
            user = new SysUser();
            user.setUsername(username);
            user.setNickname(nickname);
            user.setEmail(email);
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            user.setStatus(1);
            userMapper.insert(user);
        }
        SysRole role = ensureRole(roleCode);
        userRoleMapper.insertIgnore(user.getId(), role.getId());
    }

    private SysRole ensureRole(RoleCode roleCode) {
        SysRole role = roleMapper.selectOne(new LambdaQueryWrapper<SysRole>()
                .eq(SysRole::getCode, roleCode.name()));
        if (role == null) {
            role = new SysRole();
            role.setCode(roleCode.name());
            role.setName(roleCode == RoleCode.ADMIN ? "管理员" : "社区成员");
            role.setDescription(roleCode == RoleCode.ADMIN
                    ? "AgentScope 内容与用户管理权限" : "AgentScope 社区成员权限");
            roleMapper.insert(role);
        }
        return role;
    }
}
