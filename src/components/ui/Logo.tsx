import { app } from '../../config/app';

/** A rounded square with a tick: the app mark. Also the source of the PWA icons. */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="11" className="fill-accent-solid" />
      <path d="M9.5 16.5l4.2 4.2 8.8-9.4" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-on-accent" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap font-display text-base font-semibold">
      <LogoMark />
      {app.name}
    </span>
  );
}
