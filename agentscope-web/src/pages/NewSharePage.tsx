import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { TEXT } from '../constants/text';
import { useAuth } from '../context/AuthContext';
import { useScopeData } from '../context/ScopeDataContext';
import { createPost } from '../services/communityApi';

export default function NewSharePage() {
  const { content } = useScopeData();
  const { user, token } = useAuth();
  const [searchParams] = useSearchParams();
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState(searchParams.get('project') ?? '');
  const [experienceType, setExperienceType] = useState('experience');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => { document.title = `新增分享 · ${TEXT.app.title}`; }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setBusy(true); setError('');
    try {
      const post = await createPost(token, {
        title,
        projectId: projectId || undefined,
        content: body,
        experienceType,
      });
      navigate(`/published-share/${post.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '提交失败。');
    } finally { setBusy(false); }
  };

  if (!user || !token) {
    return (
      <section className="page-status">
        <h1>登录后才能发布分享</h1>
        <Link className="button primary" to="/member-login?next=/new-share">成员登录</Link>
      </section>
    );
  }

  return (
    <section className="section-header">
      <span className="eyebrow">LEARN IN PUBLIC</span>
      <h1>新增分享</h1>
      <p>记录一次经验、失败或困惑。发布后会进入分享频道，并关联到所选项目。</p>
      <form className="managed-card share-form" onSubmit={submit}>
        <label className="field"><span>分享标题</span><input value={title} required maxLength={200} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="field"><span>关联项目</span>
          <select value={projectId} required onChange={(e) => setProjectId(e.target.value)}>
            <option value="">请选择项目</option>
            {content?.projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
          </select>
        </label>
        <label className="field"><span>分享类型</span>
          <select value={experienceType} onChange={(e) => setExperienceType(e.target.value)}>
            <option value="experience">经验分享</option><option value="failure">失败复盘</option><option value="question">问题记录</option>
          </select>
        </label>
        <label className="field"><span>正文</span><textarea rows={8} required value={body} onChange={(e) => setBody(e.target.value)} placeholder="写清楚背景、尝试过程、结果和仍待解决的问题" /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary" type="submit" disabled={busy}>{busy ? '提交中…' : '发布分享'}</button>
      </form>
    </section>
  );
}
