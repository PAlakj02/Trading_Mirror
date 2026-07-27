import { GameProvider, useGame } from './state/GameContext';
import { Intro } from './screens/Intro';
import { Draft } from './screens/Draft';
import { Gameplay } from './screens/Gameplay';
import { Report } from './screens/Report';

function Screens() {
  const { state } = useGame();
  switch (state.screen) {
    case 'draft':
      return <Draft />;
    case 'gameplay':
      return <Gameplay />;
    case 'report':
      return <Report />;
    default:
      return <Intro />;
  }
}

function App() {
  return (
    <GameProvider>
      <div className="min-h-screen bg-bg">
        <Screens />
      </div>
    </GameProvider>
  );
}

export default App;
