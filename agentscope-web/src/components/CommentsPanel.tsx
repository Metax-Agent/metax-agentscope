import {
  ChatCircle,
  Heart,
  Trash,
} from '@phosphor-icons/react';
import {
  useEffect,
  useState,
  type FormEvent,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  createComment,
  deleteComment,
  listComments,
  toggleCommentLike,
  type CommunityComment,
} from '../services/communityApi';
import { formatDateTime } from '../utils/format';
import { CommunityAvatar } from './CommunityAvatar';

interface CommentsPanelProps {
  targetType: 'POST' | 'PROJECT';
  targetId: string;
  onCountChange?: (count: number) => void;
}

interface ReplyTarget {
  id: string;
  name: string;
}

export function CommentsPanel({
  targetType,
  targetId,
  onCountChange,
}: CommentsPanelProps) {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<'latest' | 'hot'>('latest');
  const [content, setContent] = useState('');
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const pageSize = 20;

  const load = async (nextPage = 1, append = false) => {
    setLoading(true);
    setError('');
    try {
      const result = await listComments(
        targetType,
        targetId,
        nextPage,
        pageSize,
        sort,
        token,
      );
      setComments((current) =>
        append ? [...current, ...result.records] : result.records,
      );
      setPage(nextPage);
      setTotal(result.total);
      onCountChange?.(result.total);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '评论加载失败。');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetType, targetId, sort, token]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) {
      navigate(`/member-login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    if (!content.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await createComment(token, {
        targetType,
        targetId,
        content: content.trim(),
        parentId: replyTo?.id,
      });
      setContent('');
      setReplyTo(null);
      await load(1, false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '评论发布失败。');
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (comment: CommunityComment) => {
    if (!token || !window.confirm('确认删除这条评论？')) return;
    try {
      await deleteComment(token, comment.id);
      await load(1, false);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : '删除失败。');
    }
  };

  const like = async (comment: CommunityComment) => {
    if (!token) {
      navigate(`/member-login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    try {
      const result = await toggleCommentLike(token, comment.id, comment.liked);
      setComments((current) =>
        updateComment(current, comment.id, {
          liked: result.active,
          likeCount: result.count,
        }),
      );
    } catch (likeError) {
      setError(likeError instanceof Error ? likeError.message : '点赞失败。');
    }
  };

  return (
    <section className="comments-panel" id="comments">
      <div className="comments-heading">
        <h2>
          <ChatCircle size={20} aria-hidden="true" /> 讨论 {total}
        </h2>
        <div className="comments-sort">
          <button
            type="button"
            className={sort === 'latest' ? 'selected' : undefined}
            onClick={() => setSort('latest')}
          >
            最新
          </button>
          <button
            type="button"
            className={sort === 'hot' ? 'selected' : undefined}
            onClick={() => setSort('hot')}
          >
            热门
          </button>
        </div>
      </div>

      {token && user ? (
        <form className="comment-composer" onSubmit={submit}>
          <div className="comment-composer-head">
            <CommunityAvatar name={user.nickname} avatar={user.avatar} />
            <span>
              以 <strong>{user.nickname}</strong> 的身份参与讨论
            </span>
          </div>
          {replyTo && (
            <div className="reply-hint">
              回复 @{replyTo.name}
              <button type="button" onClick={() => setReplyTo(null)}>
                取消
              </button>
            </div>
          )}
          <textarea
            rows={4}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="写下你的经验、疑问或不同看法…"
            maxLength={5000}
          />
          <div className="comment-composer-footer">
            <span className="caption">{content.length}/5000</span>
            <button className="button primary" type="submit" disabled={submitting || !content.trim()}>
              {submitting ? '发布中…' : '发布评论'}
            </button>
          </div>
        </form>
      ) : (
        <div className="comment-login-hint">
          <Link to={`/member-login?next=${encodeURIComponent(location.pathname)}`}>
            登录
          </Link>
          后参与讨论。
        </div>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}

      {loading && comments.length === 0 ? (
        <p className="caption">正在加载评论…</p>
      ) : comments.length === 0 ? (
        <p className="empty-results">还没有评论，来发表第一条讨论吧。</p>
      ) : (
        <div className="comment-list">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onReply={(target) => setReplyTo(target)}
              onLike={like}
              onDelete={remove}
            />
          ))}
        </div>
      )}

      {page * pageSize < total && (
        <button
          type="button"
          className="button secondary load-more-comments"
          disabled={loading}
          onClick={() => load(page + 1, true)}
        >
          {loading ? '加载中…' : '加载更多评论'}
        </button>
      )}
    </section>
  );
}

function CommentItem({
  comment,
  onReply,
  onLike,
  onDelete,
}: {
  comment: CommunityComment;
  onReply: (target: ReplyTarget) => void;
  onLike: (comment: CommunityComment) => void;
  onDelete: (comment: CommunityComment) => void;
}) {
  return (
    <article className="comment-item">
      <CommunityAvatar name={comment.author.nickname} avatar={comment.author.avatar} />
      <div className="comment-body">
        <div className="comment-author-line">
          <strong>{comment.author.nickname}</strong>
          {comment.author.admin && <span className="author-badge">管理员</span>}
          <span className="caption">{formatDateTime(comment.createdAt)}</span>
        </div>
        {comment.replyToName && (
          <span className="comment-reply-to">回复 @{comment.replyToName}</span>
        )}
        <p>{comment.content}</p>
        <div className="comment-actions">
          <button
            type="button"
            className={comment.liked ? 'active' : undefined}
            onClick={() => onLike(comment)}
          >
            <Heart size={14} weight={comment.liked ? 'fill' : 'regular'} />
            {comment.likeCount}
          </button>
          <button type="button" onClick={() => onReply({ id: comment.id, name: comment.author.nickname })}>
            回复
          </button>
          {comment.canDelete && (
            <button type="button" className="comment-delete" onClick={() => onDelete(comment)}>
              <Trash size={14} /> 删除
            </button>
          )}
        </div>
        {comment.replies.length > 0 && (
          <div className="comment-replies">
            {comment.replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                onReply={onReply}
                onLike={onLike}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function updateComment(
  comments: CommunityComment[],
  id: string,
  patch: Partial<CommunityComment>,
): CommunityComment[] {
  return comments.map((comment) => {
    if (comment.id === id) return { ...comment, ...patch };
    return {
      ...comment,
      replies: updateComment(comment.replies, id, patch),
    };
  });
}
