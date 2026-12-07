import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { TEXT } from '../constants/text';
import { useAuth } from '../context/AuthContext';
import { useScopeData } from '../context/ScopeDataContext';
import {
  fetchAuditLogs,
  setFeaturedEnabled,
  updateScopeProject,
  updateScopeMaterial,
  importScopeProject,
  deleteScopeProject,
} from '../services/scopeApi';
import {
  adminDeletePost,
  deleteComment,
  fetchAdminComments,
  fetchAdminPosts,
  setAdminPostPinned,
  setAdminPostStatus,
  type CommunityComment,
  type CommunityPost,
} from '../services/communityApi';
import { adjustAdminPoints, fetchAdminWallets } from '../services/walletApi';

const ADMIN_TABS = [
  '项目与验证材料',
  '仓库导入',
  '精选管理',
  '分享管理',
  '评论管理',
  '积分管理',
  '操作记录',
];

export default function AdminPage() {
  const { user, token, ready, isAdmin, login, logout } = useAuth();
  const { content, reload } = useScopeData();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState(ADMIN_TABS[0]);
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState({ title: '', category: '', description: '', version: '', sourceUrl: '', body: '' });
  const [saveMessage, setSaveMessage] = useState('');
  const [wallets, setWallets] = useState<Array<{ userId: string; points: number; quota: number; claimed: boolean; keyActive: boolean }>>([]);
  const [audits, setAudits] = useState<Array<{ id: number; actorName: string; action: string; target: string; detail?: string; createdAt: string }>>([]);
  const [pointUserId, setPointUserId] = useState('');
  const [pointAmount, setPointAmount] = useState('');
  const [pointReason, setPointReason] = useState('');
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [materialDraft, setMaterialDraft] = useState({ title: '', version: '', environment: '', body: '' });
  const [importDraft, setImportDraft] = useState({ title: '', category: '', description: '', sourceUrl: '', version: '', body: '' });
  const [adminPosts, setAdminPosts] = useState<CommunityPost[]>([]);
  const [adminComments, setAdminComments] = useState<CommunityComment[]>([]);

  const selectedProject = content?.projects.find((project) => project.id === selectedId);
  const selectedMaterial = selectedProject?.materials.find((item) => item.id === selectedMaterialId);

  useEffect(() => {
    if (selectedProject) {
      setDraft({
        title: selectedProject.title,
        category: selectedProject.category,
        description: selectedProject.description,
        version: selectedProject.version,
        sourceUrl: selectedProject.sourceUrl,
        body: selectedProject.body,
      });
      setSaveMessage('');
    }
  }, [selectedProject]);

  const loadAdminPosts = () => {
    if (!token) return;
    fetchAdminPosts(token, { page: 1, size: 50 })
      .then((page) => setAdminPosts(page.records))
      .catch(() => setAdminPosts([]));
  };

  const loadAdminComments = () => {
    if (!token) return;
    fetchAdminComments(token, 1, 50)
      .then((page) => setAdminComments(page.records))
      .catch(() => setAdminComments([]));
  };

  useEffect(() => {
    if (tab === '分享管理' && token && isAdmin) loadAdminPosts();
    if (tab === '评论管理' && token && isAdmin) loadAdminComments();
    if (tab === '积分管理' && token && isAdmin) {
      fetchAdminWallets(token).then(setWallets).catch(() => setWallets([]));
    }
    if (tab === '操作记录' && token && isAdmin) {
      fetchAuditLogs(token).then(setAudits).catch(() => setAudits([]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, token, isAdmin]);

  const changePostStatus = async (id: string, status: 'PUBLISHED' | 'HIDDEN' | 'DELETED') => {
    if (!token) return;
    setBusy(true);
    try {
      await setAdminPostStatus(token, id, status);
      loadAdminPosts();
      setSaveMessage(status === 'PUBLISHED' ? '分享已恢复。' : '分享已隐藏。');
    } catch (actionError) {
      setSaveMessage(actionError instanceof Error ? actionError.message : '操作失败。');
    } finally { setBusy(false); }
  };

  const pinPost = async (post: CommunityPost) => {
    if (!token) return;
    setBusy(true);
    try {
      await setAdminPostPinned(token, post.id, !post.pinned);
      loadAdminPosts();
    } catch (actionError) {
      setSaveMessage(actionError instanceof Error ? actionError.message : '操作失败。');
    } finally { setBusy(false); }
  };

  const removeCommunityPost = async (id: string) => {
    if (!token || !window.confirm('确认删除这篇分享？')) return;
    setBusy(true);
    try {
      await adminDeletePost(token, id);
      loadAdminPosts();
      setSaveMessage('分享已删除。');
    } catch (deleteError) {
      setSaveMessage(deleteError instanceof Error ? deleteError.message : '删除失败。');
    } finally { setBusy(false); }
  };

  const removeCommunityComment = async (id: string) => {
    if (!token || !window.confirm('确认删除这条评论？')) return;
    setBusy(true);
    try {
      await deleteComment(token, id);
      loadAdminComments();
      setSaveMessage('评论已删除。');
    } catch (deleteError) {
      setSaveMessage(deleteError instanceof Error ? deleteError.message : '删除失败。');
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (selectedMaterial) {
      setMaterialDraft({
        title: selectedMaterial.title,
        version: selectedMaterial.version,
        environment: selectedMaterial.environment,
        body: selectedMaterial.body,
      });
    }
  }, [selectedMaterial]);

  const removeProject = async () => {
    if (!token || !selectedProject || !window.confirm('确认删除该项目及其分享、留言？')) return;
    setBusy(true); setSaveMessage('');
    try {
      await deleteScopeProject(token, selectedProject.id);
      reload(); setSelectedId(''); setSaveMessage('项目已删除。');
    } catch (deleteError) {
      setSaveMessage(deleteError instanceof Error ? deleteError.message : '删除失败。');
    } finally { setBusy(false); }
  };

  const submitImport = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setBusy(true); setSaveMessage('');
    try {
      await importScopeProject(token, importDraft);
      reload();
      setImportDraft({ title: '', category: '', description: '', sourceUrl: '', version: '', body: '' });
      setSaveMessage('项目已导入。');
    } catch (importError) {
      setSaveMessage(importError instanceof Error ? importError.message : '导入失败。');
    } finally { setBusy(false); }
  };

  const saveMaterial = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !selectedProject || !selectedMaterialId) return;
    setBusy(true); setSaveMessage('');
    try {
      await updateScopeMaterial(token, selectedProject.id, selectedMaterialId, materialDraft);
      reload();
      setSaveMessage('验证材料已保存。');
    } catch (materialError) {
      setSaveMessage(materialError instanceof Error ? materialError.message : '保存失败。');
    } finally { setBusy(false); }
  };

  const submitPoints = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setBusy(true); setSaveMessage('');
    try {
      await adjustAdminPoints(token, pointUserId, Number(pointAmount), pointReason);
      const rows = await fetchAdminWallets(token);
      setWallets(rows);
      setPointAmount(''); setPointReason('');
      setSaveMessage('积分已调整。');
    } catch (pointsError) {
      setSaveMessage(pointsError instanceof Error ? pointsError.message : '调整失败。');
    } finally { setBusy(false); }
  };

  const toggleFeatured = async (featuredId: string, enabled: boolean) => {
    if (!token) return;
    setBusy(true); setSaveMessage('');
    try {
      await setFeaturedEnabled(token, featuredId, enabled);
      reload();
      setSaveMessage('精选状态已更新。');
    } catch (toggleError) {
      setSaveMessage(toggleError instanceof Error ? toggleError.message : '更新失败。');
    } finally { setBusy(false); }
  };

  const saveProject = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !selectedId) return;
    setBusy(true);
    setSaveMessage('');
    try {
      await updateScopeProject(token, selectedId, draft);
      reload();
      setSaveMessage('项目已保存。');
    } catch (saveError) {
      setSaveMessage(saveError instanceof Error ? saveError.message : '保存失败。');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    document.title = `管理后台 · ${TEXT.app.title}`;
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const loggedUser = await login(username, password);
      if (!loggedUser.roles.includes('ADMIN')) {
        logout();
        setError('该账号不是管理员，无法进入内容管理后台。');
      }
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : '登录失败。');
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return (
      <section className="page-status">
        <h1>{TEXT.common.loading}</h1>
      </section>
    );
  }

  if (!user || !isAdmin) {
    return (
      <section className="section-header auth-page">
        <span className="eyebrow">INTERNAL POC / V0.2</span>
        <h1>内容管理后台</h1>
        <p>真实内容保存在服务端。模型、额度与奖励保持模拟。</p>
        <form className="managed-card auth-card" onSubmit={submit}>
          <label className="field">
            <span>管理员账号</span>
            <input
              value={username}
              autoComplete="username"
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
          <label className="field">
            <span>管理员密码</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button primary" type="submit" disabled={busy}>
            {busy ? '登录中…' : '登录'}
          </button>
          <p className="caption auth-hint">
            返回 <Link to="/explore">网站前台</Link>
          </p>
        </form>
      </section>
    );
  }

  return (
    <section className="admin-page">
      <header className="section-header admin-header">
        <span className="eyebrow">INTERNAL POC / V0.2</span>
        <div className="admin-heading-row">
          <div>
            <h1>内容管理后台</h1>
            <p>真实内容保存在服务端。模型、额度与奖励保持模拟。</p>
          </div>
          <div className="button-row">
            <Link className="button secondary" to="/explore">查看网站</Link>
            <button className="button secondary" type="button" onClick={logout}>
              退出登录
            </button>
          </div>
        </div>
      </header>

      <div className="admin-layout">
        <nav className="admin-tabs" aria-label="管理后台导航">
          {ADMIN_TABS.map((item) => (
            <button
              key={item}
              type="button"
              className={tab === item ? 'selected' : undefined}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="managed-card admin-content">
          <span className="eyebrow">CONTENT MANAGEMENT</span>
          <h2>{tab}</h2>
          {tab === '仓库导入' ? (
            <form className="admin-editor" onSubmit={submitImport}>
              <p className="caption">当前为手动导入：填写项目信息后立即加入探索中心。仓库目录自动扫描将在后续接入。</p>
              <label className="field"><span>项目标题</span><input required value={importDraft.title} onChange={(e) => setImportDraft({ ...importDraft, title: e.target.value })} /></label>
              <div className="admin-editor-row">
                <label className="field"><span>分类</span>
                  <select required value={importDraft.category} onChange={(e) => setImportDraft({ ...importDraft, category: e.target.value })}>
                    <option value="">请选择分类</option>
                    {content?.categories.map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </label>
                <label className="field"><span>版本</span><input value={importDraft.version} onChange={(e) => setImportDraft({ ...importDraft, version: e.target.value })} /></label>
              </div>
              <label className="field"><span>简介</span><textarea rows={2} value={importDraft.description} onChange={(e) => setImportDraft({ ...importDraft, description: e.target.value })} /></label>
              <label className="field"><span>源码链接</span><input value={importDraft.sourceUrl} onChange={(e) => setImportDraft({ ...importDraft, sourceUrl: e.target.value })} /></label>
              <label className="field"><span>正文 Markdown</span><textarea rows={14} value={importDraft.body} onChange={(e) => setImportDraft({ ...importDraft, body: e.target.value })} /></label>
              {saveMessage && <p className="form-success">{saveMessage}</p>}
              <button className="button primary" type="submit" disabled={busy}>{busy ? '导入中…' : '导入项目'}</button>
            </form>
          ) : tab === '积分管理' ? (
            <>
              <form className="admin-editor points-adjust" onSubmit={submitPoints}>
                <div className="admin-editor-row">
                  <label className="field"><span>用户 ID</span><input value={pointUserId} onChange={(e) => setPointUserId(e.target.value)} required /></label>
                  <label className="field"><span>调整积分（可负数）</span><input type="number" value={pointAmount} onChange={(e) => setPointAmount(e.target.value)} required /></label>
                </div>
                <label className="field"><span>调整理由</span><input value={pointReason} onChange={(e) => setPointReason(e.target.value)} required /></label>
                <button className="button primary" type="submit" disabled={busy}>提交积分调整</button>
                {saveMessage && <p className="form-success">{saveMessage}</p>}
              </form>
              <table className="admin-table">
                <thead><tr><th>用户 ID</th><th>积分</th><th>额度</th><th>已领取</th><th>Key</th></tr></thead>
                <tbody>{wallets.map((wallet) => (<tr key={wallet.userId}><td>{wallet.userId}</td><td>{wallet.points}</td><td>{wallet.quota}</td><td>{wallet.claimed ? '是' : '否'}</td><td>{wallet.keyActive ? '有效' : '未激活'}</td></tr>))}</tbody>
              </table>
            </>
          ) : tab === '操作记录' ? (
            audits.length === 0 ? <p className="caption">暂无操作记录。</p> : (
              <table className="admin-table">
                <thead><tr><th>时间</th><th>操作人</th><th>操作</th><th>目标</th></tr></thead>
                <tbody>
                  {audits.map((item) => (
                    <tr key={item.id}><td>{item.createdAt}</td><td>{item.actorName}</td><td>{item.action}</td><td>{item.target}</td></tr>
                  ))}
                </tbody>
              </table>
            )
          ) : tab === '积分管理' ? (
            <table className="admin-table">
              <thead><tr><th>用户 ID</th><th>积分</th><th>额度</th><th>已领取</th><th>Key</th></tr></thead>
              <tbody>
                {wallets.map((wallet) => (
                  <tr key={wallet.userId}>
                    <td>{wallet.userId}</td><td>{wallet.points}</td><td>{wallet.quota}</td>
                    <td>{wallet.claimed ? '是' : '否'}</td><td>{wallet.keyActive ? '有效' : '未激活'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === '精选管理' ? (
            <div className="admin-share-list">
              {content?.featured.map((item) => (
                <article className="managed-card" key={item.id}>
                  <h3>{item.title}</h3>
                  <p className="caption">{item.projectTitle} · {item.enabled ? '已启用' : '已停用'}</p>
                  <p>{item.summary}</p>
                  <button
                    className="button secondary"
                    type="button"
                    disabled={busy}
                    onClick={() => toggleFeatured(item.id, !item.enabled)}
                  >
                    {item.enabled ? '停用精选' : '启用精选'}
                  </button>
                </article>
              ))}
              {saveMessage && <p className="form-success">{saveMessage}</p>}
            </div>
          ) : tab === '评论管理' ? (
            <div className="admin-share-list">
              {adminComments.map((comment) => (
                <article className="managed-card" key={comment.id}>
                  <h3>{comment.content}</h3>
                  <p className="caption">
                    {comment.author.nickname} · {comment.targetType} · {comment.status}
                  </p>
                  <button className="button secondary" type="button" disabled={busy} onClick={() => removeCommunityComment(comment.id)}>删除评论</button>
                </article>
              ))}
              {adminComments.length === 0 && <p className="caption">暂无评论。</p>}
              {saveMessage && <p className="form-success">{saveMessage}</p>}
            </div>
          ) : tab === '分享管理' ? (
            <div className="admin-share-list">
              {adminPosts.map((post) => (
                <article className="managed-card" key={post.id}>
                  <div className="admin-post-head">
                    <h3>{post.title}</h3>
                    <span className={`post-status ${post.status.toLowerCase()}`}>{post.status}</span>
                  </div>
                  <p className="caption">
                    {post.author.nickname} · {post.projectTitle || '未关联项目'} · 点赞 {post.likeCount} · 评论 {post.commentCount}
                  </p>
                  <p>{post.excerpt}</p>
                  <div className="button-row">
                    <button className="button secondary" type="button" disabled={busy} onClick={() => pinPost(post)}>
                      {post.pinned ? '取消置顶' : '置顶'}
                    </button>
                    <button className="button secondary" type="button" disabled={busy} onClick={() => changePostStatus(post.id, post.status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED')}>
                      {post.status === 'PUBLISHED' ? '隐藏' : '恢复'}
                    </button>
                    <button className="button secondary" type="button" disabled={busy} onClick={() => removeCommunityPost(post.id)}>删除</button>
                  </div>
                </article>
              ))}
              {adminPosts.length === 0 && <p className="caption">暂无分享。</p>}
              {saveMessage && <p className="form-success">{saveMessage}</p>}
            </div>
          ) : tab === '项目与验证材料' ? (
            <>
              <label className="field admin-project-select">
                <span>选择项目</span>
                <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
                  <option value="">请选择项目</option>
                  {content?.projects.map((project) => (
                    <option key={project.id} value={project.id}>{project.title}</option>
                  ))}
                </select>
              </label>
              {selectedProject && (
                <form className="admin-editor" onSubmit={saveProject}>
                  <label className="field"><span>标题</span><input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
                  <div className="admin-editor-row">
                    <label className="field"><span>分类</span><input value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} /></label>
                    <label className="field"><span>版本</span><input value={draft.version} onChange={(e) => setDraft({ ...draft, version: e.target.value })} /></label>
                  </div>
                  <label className="field"><span>简介</span><textarea rows={2} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></label>
                  <label className="field"><span>源码链接</span><input value={draft.sourceUrl} onChange={(e) => setDraft({ ...draft, sourceUrl: e.target.value })} /></label>
                  <label className="field"><span>正文 Markdown</span><textarea rows={16} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
                  {saveMessage && <p className={saveMessage.includes('失败') ? 'form-error' : 'form-success'}>{saveMessage}</p>}
                  <div className="button-row">
                    <button className="button primary" type="submit" disabled={busy}>{busy ? '保存中…' : '保存项目'}</button>
                    <button className="button secondary" type="button" disabled={busy} onClick={removeProject}>删除项目</button>
                  </div>
                </form>
              )}
              {selectedProject && (
                <section className="material-editor">
                  <h3>验证材料</h3>
                  <label className="field">
                    <span>选择材料</span>
                    <select value={selectedMaterialId} onChange={(e) => setSelectedMaterialId(e.target.value)}>
                      <option value="">请选择材料</option>
                      {selectedProject.materials.map((material) => (
                        <option key={material.id} value={material.id}>{material.title}</option>
                      ))}
                    </select>
                  </label>
                  {selectedMaterial && (
                    <form className="admin-editor" onSubmit={saveMaterial}>
                      <label className="field"><span>标题</span><input value={materialDraft.title} onChange={(e) => setMaterialDraft({ ...materialDraft, title: e.target.value })} /></label>
                      <div className="admin-editor-row">
                        <label className="field"><span>版本</span><input value={materialDraft.version} onChange={(e) => setMaterialDraft({ ...materialDraft, version: e.target.value })} /></label>
                        <label className="field"><span>环境</span><input value={materialDraft.environment} onChange={(e) => setMaterialDraft({ ...materialDraft, environment: e.target.value })} /></label>
                      </div>
                      <label className="field"><span>正文 Markdown</span><textarea rows={12} value={materialDraft.body} onChange={(e) => setMaterialDraft({ ...materialDraft, body: e.target.value })} /></label>
                      <button className="button primary" type="submit" disabled={busy}>保存验证材料</button>
                    </form>
                  )}
                  {saveMessage && <p className="form-success">{saveMessage}</p>}
                </section>
              )}
            </>
          ) : (
            <p>该管理模块正在迁移，当前已支持“项目与验证材料”的编辑与保存。</p>
          )}
          <dl className="workspace-meta admin-stats">
            <div><dt>项目</dt><dd>{content?.projects.length ?? 0}</dd></div>
            <div><dt>精选</dt><dd>{content?.featured.length ?? 0}</dd></div>
            <div><dt>分享</dt><dd>{adminPosts.length}</dd></div>
            <div><dt>评论</dt><dd>{adminComments.length}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}
