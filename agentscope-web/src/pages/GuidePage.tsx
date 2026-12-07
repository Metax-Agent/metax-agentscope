import { ArrowRight, Sparkle } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TEXT } from '../constants/text';
import { useScopeData } from '../context/ScopeDataContext';
import type { ScopeMaterial, ScopeProject } from '../types/scope';

type MaterialKind = 'all' | 'tutorial' | 'evaluation';

interface GuideItem {
  project: ScopeProject;
  material: ScopeMaterial;
}

export default function GuidePage() {
  const { content, loading, error, reload } = useScopeData();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<MaterialKind>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  useEffect(() => {
    document.title = `实践指南 · ${TEXT.app.title}`;
  }, []);

  const items = useMemo<GuideItem[]>(() => {
    if (!content) return [];
    return content.projects.flatMap((project) =>
      project.materials.map((material) => ({ project, material })),
    );
  }, [content]);

  const visibleItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter(({ project, material }) => {
      if (kind !== 'all' && material.kind !== kind) return false;
      if (verifiedOnly && !material.verified) return false;
      if (!normalized) return true;
      return `${project.title} ${material.title} ${project.category} ${material.environment}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [items, kind, query, verifiedOnly]);

  if (loading) {
    return <PageLoading />;
  }

  if (error || !content) {
    return <PageError onRetry={reload} />;
  }

  const featured = content.featured[0];
  const featuredProject = featured
    ? content.projects.find((project) => project.id === featured.projectId)
    : undefined;

  return (
    <>
      <header className="section-header">
        <span className="eyebrow">LOCAL FIRST / 本地优先</span>
        <h1>实践指南</h1>
        <p>找到适用的部署教程或测评案例，先核对版本与环境，再开始本地实践。</p>
        {featured && featuredProject && (
          <Link
            className="featured-entry"
            to={`/published/${featuredProject.id}?section=featured`}
          >
            <span>
              <strong>
                <Sparkle size={16} aria-hidden="true" /> 精选内容
              </strong>
              <span>按分类浏览推荐教程与测评报告</span>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
      </header>

      <div className="practice-filters">
        <label className="field">
          <span>搜索实践材料</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索项目、材料或环境"
          />
        </label>
        <label className="field">
          <span>材料类型</span>
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as MaterialKind)}
          >
            <option value="all">全部类型</option>
            <option value="tutorial">分步部署教程</option>
            <option value="evaluation">测评案例</option>
          </select>
        </label>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(event) => setVerifiedOnly(event.target.checked)}
          />
          <span>只看已核验材料</span>
        </label>
      </div>

      <p className="caption">找到 {visibleItems.length} 份材料。</p>

      {visibleItems.length === 0 ? (
        <section className="page-status">
          <span className="eyebrow">NO MATERIALS</span>
          <h2>没有找到匹配的实践材料</h2>
          <p>试试更换搜索词或取消筛选条件。</p>
        </section>
      ) : (
        <div className="guide-grid">
          {visibleItems.map(({ project, material }) => (
            <article className="managed-card" key={`${project.id}-${material.id}`}>
              <h2>
                <Link
                  to={`/published/${project.id}?section=${
                    material.kind === 'evaluation' ? 'cases' : 'practice'
                  }&material=${material.id}`}
                >
                  {material.title}
                </Link>
              </h2>
              <p>
                {project.title} · {material.version || '版本待补充'}
                {material.environment ? ` · ${material.environment}` : ''}
              </p>
              <p className="caption">
                {material.kind === 'evaluation' ? '测评案例' : '分步部署教程'}
              </p>
              <Link
                className="button secondary"
                to={`/published/${project.id}?section=${
                  material.kind === 'evaluation' ? 'cases' : 'practice'
                }&material=${material.id}`}
              >
                开始阅读
              </Link>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function PageLoading() {
  return (
    <section className="page-status" role="status">
      <span className="eyebrow">LOADING</span>
      <h1>{TEXT.common.loading}</h1>
    </section>
  );
}

function PageError({ onRetry }: { onRetry: () => void }) {
  return (
    <section className="page-status" role="alert">
      <span className="eyebrow">CONTENT UNAVAILABLE</span>
      <h1>{TEXT.status.errorTitle}</h1>
      <p>{TEXT.status.errorDescription}</p>
      <button className="button primary" type="button" onClick={onRetry}>
        {TEXT.status.retry}
      </button>
    </section>
  );
}
