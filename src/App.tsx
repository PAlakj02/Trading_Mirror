import { useLayoutEffect, useState } from 'react';
import { AuthProvider, useAuth } from './state/AuthContext';
import { GameProvider, useGame } from './state/GameContext';
import { scrollToTop, useSmoothScroll } from './hooks/useSmoothScroll';
import { TopNav, type Section } from './components/TopNav';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Auth } from './screens/Auth';
import { Intro } from './screens/Intro';
import { Draft } from './screens/Draft';
import { Briefing } from './screens/Briefing';
import { Gameplay } from './screens/Gameplay';
import { ReportSection } from './screens/ReportSection';
import { ResumePrompt } from './screens/ResumePrompt';

function PlaySection() {
  const { user, authLoading, guest } = useAuth();
  const { state } = useGame();

  if (authLoading) return null;
  if (!user && !guest) return <Auth />;

  switch (state.screen) {
    case 'draft':
      return <Draft />;
    case 'briefing':
      return <Briefing />;
    case 'gameplay':
      return <Gameplay />;
    case 'report':
      return <ReportSection />;
    default:
      return <Intro />;
  }
}

function AppShell() {
  const [section, setSection] = useState<Section>('home');
  const { user, logOut, guest, exitGuest } = useAuth();
  const { state, pendingResume, resumeSession, dismissResume } = useGame();
  useSmoothScroll();

  // Every page (Home/Learn/Play) and every Play step (setup, draft, briefing,
  // game, report) opens from the top, not at the previous page's scroll depth.
  // Layout effect so the jump happens before the new page is painted.
  useLayoutEffect(() => {
    scrollToTop();
  }, [section, state.screen, user]);

  const handleResume = () => {
    resumeSession();
    setSection('play');
  };

  return (
    <div className="min-h-screen bg-bg">
      <TopNav
        active={section}
        onNavigate={setSection}
        user={user}
        guest={guest}
        onLogout={() => {
          logOut();
          setSection('home');
        }}
        onGuestLogin={() => {
          exitGuest();
          setSection('play');
        }}
      />
      <div key={section} className="anim-page-fade">
        {section === 'home' && <Home onNavigate={setSection} />}
        {section === 'learn' && <Learn onNavigate={setSection} />}
        {section === 'play' && <PlaySection />}
      </div>
      {user && pendingResume && (
        <ResumePrompt finished={pendingResume.game?.finished ?? false} onResume={handleResume} onDismiss={dismissResume} />
      )}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <GameProvider>
        <AppShell />
      </GameProvider>
    </AuthProvider>
  );
}

export default App;
