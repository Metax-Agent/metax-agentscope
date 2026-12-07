import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { TEXT } from '../constants/text';
import { useAuth } from '../context/AuthContext';

export default function MemberLoginPage() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = `成员登录 · ${TEXT.app.title}`;
  }, []);

  const next = searchParams.get('next') || '/workspace';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username, password);
      navigate(next, { replace: true });
    } catch (loginError) {
      setError(
        loginError instanceof Error ? loginError.message : '登录失败，请重试。',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (user) {
    return (
      <section className="section-header auth-page">
        <span className="eyebrow">MEMBER SESSION</span>
        <h1>已登录</h1>
        <p>
          当前账号：{user.nickname}（{user.username}）
        </p>
        <div className="button-row">
          <Link className="button primary" to="/workspace">
            进入我的工作台
          </Link>
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              logout();
              setPassword('');
            }}
          >
            退出登录
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="section-header auth-page">
      <span className="eyebrow">MEMBER ACCESS</span>
      <h1>成员登录</h1>
      <p>登录后可以领取模拟额度、收藏项目并记录自己的本地实践。</p>
      <form className="managed-card auth-card" onSubmit={submit}>
        <label className="field">
          <span>成员账号</span>
          <input
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <label className="field">
          <span>密码</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button primary" type="submit" disabled={submitting}>
          {submitting ? '登录中…' : '登录'}
        </button>
        <p className="caption auth-hint">
          还没有成员账号？请联系管理员开通。管理员入口：<Link to="/admin">管理后台</Link>
        </p>
      </form>
    </section>
  );
}
