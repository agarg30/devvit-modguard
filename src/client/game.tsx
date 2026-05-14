import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { navigateTo } from '@devvit/web/client';
import { useAllUsers } from './hooks/useAllUsers';
import { useUserWarnings } from './hooks/useUserWarnings';
import type { Warning } from '../shared/api';

const formatDate = (ts: number) =>
  new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const StrikeBar = ({ count, tempThreshold, permThreshold }: { count: number; tempThreshold: number; permThreshold: number }) => {
  const pct = Math.min((count / permThreshold) * 100, 100);
  let barColor = 'bg-yellow-400';
  if (count >= permThreshold) barColor = 'bg-red-600';
  else if (count >= tempThreshold) barColor = 'bg-orange-500';
  return (
    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mt-1">
      <div className={`${barColor} h-1.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
};

const WarningCard = ({
  warning,
  onRemove,
  isMod,
}: {
  warning: Warning;
  onRemove: (id: string) => void;
  isMod: boolean;
}) => (
  <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-3">
    <div className="flex items-start justify-between gap-2">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
            warning.severity === 'final-warning'
              ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200'
              : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200'
          }`}>
            {warning.severity === 'final-warning' ? 'Final Warning' : 'Warning'}
          </span>
          <span className="text-xs text-gray-400 dark:text-gray-500">{formatDate(warning.timestamp)}</span>
        </div>
        <div className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{warning.rule}</div>
        {warning.note && (
          <div className="mt-1 text-xs text-gray-600 dark:text-gray-400 italic">"{warning.note}"</div>
        )}
        <div className="mt-1 text-xs text-gray-400 dark:text-gray-500">
          by u/{warning.modUsername}
          {warning.postUrl && (
            <>
              {' · '}
              <button
                onClick={() => navigateTo(warning.postUrl!)}
                className="underline hover:text-gray-600 dark:hover:text-gray-300"
              >
                view post
              </button>
            </>
          )}
        </div>
      </div>
      {isMod && (
        <button
          onClick={() => onRemove(warning.id)}
          className="text-gray-300 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-400 text-sm transition-colors shrink-0"
          title="Remove warning"
        >
          x
        </button>
      )}
    </div>
  </div>
);

const UserDetail = ({
  username,
  onBack,
  isMod,
}: {
  username: string;
  onBack: () => void;
  isMod: boolean;
}) => {
  const { data, loading, removeWarning } = useUserWarnings(username);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-500 text-sm">
        Loading...
      </div>
    );
  }

  const defaultSettings = { tempBanThreshold: 3, tempBanDays: 7, permBanThreshold: 5 };
  const { warnings, strikeCount, settings } = data ?? { warnings: [], strikeCount: 0, settings: defaultSettings };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-sm">
          Back
        </button>
        <div className="flex-1">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">u/{username}</h2>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500 dark:text-gray-400">{strikeCount} warning{strikeCount !== 1 ? 's' : ''}</span>
            {strikeCount >= settings.permBanThreshold && (
              <span className="text-xs bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200 px-2 py-0.5 rounded-full">Perm ban threshold</span>
            )}
            {strikeCount >= settings.tempBanThreshold && strikeCount < settings.permBanThreshold && (
              <span className="text-xs bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-200 px-2 py-0.5 rounded-full">Temp ban threshold</span>
            )}
          </div>
          <StrikeBar count={strikeCount} tempThreshold={settings.tempBanThreshold} permThreshold={settings.permBanThreshold} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {warnings.length === 0 ? (
          <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">No warnings found.</div>
        ) : (
          warnings.map((w) => (
            <WarningCard key={w.id} warning={w} onRemove={removeWarning} isMod={isMod} />
          ))
        )}
      </div>
    </div>
  );
};

export const App = () => {
  const { data, loading } = useAllUsers();
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const isMod = true;

  if (selectedUser) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
        <UserDetail username={selectedUser} onBack={() => setSelectedUser(null)} isMod={isMod} />
      </div>
    );
  }

  const users = data?.users ?? [];
  const filtered = users.filter((u) =>
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">ModGuard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Warning and Strike Dashboard</p>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center flex-1 text-gray-400 dark:text-gray-500 text-sm">
          Loading users...
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex items-center justify-center flex-1 text-gray-400 dark:text-gray-500 text-sm">
          {users.length === 0 ? 'No warnings issued yet. Use Warn User on any post or comment.' : 'No users match your search.'}
        </div>
      ) : (
        <div className="space-y-2 flex-1">
          {filtered.map((u) => (
            <button
              key={u.username}
              onClick={() => setSelectedUser(u.username)}
              className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-left hover:border-orange-400 dark:hover:border-orange-500 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-white">u/{u.username}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      u.strikeCount >= 5 ? 'bg-red-500 text-white' :
                      u.strikeCount >= 3 ? 'bg-orange-400 text-white' :
                      'bg-yellow-300 text-gray-900'
                    }`}>
                      {u.strikeCount} {u.strikeCount === 1 ? 'strike' : 'strikes'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">
                    Last: {u.lastWarning?.rule ?? 'none'} - {u.lastWarning ? formatDate(u.lastWarning.timestamp) : ''}
                  </div>
                </div>
                <span className="text-gray-300 dark:text-gray-600 ml-2">{'>'}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 text-center text-xs text-gray-400 dark:text-gray-600">
        Use Warn User from any post or comment menu to issue warnings
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
