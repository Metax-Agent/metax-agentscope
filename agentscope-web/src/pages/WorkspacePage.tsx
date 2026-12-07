import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TEXT } from '../constants/text';
import { useAuth } from '../context/AuthContext';
import { useScopeData } from '../context/ScopeDataContext';
import { useFavorites } from '../hooks/useFavorites';
import {
  fetchMyComments,
  fetchMyFavorites,
  fetchMyPosts,
  type CommunityComment,
  type CommunityPost,
} from '../services/communityApi';
import { fetchWallet, walletAction } from '../services/walletApi';
import type { ScopeWallet } from '../types/scope';
import { experienceLabel, formatDate } from '../utils/format';

type WalletAction = 'claim' | 'redeem' | 'simulate' | 'revoke' | 'issue';
type CommunityTab = 'posts' | 'favorites' | 'comments';

export default function WorkspacePage() {
  const { user, token, ready, logout } = useAuth();
  const { content } = useScopeData();
  const { favorites } = useFavorites();
  const [wallet, setWallet] = useState<ScopeWallet | null>(null);
  const [issuedKey, setIssuedKey] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [communityTab, setCommunityTab] = useState<CommunityTab>('posts');
  const [myPosts, setMyPosts] = useState<CommunityPost[]>([]);
  const [myFavorites, setMyFavorites] = useState<CommunityPost[]>([]);
  const [myComments, setMyComments] = useState<CommunityComment[]>([]);

  useEffect(() => {
    document.title = `我的工作台 · ${TEXT.app.title}`;
  }, []);

  useEffect(() => {
    if (!token) {
      setWallet(null);
      return;
    }
    let cancelled = false;
    fetchWallet(token)
      .then((value) => {
        if (!cancelled) setWallet(value);
      })
      .catch((walletError: Error) => {
        if (!cancelled) setError(walletError.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    Promise.all([
      fetchMyPosts(token, 1, 20),
      fetchMyFavorites(token),
      fetchMyComments(token, 1, 30),
    ])
      .then(([posts, favoritesResult, comments]) => {
        if (cancelled) return;
        setMyPosts(posts.records);
        setMyFavorites(favoritesResult);
        setMyComments(comments.records);
      })
      .catch(() => {
        // 社区内容加载失败不影响账号和额度区域。
      });
    return () => { cancelled = true; };
  }, [token]);

  const favoriteProjects = useMemo(
    () => content?.projects.filter((project) => favorites.has(project.id)) ?? [],
    [content?.projects, favorites],
  );

  const runAction = async (action: WalletAction) => {
    if (!token || busy) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const body: Record<string, string> = {};
      if (action === 'redeem' || action === 'simulate') {
        body.requestId = crypto.randomUUID();
      }
      if (action === 'simulate') {
        body.key = keyInput.trim();
      }
      const result = await walletAction(token, action, body);
      setWallet(result);
      if (result.issuedKey) {
        setIssuedKey(result.issuedKey);
      }
      setMessage(
        {
          claim: '初始额度领取成功。',
          redeem: '积分已兑换为模拟额度。',
          simulate: '模拟调用完成，已扣除额度。',
          revoke: '演示 Key 已撤销。',
          issue: '已签发新的演示 Key。',
        }[action],
      );
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : '操作失败。');
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return (
      <section className="page-status" role="status">
        <h1>{TEXT.common.loading}</h1>
      </section>
    );
  }

  if (!user || !token) {
    return (
      <section className="section-header auth-page">
        <span className="eyebrow">MEMBER WORKSPACE</span>
        <h1>我的工作台</h1>
        <p>登录后可以领取模拟额度、管理演示 Key，并查看自己收藏的项目。</p>
        <div className="button-row">
          <Link className="button primary" to="/member-login?next=/workspace">
            成员登录
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <header className="section-header">
        <span className="eyebrow">MEMBER WORKSPACE</span>
        <h1>我的工作台</h1>
        <p>
          欢迎回来，{user.nickname}。这里展示账号、积分额度、社区内容和收藏。
        </p>
      </header>

      <div className="workspace-grid">
        <section className="managed-card">
          <h2>账号</h2>
          <dl className="workspace-meta">
            <div>
              <dt>用户名</dt>
              <dd>{user.username}</dd>
            </div>
            <div>
              <dt>昵称</dt>
              <dd>{user.nickname}</dd>
            </div>
            <div>
              <dt>邮箱</dt>
              <dd>{user.email || '未填写'}</dd>
            </div>
            <div>
              <dt>角色</dt>
              <dd>{user.roles.join(' / ')}</dd>
            </div>
          </dl>
          <button className="button secondary" type="button" onClick={logout}>
            退出登录
          </button>
        </section>

        <section className="managed-card">
          <div className="wallet-title-row">
            <h2>积分与模拟额度</h2>
            {wallet && (
              <span className="caption">
                {wallet.claimed ? '初始额度已领取' : '尚未领取初始额度'}
              </span>
            )}
          </div>
          <div className="wallet-stats">
            <div>
              <span>积分</span>
              <strong>{wallet?.points ?? 0}</strong>
            </div>
            <div>
              <span>模拟额度</span>
              <strong>{wallet?.quota ?? 0}</strong>
            </div>
            <div>
              <span>演示 Key</span>
              <strong>{wallet?.key?.active ? `••••${wallet.key.suffix}` : '未激活'}</strong>
            </div>
          </div>

          <div className="button-row">
            <button
              className="button primary"
              type="button"
              disabled={busy || wallet?.claimed}
              onClick={() => runAction('claim')}
            >
              领取初始额度
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={busy || (wallet?.points ?? 0) < 100}
              onClick={() => runAction('redeem')}
            >
              100 积分兑换 5000 额度
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={busy || !wallet?.key?.active}
              onClick={() => runAction('revoke')}
            >
              撤销 Key
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={busy}
              onClick={() => runAction('issue')}
            >
              重新签发 Key
            </button>
          </div>

          <div className="wallet-simulate">
            <label className="field">
              <span>使用演示 Key 模拟一次调用（消耗 500 额度）</span>
              <input
                value={keyInput}
                onChange={(event) => setKeyInput(event.target.value)}
                placeholder="DEMO_ONLY_..."
              />
            </label>
            <button
              className="button secondary"
              type="button"
              disabled={busy || !keyInput.trim()}
              onClick={() => runAction('simulate')}
            >
              模拟调用
            </button>
          </div>

          {issuedKey && (
            <p className="wallet-key" role="status">
              新 Key（只显示一次）：<code>{issuedKey}</code>
            </p>
          )}
          {message && <p className="form-success">{message}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}

          {wallet && wallet.entries.length > 0 && (
            <details className="wallet-entries">
              <summary>额度流水（最近 {wallet.entries.length} 条）</summary>
              <ul>
                {wallet.entries.map((entry) => (
                  <li key={entry.id}>
                    <span>{entry.kind}</span>
                    <span>{entry.points ? `${entry.points} 积分` : ''}</span>
                    <span>{entry.quota ? `${entry.quota} 额度` : ''}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        <section className="managed-card workspace-favorites">
          <h2>我的收藏</h2>
          {favoriteProjects.length === 0 ? (
            <p className="caption">还没有收藏项目，去探索中心看看吧。</p>
          ) : (
            <ul>
              {favoriteProjects.map((project) => (
                <li key={project.id}>
                  <Link to={`/published/${project.id}`}>{project.title}</Link>
                  <span>{project.category}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="managed-card workspace-community">
          <div className="workspace-community-head">
            <h2>社区内容</h2>
            <div className="community-sort">
              <button
                type="button"
                className={communityTab === 'posts' ? 'selected' : undefined}
                onClick={() => setCommunityTab('posts')}
              >
                我的分享 {myPosts.length}
              </button>
              <button
                type="button"
                className={communityTab === 'favorites' ? 'selected' : undefined}
                onClick={() => setCommunityTab('favorites')}
              >
                我的收藏 {myFavorites.length}
              </button>
              <button
                type="button"
                className={communityTab === 'comments' ? 'selected' : undefined}
                onClick={() => setCommunityTab('comments')}
              >
                我的评论 {myComments.length}
              </button>
            </div>
          </div>

          {communityTab === 'posts' && (
            myPosts.length === 0 ? (
              <p className="caption">还没有发布过分享。<Link to="/new-share">写一篇</Link></p>
            ) : (
              <ul className="workspace-community-list">
                {myPosts.map((post) => (
                  <li key={post.id}>
                    <Link to={`/published-share/${post.id}`}>{post.title}</Link>
                    <span>
                      {experienceLabel(post.experienceType)} · {formatDate(post.publishedAt)}
                      {post.status !== 'PUBLISHED' ? ` · ${post.status}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )
          )}
          {communityTab === 'favorites' && (
            myFavorites.length === 0 ? (
              <p className="caption">还没有收藏分享，去分享频道看看。</p>
            ) : (
              <ul className="workspace-community-list">
                {myFavorites.map((post) => (
                  <li key={post.id}>
                    <Link to={`/published-share/${post.id}`}>{post.title}</Link>
                    <span>{post.author.nickname} · {formatDate(post.publishedAt)}</span>
                  </li>
                ))}
              </ul>
            )
          )}
          {communityTab === 'comments' && (
            myComments.length === 0 ? (
              <p className="caption">还没有参与过讨论。</p>
            ) : (
              <ul className="workspace-community-list">
                {myComments.map((comment) => (
                  <li key={comment.id}>
                    <span>{comment.content}</span>
                    <span>
                      {comment.targetType === 'POST' ? '分享' : 'Agent'} 讨论 · {formatDate(comment.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )
          )}
        </section>
      </div>
    </>
  );
}
