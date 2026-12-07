import { BookmarkSimple } from '@phosphor-icons/react';
import type { MouseEvent } from 'react';
import { useFavorites } from '../hooks/useFavorites';

interface FavoriteButtonProps {
  projectId: string;
  projectTitle: string;
  compact?: boolean;
}

export function FavoriteButton({
  projectId,
  projectTitle,
  compact = false,
}: FavoriteButtonProps) {
  const { favorites, toggleFavorite } = useFavorites();
  const active = favorites.has(projectId);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    toggleFavorite(projectId);
  };

  return (
    <button
      type="button"
      className="button secondary agent-favorite"
      aria-label={`${active ? '取消收藏' : '收藏'} ${projectTitle}`}
      aria-pressed={active}
      onClick={handleClick}
    >
      <BookmarkSimple
        size={18}
        weight={active ? 'fill' : 'regular'}
        aria-hidden="true"
      />
      {compact ? null : active ? '已收藏' : '收藏'}
    </button>
  );
}
