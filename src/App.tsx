import { useState } from 'react';
import { GameProvider, useGame } from './state/GameContext';
import { useSmoothScroll } from './hooks/useSmoothScroll';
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
  const { pendingResume, resumeSession, dismissResume } = useGame();
  useSmoothScroll();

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
      {pendingResume && <ResumePrompt onResume={handleResume} onDismiss={dismissResume} />}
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
