import { app } from '../../config/app';

/** Three balanced stones: the app mark. The PWA icons are drawn from the same shapes. */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className} fill="currentColor">
      <ellipse cx="16" cy="24" rx="13" ry="5" />
      <ellipse cx="17" cy="14.6" rx="8.6" ry="3.7" transform="rotate(-5 17 14.6)" />
      <ellipse cx="15.6" cy="7.4" rx="4.8" ry="2.8" transform="rotate(6 15.6 7.4)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-base font-medium whitespace-nowrap">
      <LogoMark className="size-7" />
      {app.name}
    </span>
  );
}
