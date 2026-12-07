package com.agenthub.store.mapper;

import com.agenthub.store.entity.CommunityComment;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Update;

public interface CommunityCommentMapper extends BaseMapper<CommunityComment> {

    @Update("UPDATE community_comment SET like_count = GREATEST(0, like_count + #{delta}) WHERE id = #{id}")
    int addLikeCount(@Param("id") String id, @Param("delta") int delta);
}
