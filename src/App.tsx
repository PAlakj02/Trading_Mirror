import { useLayoutEffect, useState } from 'react';
import { GameProvider, useGame } from './state/GameContext';
import { scrollToTop, useSmoothScroll } from './hooks/useSmoothScroll';
import { TopNav, type Section } from './components/TopNav';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Intro } from './screens/Intro';
import { Draft } from './screens/Draft';
import { Briefing } from './screens/Briefing';
import { Gameplay } from './screens/Gameplay';
import { ReportSection } from './screens/ReportSection';
import { ResumePrompt } from './screens/ResumePrompt';

function PlaySection() {
  const { state } = useGame();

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
  const { state, pendingResume, resumeSession, dismissResume } = useGame();
  useSmoothScroll();

  // Every page (Home/Learn/Play) and every Play step (setup, draft, briefing,
  // game, report) opens from the top, not at the previous page's scroll depth.
  // Layout effect so the jump happens before the new page is painted.
  useLayoutEffect(() => {
    scrollToTop();
  }, [section, state.screen]);

  const handleResume = () => {
    resumeSession();
    setSection('play');
  };

  return (
    <div className="min-h-screen bg-bg">
      <TopNav active={section} onNavigate={setSection} />
      <div key={section} className="anim-page-fade">
        {section === 'home' && <Home onNavigate={setSection} />}
        {section === 'learn' && <Learn onNavigate={setSection} />}
        {section === 'play' && <PlaySection />}
      </div>
      {pendingResume && (
        <ResumePrompt finished={pendingResume.game?.finished ?? false} onResume={handleResume} onDismiss={dismissResume} />
      )}
    </div>
  );
}

function App() {
  return (
    <GameProvider>
      <AppShell />
    </GameProvider>
  );
}

export default App;
