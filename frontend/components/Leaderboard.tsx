import { useEffect, useMemo, useState } from 'react';
import { getDaily, getProfile, type LeaderboardEntry } from '../lib/storage';
import { useAuthStore } from '../lib/authStore';
import { apiLeaderboard, type LeaderboardLine } from '../lib/api';
import { fmt } from '../lib/formatters';

export function Leaderboard() {
  const [cityOnly, setCityOnly] = useState(true);
  const [server, setServer] = useState<LeaderboardLine[] | null>(null);
  const user = useAuthStore((s) => s.user);
  const syncedAt = useAuthStore((s) => s.syncedAt);
  const profile = user ? { name: user.name, city: user.city } : getProfile();
  const daily = getDaily();

  useEffect(() => {
    apiLeaderboard()
      .then((r) => setServer(r.entries))
      .catch(() => setServer(null));
  }, [user, syncedAt]);

  const entries = useMemo<LeaderboardEntry[]>(() => {
    const all: LeaderboardEntry[] = [];
    if (server) for (const e of server) all.push({ ...e, hintsUsed: e.hints_used ?? 0 });
    if (user && daily?.finishedSec != null) {
      const alreadyIn = all.some((e) => e.name === profile.name && e.seconds === daily.finishedSec);
      if (!alreadyIn) {
        all.push({
          name: profile.name + ' (вы)',
          city: profile.city,
          date: daily.date,
          seconds: daily.finishedSec,
          mistakes: daily.mistakes,
        });
      }
    }
    all.sort((a, b) => {
      const ha = a.hintsUsed ?? 0;
      const hb = b.hintsUsed ?? 0;
      if (ha !== hb) return ha - hb;
      return a.seconds - b.seconds;
    });
    return cityOnly ? all.filter((e) => e.city === profile.city) : all;
  }, [server, daily, profile.name, profile.city, cityOnly]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-sm">🏆 Daily Top</h3>
          <p className="text-[11px] text-black/50 dark:text-white/50 mt-0.5">
            Лучшие игроки сегодня по времени Daily Challenge.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCityOnly((v) => !v)}
          className="text-[10px] px-2 py-1 rounded-md bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20"
        >
          {cityOnly ? `${profile.city}` : 'Мир'}
        </button>
      </div>

      {entries.length === 0 && (
        <p className="text-xs text-black/40 dark:text-white/40 text-center py-4">
          {server === null ? 'Сервер недоступен.' : 'Нет результатов за сегодня.'}
        </p>
      )}

      <div className="space-y-1">
        {entries.slice(0, 12).map((e, i) => {
          const isMe = e.name.endsWith('(вы)');
          const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null;
          return (
            <div
              key={i}
              className={`flex items-center justify-between gap-2 text-xs rounded-lg px-2.5 py-2 ${
                isMe
                  ? 'bg-[#4f46e5]/10 dark:bg-[#4f46e5]/20 font-semibold ring-1 ring-[#4f46e5]/30'
                  : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 text-center text-black/40 dark:text-white/40">
                  {medal ?? i + 1}
                </span>
                <span className="truncate">{e.name}</span>
                <span className="text-[10px] text-black/40 dark:text-white/40 truncate">
                  · {e.city}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {e.mistakes > 0 && (
                  <span className="text-[10px] text-black/40 dark:text-white/40">
                    {e.mistakes}❌
                  </span>
                )}
                {(e.hintsUsed ?? 0) > 0 && (
                  <span className="text-[10px] text-amber-500/70" title="использованы подсказки">
                    {e.hintsUsed}💡
                  </span>
                )}
                <span className="font-mono font-semibold text-xs">{fmt(e.seconds)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-black/40 dark:text-white/40 leading-relaxed pt-1 border-t border-black/5 dark:border-white/10">
        {server === null
          ? 'Сервер недоступен.'
          : 'Только реальные зарегистрированные игроки. Pro: онлайн-турниры.'}
      </p>
    </div>
  );
}
