import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { CalendarDays, House, Moon, Plus, Sun, TrendingUp } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { cn } from '../../lib/cn';
import { ExamSwitch } from '../ExamSwitch';
import { buttonClass, IconButton } from './Button';
import { Logo } from './Logo';
import { TopBar } from './TopBar';

const LINKS = [
  { to: '/', label: 'Home', Icon: House },
  { to: '/plan', label: 'Study plan', Icon: CalendarDays },
  { to: '/progress', label: 'Progress', Icon: TrendingUp },
];

/** Page frame for every screen: header, content, and a dock of glass controls on phones. */
export function AppShell({
  children,
  width = 'default',
  dock = true,
  examSwitch = false,
}: {
  children: ReactNode;
  width?: 'default' | 'narrow';
  /** Hide the phone dock on screens that bring their own bottom action. */
  dock?: boolean;
  /** Show the exam choice, on screens that are about one exam. */
  examSwitch?: boolean;
}) {
  const { theme, toggle } = useTheme();
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar className="max-w-5xl">
        <Link to="/" className="inline-flex min-h-touch items-center rounded-full">
          <Logo />
          <span className="sr-only">, home</span>
        </Link>
        <span className="flex-1" />
        <nav aria-label="Main" className="flex gap-2 max-sm:hidden">
          {LINKS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                cn(
                  'relative inline-flex min-h-touch items-center gap-2 rounded-full px-5 text-sm font-medium glass-edge transition-colors duration-(--m-fast)',
                  isActive ? 'bg-accent-subtle text-accent' : 'bg-secondary text-text hover:bg-surface-sunken',
                )
              }
            >
              <Icon size={16} strokeWidth={1.75} aria-hidden />
              {label}
            </NavLink>
          ))}
          <Link to="/add" className={buttonClass('primary')}>
            <Plus size={16} aria-hidden />
            Add a result
          </Link>
        </nav>
        <IconButton
          variant="secondary"
          label={theme === 'dark' ? 'Use the light Sand theme' : 'Use the dark Sage theme'}
          onClick={toggle}
        >
          {theme === 'dark' ? (
            <Sun size={18} strokeWidth={1.75} aria-hidden />
          ) : (
            <Moon size={18} strokeWidth={1.75} aria-hidden />
          )}
        </IconButton>
      </TopBar>
      <main
        className={cn(
          'mx-auto w-full flex-1 px-4 pt-4 pb-8 lg:px-8 lg:pt-8 lg:pb-12',
          width === 'narrow' ? 'max-w-3xl' : 'max-w-5xl',
        )}
      >
        {examSwitch && (
          <div className="mb-6 sm:mb-8">
            <ExamSwitch />
          </div>
        )}
        {children}
      </main>
      <footer
        className={cn(
          'mx-auto w-full max-w-5xl px-4 pt-8 text-xs text-text-subtle lg:px-8',
          dock ? 'pb-28 sm:pb-8' : 'pb-8',
        )}
      >
        Free and open source. Your results stay in this browser. Not affiliated with any exam body or test platform.
      </footer>
      {dock && <Dock />}
    </div>
  );
}

function Dock() {
  return (
    <>
      <div aria-hidden className="fixed inset-x-0 bottom-0 z-10 h-28 fade-bottom sm:hidden" />
      <nav
        aria-label="Main"
        className="fixed inset-x-4 bottom-[max(calc(var(--spacing)*4),env(safe-area-inset-bottom))] z-20 flex gap-2 sm:hidden"
      >
        {LINKS.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            aria-label={label}
            className={({ isActive }) =>
              cn(
                'relative flex size-12 shrink-0 items-center justify-center rounded-full shadow-e2 glass-float glass-edge active:scale-(--m-press-scale)',
                isActive ? 'text-accent' : 'text-text',
              )
            }
          >
            {({ isActive }) => <Icon size={20} strokeWidth={isActive ? 2.25 : 1.5} aria-hidden />}
          </NavLink>
        ))}
        <Link
          to="/add"
          className="relative flex h-12 min-w-12 flex-1 items-center justify-end gap-2 rounded-full p-1 text-sm font-medium whitespace-nowrap shadow-e2 glass-float glass-edge active:scale-(--m-press-scale) min-[24rem]:h-14 min-[24rem]:justify-between min-[24rem]:pr-1.5 min-[24rem]:pl-6"
        >
          <span className="max-[24rem]:sr-only">Add a result</span>
          <span className="flex size-10 items-center justify-center rounded-full bg-accent-solid text-on-accent min-[24rem]:size-11">
            <Plus size={18} aria-hidden />
          </span>
        </Link>
      </nav>
    </>
  );
}

/** Page title in two tones: a quiet first line, then the title itself. */
export function PageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="text-3xl font-light sm:text-4xl">
          {kicker && <span className="block text-text-subtle">{kicker} </span>}
          <span className={kicker ? 'block font-normal' : undefined}>{title}</span>
        </h1>
        {description && <p className="text-sm text-text-muted">{description}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
