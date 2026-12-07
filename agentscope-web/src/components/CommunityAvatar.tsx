import { initialOf } from '../utils/format';

interface CommunityAvatarProps {
  name?: string | null;
  avatar?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export function CommunityAvatar({
  name,
  avatar,
  size = 'md',
}: CommunityAvatarProps) {
  return (
    <span className={`community-avatar ${size}`} aria-hidden="true">
      {avatar ? <img src={avatar} alt="" /> : initialOf(name)}
    </span>
  );
}
