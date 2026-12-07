import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PostCard } from '../components/PostCard';
import { TEXT } from '../constants/text';
import { useAuth } from '../context/AuthContext';
import { useScopeData } from '../context/ScopeDataContext';
import {
  listPosts,
  type CommunityPost,
} from '../services/communityApi';

const TYPE_OPTIONS = [
  ['all', '全部类型'],
  ['experience', '经验分享'],
  ['failure', '失败复盘'],
  ['question', '问题记录'],
] as const;

export default function CommunityPage() {
  const { content } = useScopeData();
  const { token } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<'latest' | 'hot'>('latest');
  const [type, setType] = useState('all');
  const [projectId, setProjectId] = useState('all');
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (nextPage: number, append: boolean) => {
    setLoading(true);
    setError('');
    try {
      const result = await listPosts(
        {
          page: nextPage,
          size: 8,
          sort,
          type: type === 'all' ? undefined : type,
          projectId: projectId === 'all' ? undefined : projectId,
          q: query || undefined,
        },
        token,
      );
      setPosts((current) =>
        append ? [...current, ...result.records] : result.records,
      );
      setTotal(result.total);
      setPage(nextPage);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '分享加载失败。');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, type, projectId, query, token]);

  useEffect(() => {
    document.title = `分享频道 · ${TEXT.app.title}`;
  }, []);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setQuery(queryInput.trim());
  };

  const updatePost = (next: CommunityPost) => {
    setPosts((current) => current.map((post) => (post.id === next.id ? next : post)));
  };

  return (
    <>
      <header className="section-header community-header">
        <span className="eyebrow">LEARN IN PUBLIC / 分享频道</span>
        <div className="community-title-row">
          <div>
            <h1>分享频道</h1>
            <p>经验、失败和困惑都值得记录。写下你的实践，也读读别人的路。</p>
          </div>
          <Link className="button primary" to="/new-share">
            写一篇分享
          </Link>
        </div>
      </header>

      <div className="community-toolbar">
        <form className="community-search" onSubmit={submitSearch}>
          <input
            type="search"
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder="搜索标题、正文、项目或作者"
            aria-label="搜索分享"
          />
          <button className="button secondary" type="submit">
            搜索
          </button>
        </form>
        <div className="community-sort">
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

      <div className="practice-filters community-filters">
        <label className="field">
          <span>分享类型</span>
          <select value={type} onChange={(event) => setType(event.target.value)}>
            {TYPE_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>关联项目</span>
          <select
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="all">全部项目</option>
            {content?.projects.map((project) => (
              <option key={project.id} value={project.id}>{project.title}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="caption community-count">
        找到 {total} 篇分享。
      </p>

      {error && <p className="form-error" role="alert">{error}</p>}

      {loading && posts.length === 0 ? (
        <section className="page-status"><h2>正在加载分享…</h2></section>
      ) : posts.length === 0 ? (
        <section className="page-status">
          <span className="eyebrow">NO POSTS</span>
          <h2>没有找到匹配的分享</h2>
          <p>换个关键词，或者成为第一个写下实践的人。</p>
          <Link className="button primary" to="/new-share">写一篇分享</Link>
        </section>
      ) : (
        <div className="community-feed">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onUpdate={updatePost} />
          ))}
        </div>
      )}

      {posts.length > 0 && posts.length < total && (
        <button
          className="button secondary community-load-more"
          type="button"
          disabled={loading}
          onClick={() => load(page + 1, true)}
        >
          {loading ? '加载中…' : '加载更多'}
        </button>
      )}
    </>
  );
}
