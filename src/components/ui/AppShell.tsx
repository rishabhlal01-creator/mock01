import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { ChartNoAxesColumn, House, Moon, Sun } from 'lucide-react';
import { exams } from '../../config/exams';
import { useTheme } from '../../hooks/useTheme';
import { cn } from '../../lib/cn';
import { IconButton } from './Button';
import { Logo } from './Logo';

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-(--m-fast)',
    isActive ? 'bg-surface-subtle text-text' : 'text-text-muted hover:bg-surface-subtle hover:text-text',
  );

/** Header and page frame for every screen except the test itself. */
export function AppShell({ children, width = 'default' }: { children: ReactNode; width?: 'default' | 'narrow' }) {
  const { theme, toggle } = useTheme();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-4 lg:px-8">
          <Link to="/" className="inline-flex min-h-touch items-center rounded-md">
            <Logo />
            <span className="sr-only">, home</span>
          </Link>
          <span className="flex-1" />
          <nav aria-label="Main" className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}>
              <House size={16} aria-hidden />
              <span className="max-sm:sr-only">Home</span>
            </NavLink>
            <NavLink to={`/analytics/${exams[0].config.id}`} className={navClass}>
              <ChartNoAxesColumn size={16} aria-hidden />
              <span className="max-sm:sr-only">Analytics</span>
            </NavLink>
          </nav>
          <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={toggle}>
            {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
          </IconButton>
        </div>
      </header>
      <main className={cn('mx-auto w-full flex-1 px-4 py-8 lg:px-8 lg:py-12', width === 'narrow' ? 'max-w-3xl' : 'max-w-5xl')}>
        {children}
      </main>
      <footer className="mx-auto w-full max-w-5xl px-4 py-8 text-xs text-text-subtle lg:px-8">
        Free and open source. Your answers stay in this browser. Not affiliated with any exam body.
      </footer>
    </div>
  );
}

/** Page title block used at the top of each screen. */
export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="text-sm text-text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
