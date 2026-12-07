import {
  CaretDown,
  MagnifyingGlass,
  Pause,
  Play,
} from '@phosphor-icons/react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { FavoriteButton } from '../components/FavoriteButton';
import { ProjectMiniCard } from '../components/ProjectMiniCard';
import { TEXT } from '../constants/text';
import { useScopeData } from '../context/ScopeDataContext';
import type { ScopeProject } from '../types/scope';

const matchesQuery = (project: ScopeProject, query: string) => {
  if (!query) return true;
  const text = `${project.title} ${project.category} ${project.description}`.toLowerCase();
  return text.includes(query.toLowerCase());
};

export default function ExplorePage() {
  const { content, loading, error, reload } = useScopeData();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(TEXT.common.all);
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(false);
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.title = `探索中心 · ${TEXT.app.title}`;
  }, []);

  const projects = content?.projects ?? [];
  const categories = content?.categories ?? [];

  const visibleProjects = useMemo(
    () =>
      projects.filter(
        (project) =>
          (category === TEXT.common.all || project.category === category) &&
          matchesQuery(project, query.trim()),
      ),
    [projects, category, query],
  );

  const firstProject = visibleProjects[0] ?? projects[0];
  const marqueeDuration = `${Math.max(160, projects.length * 5)}s`;

  const showResults = () => {
    setExpanded(true);
    window.requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setExpanded(true);
    window.requestAnimationFrame(() => {
      resultsRef.current?.focus();
    });
  };

  const selectCategory = (next: string) => {
    setCategory(next);
    setExpanded(true);
  };

  if (loading) {
    return <ScopeLoading />;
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

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>
            {TEXT.explore.titleStart} <em>{TEXT.explore.titleAccent}</em>
          </h1>
          <p>{TEXT.explore.subtitle}</p>
        </div>
        <img
          className="hero-illustration"
          src="/assets/hero-steps.png"
          alt={TEXT.explore.heroAlt}
        />
      </section>

      <p className="caption demo-catalog-summary">
        {TEXT.common.currentCount(projects.length)}
      </p>

      <form className="search-bar" role="search" onSubmit={submitSearch}>
        <MagnifyingGlass size={29} aria-hidden="true" />
        <input
          aria-label={TEXT.explore.searchAria}
          placeholder={TEXT.common.searchPlaceholder}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setExpanded(true);
          }}
        />
        <button className="button primary" type="submit">
          {TEXT.common.search}
        </button>
      </form>

      <div className="category-tabs agent-categories" role="tablist" aria-label="分类">
        {[TEXT.common.all, ...categories].map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={category === item}
            className={category === item ? 'selected' : undefined}
            onClick={() => selectCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <section
        ref={resultsRef}
        tabIndex={-1}
        className="agent-search-results"
        aria-label={TEXT.explore.resultsAria}
      >
        <div className="agent-result-header">
          <p className="agent-result-count" role="status">
            {TEXT.common.found(visibleProjects.length)}
          </p>
          <button
            type="button"
            className="button secondary agent-result-toggle"
            aria-expanded={expanded}
            aria-controls="agent-result-window"
            onClick={() => setExpanded((value) => !value)}
          >
            <CaretDown
              size={16}
              aria-hidden="true"
              style={{ transform: expanded ? 'rotate(180deg)' : undefined }}
            />
            {expanded ? TEXT.common.collapse : TEXT.common.expand}
          </button>
        </div>

        <div
          id="agent-result-window"
          className="agent-result-window"
          hidden={!expanded}
          tabIndex={0}
          role="region"
          aria-label={TEXT.explore.listAria}
        >
          {visibleProjects.length > 0 ? (
            <ul className="agent-result-list">
              {visibleProjects.map((project) => (
                <li className="agent-result" key={project.id}>
                  <h2>
                    <Link to={`/published/${project.id}`}>{project.title}</Link>
                  </h2>
                  <span className="agent-result-category">
                    {project.category}
                  </span>
                  <p>{project.description}</p>
                  <FavoriteButton
                    projectId={project.id}
                    projectTitle={project.title}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-results">没有找到匹配的项目。</p>
          )}
        </div>
      </section>

      <section className="exploration-journey">
        <h2>{TEXT.explore.journeyTitle}</h2>
        <div className="journey">
          <button type="button" className="journey-step" onClick={showResults}>
            <span className="step-number">01</span>
            <span>
              <strong>{TEXT.explore.journey[0][0]}</strong>
              <span>{TEXT.explore.journey[0][1]}</span>
            </span>
          </button>
          {firstProject ? (
            <Link className="journey-step" to={`/published/${firstProject.id}`}>
              <span className="step-number">02</span>
              <span>
                <strong>{TEXT.explore.journey[1][0]}</strong>
                <span>{TEXT.explore.journey[1][1]}</span>
              </span>
            </Link>
          ) : null}
          <Link className="journey-step" to="/guide">
            <span className="step-number">03</span>
            <span>
              <strong>{TEXT.explore.journey[2][0]}</strong>
              <span>{TEXT.explore.journey[2][1]}</span>
            </span>
          </Link>
          {firstProject ? (
            <Link
              className="journey-step"
              to={`/published/${firstProject.id}?section=notes`}
            >
              <span className="step-number">04</span>
              <span>
                <strong>{TEXT.explore.journey[3][0]}</strong>
                <span>{TEXT.explore.journey[3][1]}</span>
              </span>
            </Link>
          ) : null}
        </div>
      </section>

      <section className="below-fold agent-discovery">
        <div>
          <span className="eyebrow">{TEXT.explore.more}</span>
          <h2>{TEXT.explore.moreTitle}</h2>
          <p>{TEXT.explore.moreDescription}</p>
        </div>

        <div
          className="project-marquee"
          role="region"
          aria-label="循环滚动项目卡片"
        >
          <div className="button-row">
            <span className="caption">
              {projects.length} {TEXT.common.projectUnit} · {TEXT.common.scrollHint}
            </span>
            <button
              className="button secondary"
              type="button"
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? (
                <Play size={14} aria-hidden="true" />
              ) : (
                <Pause size={14} aria-hidden="true" />
              )}
              {paused ? TEXT.common.resume : TEXT.common.pause}
            </button>
          </div>
          <div className="project-marquee-window">
            <div
              className={`project-marquee-track ${paused ? 'is-paused' : ''}`}
              style={
                { '--marquee-duration': marqueeDuration } as CSSProperties
              }
            >
              {[0, 1].map((group) => (
                <div
                  className="project-marquee-group"
                  key={group}
                  aria-hidden={group === 1 ? 'true' : undefined}
                >
                  {projects.map((project) => (
                    <ProjectMiniCard
                      project={project}
                      key={`${group}-${project.id}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ScopeLoading() {
  return (
    <section className="page-status" role="status">
      <span className="eyebrow">LOADING</span>
      <h1>{TEXT.common.loading}</h1>
    </section>
  );
}
