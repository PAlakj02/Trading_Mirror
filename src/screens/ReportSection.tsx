import { useLayoutEffect, useState } from 'react';
import { Report } from './Report';
import { DetailedAnalysis } from './DetailedAnalysis';
import { scrollToTop } from '../hooks/useSmoothScroll';

/** Local-only view toggle between the summary Report and the deeper rule-based
 *  analysis, presentation state, so it doesn't need to survive a restart or
 *  live in the global reducer. */
export function ReportSection() {
  const [view, setView] = useState<'summary' | 'detailed'>('summary');

  // Switching views happens inside the same Play step, so the app-level
  // scroll reset doesn't fire, without this the detailed page opened at the
  // summary's scroll depth (where the button sits, near the bottom).
  useLayoutEffect(() => {
    scrollToTop();
  }, [view]);

  if (view === 'detailed') {
    return <DetailedAnalysis onBack={() => setView('summary')} />;
  }
  return <Report onViewDetailed={() => setView('detailed')} />;
}
