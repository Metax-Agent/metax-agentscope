import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AuthProvider } from './context/AuthContext';
import { ScopeDataProvider } from './context/ScopeDataContext';
import AdminPage from './pages/AdminPage';
import CommunityPage from './pages/CommunityPage';
import ExplorePage from './pages/ExplorePage';
import GuidePage from './pages/GuidePage';
import MemberLoginPage from './pages/MemberLoginPage';
import NewSharePage from './pages/NewSharePage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import ShareDetailPage from './pages/ShareDetailPage';
import WorkspacePage from './pages/WorkspacePage';

function ScopePlaceholder({ title }: { title: string }) {
  return (
    <section className="section-header page-status">
      <span className="eyebrow">MIGRATING</span>
      <h1>{title}</h1>
      <p>该页面正在按 AgentScope 现有功能迁移到新前端。</p>
      <Link className="button primary" to="/explore">
        返回探索中心
      </Link>
    </section>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ScopeDataProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/explore" replace />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/published/:projectId" element={<ProjectDetailPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/published-share/:shareId" element={<ShareDetailPage />} />
            <Route path="/new-share" element={<NewSharePage />} />
            <Route path="/workspace" element={<WorkspacePage />} />
            <Route path="/member-login" element={<MemberLoginPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<ScopePlaceholder title="页面不存在" />} />
          </Route>
        </Routes>
      </ScopeDataProvider>
    </AuthProvider>
  );
}
