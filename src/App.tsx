import { useState } from 'react';
import { GameProvider, useGame } from './state/GameContext';
import { TopNav, type Section } from './components/TopNav';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Intro } from './screens/Intro';
import { Draft } from './screens/Draft';
import { Briefing } from './screens/Briefing';
import { Gameplay } from './screens/Gameplay';
import { ReportSection } from './screens/ReportSection';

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

function App() {
  const [section, setSection] = useState<Section>('home');

  return (
    <GameProvider>
      <div className="min-h-screen bg-bg">
        <TopNav active={section} onNavigate={setSection} />
        <div key={section} className="anim-page-fade">
          {section === 'home' && <Home onNavigate={setSection} />}
          {section === 'learn' && <Learn onNavigate={setSection} />}
          {section === 'play' && <PlaySection />}
        </div>
      </div>
    </GameProvider>
  );
}

export default App;
