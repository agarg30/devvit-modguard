import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useDashboard } from './hooks/useDashboard';

const SEVERITY_COLOR: Record<string, string> = {
  'warning': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  'final-warning': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};


export const Splash = () => {
  const { data, loading, error } = useDashboard();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white dark:bg-gray-900">
        <div className="text-gray-500 dark:text-gray-400 text-sm">Loading ModGuard...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white dark:bg-gray-900">
        <div className="text-red-500 text-sm">Failed to load dashboard.</div>
      </div>
    );
  }

  const { totalWarnings, totalWarnedUsers, recentWarnings, settings } = data;

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-900 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">🛡️ ModGuard</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">Warning & Strike System</p>
        </div>
        <button
          className="bg-[#d93900] text-white text-sm px-4 py-2 rounded-full hover:bg-[#c23300] transition-colors"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          Full Dashboard →
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{totalWarnings}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Total Warnings</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{totalWarnedUsers}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Warned Users</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
          <div className="text-2xl font-bold text-orange-500">{settings.tempBanThreshold}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Ban Threshold</div>
        </div>
      </div>

      {/* Recent Warnings */}
      <div className="flex-1">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Recent Warnings</h2>
        {recentWarnings.length === 0 ? (
          <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
            No warnings issued yet.
          </div>
        ) : (
          <div className="space-y-2">
            {recentWarnings.slice(0, 5).map((w) => (
              <div
                key={w.id}
                className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 rounded-lg p-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-white text-sm truncate">
                      u/{w.username}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${SEVERITY_COLOR[w.severity] ?? SEVERITY_COLOR['warning']}`}>
                      {w.severity === 'final-warning' ? 'Final' : 'Warn'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{w.rule}</div>
                </div>
                <div className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">
                  {new Date(w.timestamp).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 text-center text-xs text-gray-400 dark:text-gray-600">
        Tap "Full Dashboard" to manage all warnings
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
