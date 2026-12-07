package com.agenthub.store.mapper;

import com.agenthub.store.entity.CommunityPost;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Update;

public interface CommunityPostMapper extends BaseMapper<CommunityPost> {

    @Update("UPDATE community_post SET view_count = view_count + 1 WHERE id = #{id}")
    int incrementView(@Param("id") String id);

    @Update("UPDATE community_post SET like_count = GREATEST(0, like_count + #{delta}) WHERE id = #{id}")
    int addLikeCount(@Param("id") String id, @Param("delta") int delta);

    @Update("UPDATE community_post SET favorite_count = GREATEST(0, favorite_count + #{delta}) WHERE id = #{id}")
    int addFavoriteCount(@Param("id") String id, @Param("delta") int delta);

    @Update("UPDATE community_post SET comment_count = GREATEST(0, comment_count + #{delta}) WHERE id = #{id}")
    int addCommentCount(@Param("id") String id, @Param("delta") int delta);
}
