import {
  BookmarkSimple,
  ChatCircle,
  Heart,
} from '@phosphor-icons/react';
import { useEffect, useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  togglePostFavorite,
  togglePostLike,
  type CommunityPost,
} from '../services/communityApi';
import { experienceLabel, formatDate } from '../utils/format';
import { CommunityAvatar } from './CommunityAvatar';

interface PostCardProps {
  post: CommunityPost;
  onUpdate?: (post: CommunityPost) => void;
}

export function PostCard({ post: incoming, onUpdate }: PostCardProps) {
  const [post, setPost] = useState(incoming);
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => setPost(incoming), [incoming]);

  const requireLogin = () => {
    navigate(`/member-login?next=${encodeURIComponent(location.pathname)}`);
  };

  const apply = (next: CommunityPost) => {
    setPost(next);
    onUpdate?.(next);
  };

  const like = async (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!token) return requireLogin();
    try {
      const result = await togglePostLike(token, post.id, post.liked);
      apply({
        ...post,
        liked: result.active,
        likeCount: result.count,
      });
    } catch {
      // 网络失败时保留原状态，用户可再次点击。
    }
  };

  const favorite = async (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!token) return requireLogin();
    try {
      const result = await togglePostFavorite(token, post.id, post.favorited);
      apply({
        ...post,
        favorited: result.active,
        favoriteCount: result.count,
      });
    } catch {
      // 同上。
    }
  };

  return (
    <article className="community-article blog-card">
      <div className="blog-card-topline">
        <span className="article-category">
          {experienceLabel(post.experienceType)}
          {post.projectTitle ? ` · ${post.projectTitle}` : ''}
        </span>
        {post.pinned && <span className="blog-pin">置顶</span>}
      </div>
      <h2>
        <Link to={`/published-share/${post.id}`}>{post.title}</Link>
      </h2>
      <p>{post.excerpt}</p>
      <div className="blog-meta">
        <CommunityAvatar name={post.author.nickname} avatar={post.author.avatar} />
        <span className="blog-author">{post.author.nickname}</span>
        {post.author.admin && <span className="author-badge">管理员</span>}
        <span>{formatDate(post.publishedAt)}</span>
        <span>{post.readMinutes} 分钟阅读</span>
        <span>{post.viewCount} 次浏览</span>
      </div>
      <div className="blog-actions">
        <button
          type="button"
          className={post.liked ? 'active' : undefined}
          onClick={like}
          aria-pressed={post.liked}
        >
          <Heart size={17} weight={post.liked ? 'fill' : 'regular'} />
          {post.likeCount}
        </button>
        <button
          type="button"
          className={post.favorited ? 'active' : undefined}
          onClick={favorite}
          aria-pressed={post.favorited}
        >
          <BookmarkSimple size={17} weight={post.favorited ? 'fill' : 'regular'} />
          {post.favoriteCount}
        </button>
        <Link to={`/published-share/${post.id}#comments`}>
          <ChatCircle size={17} />
          {post.commentCount}
        </Link>
      </div>
    </article>
  );
}
