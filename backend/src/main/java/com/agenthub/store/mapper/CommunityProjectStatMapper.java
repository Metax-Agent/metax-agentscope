package com.agenthub.store.mapper;

import com.agenthub.store.entity.CommunityProjectStat;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;

public interface CommunityProjectStatMapper extends BaseMapper<CommunityProjectStat> {

    @Insert("""
            INSERT INTO community_project_stat(project_id, comment_count, like_count, favorite_count)
            VALUES(#{projectId}, #{commentDelta}, #{likeDelta}, #{favoriteDelta})
            ON DUPLICATE KEY UPDATE
              comment_count = GREATEST(0, comment_count + VALUES(comment_count)),
              like_count = GREATEST(0, like_count + VALUES(like_count)),
              favorite_count = GREATEST(0, favorite_count + VALUES(favorite_count))
            """)
    int addCounts(@Param("projectId") String projectId,
                  @Param("commentDelta") int commentDelta,
                  @Param("likeDelta") int likeDelta,
                  @Param("favoriteDelta") int favoriteDelta);
}
