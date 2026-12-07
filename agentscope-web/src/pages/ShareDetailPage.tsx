import {
  ArrowLeft,
  BookmarkSimple,
  Heart,
  Trash,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import remarkGfm from 'remark-gfm';
import { CommentsPanel } from '../components/CommentsPanel';
import { CommunityAvatar } from '../components/CommunityAvatar';
import { TEXT } from '../constants/text';
import { useAuth } from '../context/AuthContext';
import {
  deletePost,
  getPost,
  togglePostFavorite,
  togglePostLike,
  type CommunityPost,
} from '../services/communityApi';
import { experienceLabel, formatDateTime } from '../utils/format';

export default function ShareDetailPage() {
  const { shareId } = useParams<{ shareId: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!shareId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    getPost(shareId, token)
      .then((value) => {
        if (!cancelled) {
          setPost(value);
          document.title = `${value.title} · ${TEXT.app.title}`;
        }
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : '分享加载失败。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [shareId, token]);

  const requireLogin = () => {
    navigate(`/member-login?next=${encodeURIComponent(location.pathname)}`);
  };

  const like = async () => {
    if (!post) return;
    if (!token) return requireLogin();
    try {
      const result = await togglePostLike(token, post.id, post.liked);
      setPost({ ...post, liked: result.active, likeCount: result.count });
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : '操作失败。');
    }
  };

  const favorite = async () => {
    if (!post) return;
    if (!token) return requireLogin();
    try {
      const result = await togglePostFavorite(token, post.id, post.favorited);
      setPost({ ...post, favorited: result.active, favoriteCount: result.count });
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : '操作失败。');
    }
  };

  const remove = async () => {
    if (!post || !token || !window.confirm('确认删除这篇分享？')) return;
    try {
      await deletePost(token, post.id);
      navigate('/community');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : '删除失败。');
    }
  };

  if (loading) {
    return <section className="page-status"><h2>{TEXT.common.loading}</h2></section>;
  }

  if (error && !post) {
    return (
      <section className="page-status">
        <span className="eyebrow">NOT FOUND</span>
        <h2>分享不存在或已下架</h2>
        <p>{error}</p>
        <Link className="button primary" to="/community">返回分享频道</Link>
      </section>
    );
  }

  if (!post) return null;

  return (
    <article className="article-detail blog-detail">
      <Link className="back-link" to="/community">
        <ArrowLeft size={15} aria-hidden="true" /> 返回分享频道
      </Link>

      <span className="article-category">
        {experienceLabel(post.experienceType)}
        {post.projectTitle ? ` · ${post.projectTitle}` : ''}
      </span>
      <h1>{post.title}</h1>
      <div className="blog-detail-meta">
        <CommunityAvatar name={post.author.nickname} avatar={post.author.avatar} size="lg" />
        <div>
          <div className="blog-author-line">
            <strong>{post.author.nickname}</strong>
            {post.author.admin && <span className="author-badge">管理员</span>}
          </div>
          <p className="caption">
            {formatDateTime(post.publishedAt)} · {post.readMinutes} 分钟阅读 · {post.viewCount} 次浏览
          </p>
        </div>
        {post.canDelete && (
          <button className="button secondary blog-delete" type="button" onClick={remove}>
            <Trash size={15} /> 删除
          </button>
        )}
      </div>

      <section className="repo-reading blog-reading">
        <div className="managed-markdown">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content ?? ''}</ReactMarkdown>
        </div>
      </section>

      <div className="blog-detail-actions">
        <button
          type="button"
          className={post.liked ? 'active' : undefined}
          onClick={like}
          aria-pressed={post.liked}
        >
          <Heart size={18} weight={post.liked ? 'fill' : 'regular'} />
          {post.liked ? '已点赞' : '点赞'} {post.likeCount}
        </button>
        <button
          type="button"
          className={post.favorited ? 'active' : undefined}
          onClick={favorite}
          aria-pressed={post.favorited}
        >
          <BookmarkSimple size={18} weight={post.favorited ? 'fill' : 'regular'} />
          {post.favorited ? '已收藏' : '收藏'} {post.favoriteCount}
        </button>
        <button
          type="button"
          onClick={() => document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth' })}
        >
          评论 {post.commentCount}
        </button>
      </div>

      {post.projectId && post.projectTitle && (
        <Link className="blog-related-project" to={`/published/${post.projectId}`}>
          <span>关联 Agent</span>
          <strong>{post.projectTitle}</strong>
          <span>查看项目详情 →</span>
        </Link>
      )}

      <CommentsPanel
        targetType="POST"
        targetId={post.id}
        onCountChange={(count) => setPost((current) => current ? { ...current, commentCount: count } : current)}
      />
    </article>
  );
}
