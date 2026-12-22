import type { ButtonHTMLAttributes } from 'react';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';

/**
 * DS *IconButton* (`.hz-icon-btn`, CMPA2-030): one icon, a required Persian
 * `label` as its accessible name, 44px on touch. `mirror` for directional
 * icons in RTL. Not for links (those are `Link` with the same class).
 */
export function IconButton({
  icon,
  label,
  size = 'md',
  mirror = false,
  className = '',
  type = 'button',
  ...rest
}: { icon: IconName; label: string; size?: 'sm' | 'md'; mirror?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'>) {
  return (
    <button type={type} className={['hz-icon-btn', className].filter(Boolean).join(' ')} aria-label={label} {...rest}>
      <Icon name={icon} size={size} mirror={mirror} />
    </button>
  );
}
