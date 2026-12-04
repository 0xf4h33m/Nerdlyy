import { Avatar } from '@astryxdesign/core/Avatar';
import type { AvatarShape, AvatarSize } from '@astryxdesign/core/Avatar';

interface LearnerAvatarProps {
  name?: string | null;
  src?: string | null;
  size?: AvatarSize;
  shape?: AvatarShape;
  className?: string;
  tooltip?: string | boolean;
}

export function LearnerAvatar({
  name,
  src,
  size = 40,
  shape = 'circle',
  className,
  tooltip = false,
}: LearnerAvatarProps) {
  const safeName = name?.trim() || 'nerdlyy.tech learner';
  return (
    <Avatar
      name={safeName}
      alt={`${safeName} profile picture`}
      src={src || undefined}
      size={size}
      shape={shape}
      tooltip={tooltip}
      className={className}
    />
  );
}
