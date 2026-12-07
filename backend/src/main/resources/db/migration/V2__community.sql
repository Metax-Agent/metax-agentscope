CREATE TABLE community_post (
  id               VARCHAR(64)  NOT NULL,
  author_id        BIGINT       NOT NULL,
  author_name      VARCHAR(100) NULL,
  project_id       VARCHAR(64)  NULL,
  title            VARCHAR(200) NOT NULL,
  content          MEDIUMTEXT   NOT NULL,
  experience_type  VARCHAR(20)  NOT NULL DEFAULT 'experience',
  status           VARCHAR(20)  NOT NULL DEFAULT 'PUBLISHED',
  pinned           TINYINT      NOT NULL DEFAULT 0,
  view_count       INT          NOT NULL DEFAULT 0,
  like_count       INT          NOT NULL DEFAULT 0,
  favorite_count   INT          NOT NULL DEFAULT 0,
  comment_count    INT          NOT NULL DEFAULT 0,
  published_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  created_at       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_post_feed (status, pinned, published_at),
  KEY idx_post_project (project_id, status, published_at),
  KEY idx_post_author (author_id, published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='AgentScope community posts';

CREATE TABLE community_comment (
  id           VARCHAR(64)  NOT NULL,
  target_type  VARCHAR(20)  NOT NULL,
  target_id    VARCHAR(64)  NOT NULL,
  author_id    BIGINT       NOT NULL,
  author_name  VARCHAR(100) NULL,
  parent_id    VARCHAR(64)  NULL,
  root_id      VARCHAR(64)  NULL,
  content      VARCHAR(5000) NOT NULL,
  like_count   INT          NOT NULL DEFAULT 0,
  status       VARCHAR(20)  NOT NULL DEFAULT 'PUBLISHED',
  created_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_comment_target (target_type, target_id, status, created_at),
  KEY idx_comment_root (root_id, status, created_at),
  KEY idx_comment_author (author_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='AgentScope comments for posts and projects';

CREATE TABLE community_reaction (
  id           BIGINT      NOT NULL AUTO_INCREMENT,
  user_id      BIGINT      NOT NULL,
  target_type  VARCHAR(20) NOT NULL,
  target_id    VARCHAR(64) NOT NULL,
  reaction     VARCHAR(20) NOT NULL,
  created_at   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_community_reaction (user_id, target_type, target_id, reaction),
  KEY idx_reaction_target (target_type, target_id, reaction)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Likes and favorites';

CREATE TABLE community_project_stat (
  project_id    VARCHAR(64) NOT NULL,
  comment_count INT         NOT NULL DEFAULT 0,
  like_count    INT         NOT NULL DEFAULT 0,
  favorite_count INT        NOT NULL DEFAULT 0,
  updated_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Project discussion counters';
