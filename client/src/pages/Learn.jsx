import { useSearchParams } from 'react-router-dom';
import { PageHead } from '../components/Ui.jsx';
import Icon from '../components/Icon.jsx';
import HintsTab from '../components/learn/HintsTab.jsx';
import QuizTab from '../components/learn/QuizTab.jsx';
import DailyTab from '../components/learn/DailyTab.jsx';
import PairsTab from '../components/learn/PairsTab.jsx';
import { useStore } from '../lib/store.jsx';
import { shiftKey, todayKey } from '../lib/utils.js';

const TABS = [
  { id: 'hints', label: '"Try it yourself" hints', short: 'Hints', icon: 'sparkle' },
  { id: 'quiz', label: 'Quiz from my mistakes', short: 'Quiz', icon: 'target' },
  { id: 'daily', label: 'Daily challenge', short: 'Daily', icon: 'flame' },
  { id: 'pairs', label: 'Confusing word pairs', short: 'Word pairs', icon: 'book' },
];

export default function Learn() {
  const [params, setParams] = useSearchParams();
  const { history, progress, completeDaily } = useStore();
  const ids = TABS.map((t) => t.id);
  const active = ids.includes(params.get('tab')) ? params.get('tab') : 'hints';

  const today = todayKey();
  const streak =
    progress.lastDaily === today || progress.lastDaily === shiftKey(today, -1) ? progress.streak || 0 : 0;
  const points = progress.points || 0;

  return (
    <div className="page-learn">
      <PageHead
        kicker="Learn"
        title="Learn from your own mistakes"
        lede="Think first, then check. Your hints and quiz are built from the mistakes WriteCoach has found in your writing — the more you check, the more personal practice gets."
        actions={
          <div className="stat-chips">
            <span className="stat-chip" title="Days in a row with a completed daily challenge">
              <Icon name="flame" size={15} /> {streak}-day streak
            </span>
            <span className="stat-chip">
              <Icon name="award" size={15} /> {points} points
            </span>
          </div>
        }
      />

      <div className="tabs" role="tablist" aria-label="Practice modes">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={active === t.id}
            aria-controls={`panel-${t.id}`}
            className={`tab${active === t.id ? ' active' : ''}`}
            onClick={() => setParams({ tab: t.id }, { replace: true })}
          >
            <Icon name={t.icon} size={16} />
            <span className="tab-label-full">{t.label}</span>
            <span className="tab-label-short">{t.short}</span>
          </button>
        ))}
      </div>

      <div className="tab-panel" role="tabpanel" id="panel-hints" aria-labelledby="tab-hints" hidden={active !== 'hints'}>
        <HintsTab history={history} />
      </div>
      <div className="tab-panel" role="tabpanel" id="panel-quiz" aria-labelledby="tab-quiz" hidden={active !== 'quiz'}>
        <QuizTab history={history} />
      </div>
      <div className="tab-panel" role="tabpanel" id="panel-daily" aria-labelledby="tab-daily" hidden={active !== 'daily'}>
        <DailyTab progress={progress} completeDaily={completeDaily} />
      </div>
      <div className="tab-panel" role="tabpanel" id="panel-pairs" aria-labelledby="tab-pairs" hidden={active !== 'pairs'}>
        <PairsTab />
      </div>
    </div>
  );
}
