import { useState } from 'react';
import { Report } from './Report';
import { DetailedAnalysis } from './DetailedAnalysis';

/** Local-only view toggle between the summary Report and the deeper rule-based
 *  analysis -- presentation state, so it doesn't need to survive a restart or
 *  live in the global reducer. */
export function ReportSection() {
  const [view, setView] = useState<'summary' | 'detailed'>('summary');

  if (view === 'detailed') {
    return <DetailedAnalysis onBack={() => setView('summary')} />;
  }
  return <Report onViewDetailed={() => setView('detailed')} />;
}
