import {
  ArrowLeft,
  ArrowSquareOut,
  ChatsCircle,
  FileText,
  Flask,
  Sparkle,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import remarkGfm from 'remark-gfm';
import { CommentsPanel } from '../components/CommentsPanel';
import { TEXT } from '../constants/text';
import { useScopeData } from '../context/ScopeDataContext';
import { fetchProjectStats } from '../services/communityApi';
import type { ScopeMaterial, ScopeProject } from '../types/scope';

const TABS = [
  { key: 'featured', label: '精选内容', Icon: Sparkle },
  { key: 'project', label: '项目说明', Icon: FileText },
  { key: 'practice', label: '本地实践', Icon: Flask },
  { key: 'cases', label: '测评案例', Icon: Flask },
  { key: 'notes', label: '讨论', Icon: ChatsCircle },
] as const;

type TabKey = (typeof TABS)[number]['key'];

const SECTION_TO_TAB: Record<string, TabKey> = {
  featured: 'featured',
  project: 'project',
  practice: 'practice',
  cases: 'cases',
  notes: 'notes',
};

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams] = useSearchParams();
  const { content, loading, error, reload } = useScopeData();
  const initialTab = SECTION_TO_TAB[searchParams.get('section') ?? ''] ?? 'project';
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [commentsCount, setCommentsCount] = useState(0);

  const project = content?.projects.find((item) => item.id === projectId);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, projectId]);

  useEffect(() => {
    if (project) document.title = `${project.title} · ${TEXT.app.title}`;
  }, [project]);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    fetchProjectStats(projectId)
      .then((stats) => {
        if (!cancelled) setCommentsCount(stats.commentCount);
      })
      .catch(() => {
        if (!cancelled) setCommentsCount(0);
      });
    return () => { cancelled = true; };
  }, [projectId]);

  const featured = useMemo(
    () => content?.featured.filter((item) => item.projectId === projectId) ?? [],
    [content?.featured, projectId],
  );

  if (loading) {
    return (
      <section className="page-status" role="status">
        <span className="eyebrow">LOADING</span>
        <h1>{TEXT.common.loading}</h1>
      </section>
    );
  }

  if (error || !content) {
    return (
      <section className="page-status" role="alert">
        <span className="eyebrow">CONTENT UNAVAILABLE</span>
        <h1>{TEXT.status.errorTitle}</h1>
        <p>{TEXT.status.errorDescription}</p>
        <button className="button primary" type="button" onClick={reload}>
          {TEXT.status.retry}
        </button>
      </section>
    );
  }

  if (!project) {
    return (
      <section className="page-status">
        <span className="eyebrow">NOT FOUND</span>
        <h1>项目不存在或已下架</h1>
        <Link className="button primary" to="/explore">
          返回探索中心
        </Link>
      </section>
    );
  }

  const practice = project.materials.filter((item) => item.kind === 'tutorial');
  const cases = project.materials.filter((item) => item.kind === 'evaluation');

  return (
    <article className="article-detail">
      <Link className="back-link" to="/explore">
        <ArrowLeft size={15} aria-hidden="true" /> 返回探索中心
      </Link>
      <h1>{project.title}</h1>
      <p className="repo-intro">{project.description}</p>
      <p className="caption">
        {project.category} · {project.version || '版本待补充'}
      </p>

      <nav
        className="content-tabs project-learning-tabs repo-project-tabs"
        role="tablist"
        aria-label="项目学习内容"
      >
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? 'selected' : undefined}
            onClick={() => setTab(key)}
          >
            {key === 'notes' && commentsCount > 0 ? `${label} ${commentsCount}` : label}
          </button>
        ))}
      </nav>

      <section
        className="project-learning-panel"
        role="tabpanel"
        aria-label={TABS.find((item) => item.key === tab)?.label}
      >
        {tab === 'project' && (
          <ProjectOverview project={project} />
        )}
        {tab === 'practice' && (
          <MaterialList
            materials={practice}
            emptyText="这个项目暂时没有本地实践材料。"
            projectId={project.id}
            kind="practice"
          />
        )}
        {tab === 'cases' && (
          <MaterialList
            materials={cases}
            emptyText="这个项目暂时没有测评案例。"
            projectId={project.id}
            kind="cases"
          />
        )}
        {tab === 'featured' && (
          <section className="repo-reading">
            <h2>精选内容</h2>
            {featured.length === 0 ? (
              <p className="empty-results">这个项目暂无精选内容。</p>
            ) : (
              <div className="community-list">
                {featured.map((item) => (
                  <article className="managed-card" key={item.id}>
                    <span className="article-category">
                      {item.kind === 'evaluation' ? '测评案例' : '实践指南'}
                    </span>
                    <h2>{item.title}</h2>
                    <p>{item.summary}</p>
                    <Link
                      className="button secondary"
                      to={`/published/${project.id}?section=${
                        item.kind === 'evaluation' ? 'cases' : 'practice'
                      }&material=${item.materialId}`}
                    >
                      开始阅读
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
        {tab === 'notes' && (
          <section className="repo-reading project-discussion">
            <div className="button-row project-discussion-actions">
              <Link className="button secondary" to={`/new-share?project=${project.id}`}>
                写一篇关联分享
              </Link>
            </div>
            <CommentsPanel
              targetType="PROJECT"
              targetId={project.id}
              onCountChange={setCommentsCount}
            />
          </section>
        )}
      </section>
    </article>
  );
}

function ProjectOverview({ project }: { project: ScopeProject }) {
  return (
    <>
      <section className="repo-reading">
        <h2>了解这个 Agent</h2>
        <div className="managed-markdown">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {project.body || project.description}
          </ReactMarkdown>
        </div>
        {project.sourceUrl && (
          <footer className="repo-source">
            项目来源：
            <a href={project.sourceUrl} target="_blank" rel="noreferrer">
              {project.sourceUrl}
            </a>
          </footer>
        )}
      </section>
      <div className="button-row">
        {project.sourceUrl && (
          <a
            className="button secondary"
            href={project.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            <ArrowSquareOut size={15} aria-hidden="true" />
            查看源码仓库
          </a>
        )}
      </div>
    </>
  );
}

function MaterialList({
  materials,
  emptyText,
  projectId,
  kind,
}: {
  materials: ScopeMaterial[];
  emptyText: string;
  projectId: string;
  kind: 'practice' | 'cases';
}) {
  if (materials.length === 0) {
    return (
      <section className="repo-reading">
        <p className="empty-results">{emptyText}</p>
      </section>
    );
  }

  return (
    <section className="repo-reading">
      <h2>{kind === 'practice' ? '本地实践' : '测评案例'}</h2>
      {materials.map((material) => (
        <section className="repo-chapter" key={material.id}>
          <h3>{material.title}</h3>
          <p className="caption">
            {material.version} · {material.environment}
          </p>
          <div className="managed-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {material.body}
            </ReactMarkdown>
          </div>
          {material.limitations && (
            <details className="managed-card">
              <summary>适用范围与限制</summary>
              <div className="managed-markdown">
                <p>{material.limitations}</p>
              </div>
            </details>
          )}
        </section>
      ))}
      <div className="button-row">
        <Link
          className="button secondary"
          to={`/published/${projectId}?section=${kind}`}
        >
          留在本页
        </Link>
      </div>
    </section>
  );
}
