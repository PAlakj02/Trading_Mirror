import { motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { LogoLockup } from './Logo';

export type Section = 'home' | 'play' | 'learn';

const NAV_ITEMS: { id: Section; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'learn', label: 'Learn' },
];

export function TopNav({
  active,
  onNavigate,
  user,
  guest,
  onLogout,
  onGuestLogin,
}: {
  active: Section;
  onNavigate: (section: Section) => void;
  user: User | null;
  guest: boolean;
  onLogout: () => void;
  onGuestLogin: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-sm border-b border-border">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        <button onClick={() => onNavigate('home')} aria-label="Trade of Mind, go to home" className="flex-none">
          {/* full lockup is too wide next to the nav on small phones */}
          <span className="hidden sm:inline">
            <LogoLockup height={20} />
          </span>
          <span className="sm:hidden">
            <LogoLockup height={14} />
          </span>
        </button>

        <nav className="flex items-center gap-0.5 sm:gap-1 min-w-0">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`${item.id === 'home' ? 'hidden sm:inline-block' : ''} relative px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors rounded-full ${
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
            className={`ml-1 sm:ml-2 rounded-full px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition shadow-sm hover:shadow-md hover:-translate-y-px ${
              active === 'play' ? 'bg-primary text-white ring-2 ring-primary/30' : 'bg-primary text-white hover:opacity-90'
            }`}
          >
            Play →
          </button>

          {user ? (
            <button
              onClick={onLogout}
              title={user.email ?? undefined}
              className="ml-1 sm:ml-2 px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-muted hover:text-ink transition-colors rounded-full whitespace-nowrap"
            >
              Log out
            </button>
          ) : guest ? (
            <button
              onClick={onGuestLogin}
              title="You're playing as a guest. Log in to save progress and unlock longer seasons."
              className="ml-1 sm:ml-2 flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold text-muted hover:text-ink transition-colors rounded-full whitespace-nowrap"
            >
              <span className="hidden sm:inline rounded-full bg-[#c4f04d] text-ink text-[10px] font-bold uppercase px-2 py-0.5 border border-ink">
                Guest
              </span>
              Log in
            </button>
          ) : (
            <button
              onClick={() => onNavigate('play')}
              className="ml-1 sm:ml-2 px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-muted hover:text-ink transition-colors rounded-full whitespace-nowrap"
            >
              Log in
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
