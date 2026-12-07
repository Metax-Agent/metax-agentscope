import { Link } from 'react-router-dom';
import type { ScopeProject } from '../types/scope';
import { FavoriteButton } from './FavoriteButton';

interface ProjectMiniCardProps {
  project: ScopeProject;
}

export function ProjectMiniCard({ project }: ProjectMiniCardProps) {
  return (
    <article className="project-mini-card">
      <span className="article-category">{project.category}</span>
      <h3>
        <Link to={`/published/${project.id}`}>{project.title}</Link>
      </h3>
      <p>{project.description}</p>
      <FavoriteButton projectId={project.id} projectTitle={project.title} />
    </article>
  );
}
