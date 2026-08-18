import { motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { LogoMark } from './Logo';

export type Section = 'home' | 'play' | 'learn';

const NAV_ITEMS: { id: Section; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'learn', label: 'Learn' },
];

export function TopNav({
  active,
  onNavigate,
  user,
  onLogout,
}: {
  active: Section;
  onNavigate: (section: Section) => void;
  user: User | null;
  onLogout: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-sm border-b border-border">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <button onClick={() => onNavigate('home')} className="flex items-center gap-2.5">
          <LogoMark size={26} />
          <span className="font-display font-extrabold text-sm tracking-tight">Trading Mirror</span>
        </button>

        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`relative px-3.5 py-1.5 text-sm font-semibold transition-colors rounded-full ${
                active === item.id ? 'text-primary' : 'text-muted hover:text-ink'
              }`}
            >
              {active === item.id && (
                <motion.span
                  layoutId="nav-active-pill"
                  className="absolute inset-0 bg-primary-dim rounded-full -z-10"
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                />
              )}
              {item.label}
            </button>
          ))}
          <button
            onClick={() => onNavigate('play')}
            className={`ml-2 rounded-full px-5 py-2 text-sm font-bold transition shadow-sm hover:shadow-md hover:-translate-y-px ${
              active === 'play' ? 'bg-primary text-white ring-2 ring-primary/30' : 'bg-primary text-white hover:opacity-90'
            }`}
          >
            Play →
          </button>

          {user ? (
            <button
              onClick={onLogout}
              title={user.email ?? undefined}
              className="ml-2 px-3.5 py-1.5 text-sm font-semibold text-muted hover:text-ink transition-colors rounded-full"
            >
              Log out
            </button>
          ) : (
            <button
              onClick={() => onNavigate('play')}
              className="ml-2 px-3.5 py-1.5 text-sm font-semibold text-muted hover:text-ink transition-colors rounded-full"
            >
              Log in
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
