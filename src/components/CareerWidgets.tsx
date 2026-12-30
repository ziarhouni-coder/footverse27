import React, { useState } from 'react';
import { Award, FastForward, Flame, Globe, Newspaper, Play, ShieldAlert, Sparkles, Star, Trophy, TrendingDown, TrendingUp, X } from 'lucide-react';
import type { BallonDorResult, CupMatch, CupTournament, DivisionId, DivisionState, NewsCategory, NewsItem } from '../shared/types';
import { getTeamById } from '../shared/teamsData';
import { DIVISION_META, DIVISION_ORDER, sortStandings, UCL_PRIZES } from '../game/careerWorld';
import { TeamCrest } from './TeamCrest';

export const DivisionTableCard: React.FC<{
  divisions: Record<DivisionId, DivisionState>;
  initialDivision: DivisionId;
  userClubId: string;
}> = ({ divisions, initialDivision, userClubId }) => {
  const safeInit = divisions[initialDivision] ? initialDivision : DIVISION_ORDER[0];
  const [activeDiv, setActiveDiv] = useState<DivisionId>(safeInit);
  const divState = divisions[activeDiv] ?? divisions[DIVISION_ORDER[0]];
  const standings = sortStandings(divState.standings);
  const meta = DIVISION_META[activeDiv];

  const top5 = DIVISION_ORDER.filter((d) => DIVISION_META[d].tier === 'top5' && divisions[d]);
  const others = DIVISION_ORDER.filter((d) => DIVISION_META[d].tier === 'other' && divisions[d]);

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">Top 5 (8 Clubs):</span>
          {top5.map((d) => {
            const isActive = activeDiv === d;
            const hasUser = divisions[d].standings.some((r) => r.teamId === userClubId);
            return (
              <button
                key={d}
                onClick={() => setActiveDiv(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                    : 'bg-[#141B23] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {DIVISION_META[d].name}
                {hasUser && <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-[#052E16]' : 'bg-[#1DB954]'}`} />}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">Europe (4 Clubs):</span>
            {others.map((d) => {
              const isActive = activeDiv === d;
              const hasUser = divisions[d].standings.some((r) => r.teamId === userClubId);
              return (
                <button
                  key={d}
                  onClick={() => setActiveDiv(d)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                      : 'bg-[#141B23] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {DIVISION_META[d].shortName} · {DIVISION_META[d].country}
                  {hasUser && <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-[#052E16]' : 'bg-[#1DB954]'}`} />}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400">{meta.desc}</p>
        </div>
      </div>

      <div className="bg-[#141B23] border border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-white/10 text-xs text-slate-400">
            <tr>
              <th className="py-3 px-4 text-left font-medium">#</th>
              <th className="py-3 px-4 text-left font-medium">Club</th>
              <th className="py-3 px-2.5 text-left font-medium">Zone</th>
              <th className="py-3 px-3 text-right font-medium">P</th>
              <th className="py-3 px-3 text-right font-medium">W</th>
              <th className="py-3 px-3 text-right font-medium">D</th>
              <th className="py-3 px-3 text-right font-medium">L</th>
              <th className="py-3 px-3 text-right font-medium">GD</th>
              <th className="py-3 px-4 text-right font-medium">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 font-mono tabular-nums">
            {standings.map((row, idx) => {
              const t = getTeamById(row.teamId);
              const isMe = row.teamId === userClubId;
              const gd = row.gf - row.ga;
              const ucl = idx < meta.uclSpots;
              return (
                <tr key={row.teamId} className={isMe ? 'bg-[#1DB954]/10' : 'hover:bg-white/[0.02]'}>
                  <td className="py-3 px-4 text-slate-400 font-bold">{idx + 1}</td>
                  <td className="py-3 px-4 font-sans">
                    <div className="flex items-center gap-2.5">
                      <TeamCrest team={t} size={22} />
                      <span className={isMe ? 'text-white font-semibold' : 'text-slate-200'}>{t.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-2.5 font-sans">
                    {ucl && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                        <Star className="w-3 h-3 fill-current" /> UCL
                      </span>
                    )}
                    {!ucl && idx === 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-300">
                        <TrendingUp className="w-3 h-3" /> 1ST
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right text-slate-300">{row.played}</td>
                  <td className="py-3 px-3 text-right text-slate-300">{row.won}</td>
                  <td className="py-3 px-3 text-right text-slate-300">{row.drawn}</td>
                  <td className="py-3 px-3 text-right text-slate-300">{row.lost}</td>
                  <td className="py-3 px-3 text-right text-slate-300">{gd > 0 ? `+${gd}` : gd}</td>
                  <td className="py-3 px-4 text-right text-white font-bold">{row.pts}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-4 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-current" /> Top 2 (Top 5 leagues) & Champions (6 European leagues) qualify for the 16-club Champions League</span>
        <span className="inline-flex items-center gap-1"><TrendingDown className="w-3.5 h-3.5 text-slate-500" /> Every club plays inside its own country league (64 clubs · 11 leagues)</span>
      </div>
    </div>
  );
};

export const CupBracketSection: React.FC<{
  cup: CupTournament;
  onPlayCupMatch?: (match: CupMatch) => void;
  onSimCupMatch?: (match: CupMatch) => void;
}> = ({ cup, onPlayCupMatch, onSimCupMatch }) => {
  const isWc = cup.type === 'world_cup';
  const groupCount = cup.groups?.length ?? 0;
  const isFourGroups = groupCount === 4;
  const hasGroups = Boolean(cup.groups && (groupCount === 3 || groupCount === 4));
  const groupMatches = cup.matches.filter((m) => m.round === -1);
  const userGroupMatch = groupMatches
    .filter((m) => !m.played && cup.userTeamId && (m.homeTeamId === cup.userTeamId || m.awayTeamId === cup.userTeamId))
    .sort((a, b) => (a.matchday ?? 0) - (b.matchday ?? 0))[0];

  const koRounds: Array<{ round: number; label: string }> = [
    ...(cup.matches.some((m) => m.round === 0) ? [{ round: 0, label: isWc ? 'Round of 16' : 'Play-In' }] : []),
    { round: 1, label: 'Quarter-Finals' },
    { round: 2, label: 'Semi-Finals' },
    { round: 3, label: 'Final' },
  ];

  const qualifiedThirdIds = new Set(
    (cup.thirdPlaceRanking ?? []).filter((t) => t.qualified).map((t) => t.teamId)
  );

  return (
    <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          {isWc ? <Globe className="w-5 h-5 text-sky-400" /> : <Trophy className="w-5 h-5 text-amber-400" />}
          <div>
            <h3 className="font-display text-2xl font-bold text-white leading-none">{cup.name}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {cup.seasonLabel} ·{' '}
              {isFourGroups
                ? isWc
                  ? '4 Groups of 5 (20 Nations) · Top 2 → Quarter-Finals'
                  : '4 Groups of 4 (16 Clubs) · Top 2 → Quarter-Finals'
                : '3 Groups of 4 · Top 2 + 2 Best 3rds → Quarter-Finals'}
              {!isWc ? ` · Group Win €${UCL_PRIZES.groupWin}M · QF €${UCL_PRIZES.qfWin}M · SF €${UCL_PRIZES.sfWin}M · Champ €${UCL_PRIZES.champion}M` : ''}
            </p>
          </div>
        </div>
        {cup.completed && cup.championTeamId && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-xs font-bold text-amber-200">
            <Trophy className="w-3.5 h-3.5" />
            Winner: {getTeamById(cup.championTeamId).shortName}
          </div>
        )}
      </div>

      {/* Group Stage Tables */}
      {hasGroups && cup.groups && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Group Stage {cup.stage === 'knockout' ? '· Complete' : '· Live Standings'}
            </span>
            {userGroupMatch && onPlayCupMatch && (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[11px] text-slate-300">
                  Next: <strong>{getTeamById(userGroupMatch.homeTeamId!).shortName}</strong> vs{' '}
                  <strong>{getTeamById(userGroupMatch.awayTeamId!).shortName}</strong> ({userGroupMatch.label})
                </span>
                <button
                  onClick={() => onPlayCupMatch(userGroupMatch)}
                  className="px-3 py-1 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-[11px] font-bold rounded flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" /> Play
                </button>
                {onSimCupMatch && (
                  <button
                    onClick={() => onSimCupMatch(userGroupMatch)}
                    className="px-2.5 py-1 bg-white/10 hover:bg-white/15 text-white text-[11px] rounded flex items-center gap-1 cursor-pointer"
                  >
                    <FastForward className="w-3 h-3" /> Sim
                  </button>
                )}
              </div>
            )}
          </div>

          <div className={`grid grid-cols-1 ${isFourGroups ? 'md:grid-cols-2' : 'lg:grid-cols-3'} gap-3`}>
            {cup.groups.map((grp) => {
              const sorted = sortStandings(grp.standings);
              return (
                <div key={grp.id} className="rounded-lg bg-[#0E141B] border border-white/5 overflow-hidden">
                  <div className="px-3 py-2 border-b border-white/5 flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{grp.name}</span>
                    <span className="text-[10px] text-slate-500">{isFourGroups ? 'Top 2 Qualify' : 'Top 2 + Best 3rds'}</span>
                  </div>
                  <table className="w-full text-[11px]">
                    <thead className="text-slate-500 border-b border-white/5">
                      <tr>
                        <th className="py-1.5 px-2 text-left font-medium">#</th>
                        <th className="py-1.5 px-1 text-left font-medium">Team</th>
                        <th className="py-1.5 px-1.5 text-right font-medium">P</th>
                        <th className="py-1.5 px-1.5 text-right font-medium">GD</th>
                        <th className="py-1.5 px-2 text-right font-medium">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                      {sorted.map((row, idx) => {
                        const t = getTeamById(row.teamId);
                        const isMe = row.teamId === cup.userTeamId;
                        const gd = row.gf - row.ga;
                        const isTop2 = idx < 2;
                        const isQualThird = idx === 2 && qualifiedThirdIds.has(row.teamId);
                        return (
                          <tr key={row.teamId} className={isMe ? 'bg-[#1DB954]/12' : ''}>
                            <td className="py-1.5 px-2">
                              <span
                                className={`font-bold ${
                                  isTop2 ? 'text-emerald-400' : isQualThird ? 'text-amber-300' : 'text-slate-500'
                                }`}
                              >
                                {idx + 1}
                              </span>
                            </td>
                            <td className="py-1.5 px-1 font-sans">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <TeamCrest team={t} size={15} />
                                <span className={`truncate ${isMe ? 'text-white font-bold' : 'text-slate-200'}`}>{t.shortName}</span>
                              </div>
                            </td>
                            <td className="py-1.5 px-1.5 text-right text-slate-400">{row.played}</td>
                            <td className="py-1.5 px-1.5 text-right text-slate-400">{gd > 0 ? `+${gd}` : gd}</td>
                            <td className="py-1.5 px-2 text-right text-white font-bold">{row.pts}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>

          {/* Best 3rd-Place Ranking (only shown for legacy 3-group format) */}
          {!isFourGroups && cup.thirdPlaceRanking && cup.thirdPlaceRanking.length > 0 && (
            <div className="rounded-lg bg-[#0E141B] border border-white/5 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-2">
                Best 3rd-Place Ranking (Top 2 Qualify for Quarter-Finals)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                {cup.thirdPlaceRanking.map((entry, idx) => {
                  const t = getTeamById(entry.teamId);
                  const gd = entry.row.gf - entry.row.ga;
                  return (
                    <div
                      key={entry.teamId}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border ${
                        entry.qualified
                          ? 'bg-amber-500/10 border-amber-400/35 text-amber-100'
                          : 'bg-white/[0.02] border-white/5 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono font-bold">#{idx + 1}</span>
                        <TeamCrest team={t} size={15} />
                        <span className="truncate font-medium">{t.shortName}</span>
                        <span className="text-[10px] opacity-70">(G{entry.groupId})</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono shrink-0">
                        <span>{entry.row.pts}pt</span>
                        <span className="text-[10px] opacity-75">{gd > 0 ? `+${gd}` : gd}</span>
                        <span className={`text-[9px] font-bold ${entry.qualified ? 'text-emerald-300' : 'text-rose-300'}`}>
                          {entry.qualified ? 'Q' : 'OUT'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Knockout Bracket: Quarter-Finals -> Semi-Finals -> Final */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Knockout Stage
        </div>
        <div className={`grid grid-cols-1 md:grid-cols-2 ${koRounds.length === 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'} gap-3`}>
          {koRounds.map(({ round, label }) => {
            const matches = cup.matches.filter((m) => m.round === round);
            return (
              <div key={round} className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  {label}
                </div>
                {matches.map((m) => {
                  const home = m.homeTeamId ? getTeamById(m.homeTeamId) : null;
                  const away = m.awayTeamId ? getTeamById(m.awayTeamId) : null;
                  const isUserMatch = Boolean(
                    cup.userTeamId &&
                      (m.homeTeamId === cup.userTeamId || m.awayTeamId === cup.userTeamId)
                  );
                  const canPlay = isUserMatch && !m.played && home && away && onPlayCupMatch;

                  return (
                    <div
                      key={m.id}
                      className={`rounded-lg border p-2.5 space-y-1.5 text-xs ${
                        isUserMatch ? 'bg-[#1DB954]/10 border-[#1DB954]/45' : 'bg-[#0E141B] border-white/5'
                      }`}
                    >
                      <TeamRow
                        teamName={home?.shortName ?? 'TBD'}
                        teamId={m.homeTeamId}
                        score={m.played ? m.homeScore : undefined}
                        pen={m.homePenScore}
                        winner={m.played && m.winnerId === m.homeTeamId}
                      />
                      <TeamRow
                        teamName={away?.shortName ?? 'TBD'}
                        teamId={m.awayTeamId}
                        score={m.played ? m.awayScore : undefined}
                        pen={m.awayPenScore}
                        winner={m.played && m.winnerId === m.awayTeamId}
                      />
                      {canPlay && (
                        <div className="flex gap-1.5 pt-1.5">
                          <button
                            onClick={() => onPlayCupMatch(m)}
                            className="flex-1 py-1.5 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-bold rounded text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" /> Play
                          </button>
                          {onSimCupMatch && (
                            <button
                              onClick={() => onSimCupMatch(m)}
                              className="px-2.5 py-1.5 bg-white/10 hover:bg-white/15 text-white rounded text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <FastForward className="w-3 h-3" /> Sim
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const TeamRow: React.FC<{
  teamName: string;
  teamId: string | null;
  score?: number;
  pen?: number;
  winner: boolean;
}> = ({ teamName, teamId, score, pen, winner }) => (
  <div className="flex items-center justify-between gap-2">
    <div className="flex items-center gap-1.5 min-w-0">
      {teamId ? <TeamCrest team={getTeamById(teamId)} size={16} /> : <span className="w-4 h-4 rounded-full bg-white/10" />}
      <span className={`truncate ${winner ? 'text-white font-bold' : 'text-slate-300'}`}>{teamName}</span>
    </div>
    {typeof score === 'number' && (
      <span className="font-mono tabular-nums text-[11px] font-bold text-white shrink-0">
        {score}
        {typeof pen === 'number' ? <span className="text-amber-300 ml-0.5">({pen})</span> : null}
      </span>
    )}
  </div>
);

const CATEGORY_BADGES: Record<NewsCategory, { label: string; color: string }> = {
  transfer: { label: 'TRANSFER', color: 'text-emerald-300 bg-emerald-500/15' },
  rumour: { label: 'RUMOUR', color: 'text-violet-300 bg-violet-500/15' },
  injury: { label: 'INJURY', color: 'text-rose-300 bg-rose-500/15' },
  academy: { label: 'ACADEMY', color: 'text-sky-300 bg-sky-500/15' },
  retirement: { label: 'RETIRED', color: 'text-slate-300 bg-white/10' },
  award: { label: 'AWARD', color: 'text-amber-300 bg-amber-500/15' },
  cup: { label: 'CUP', color: 'text-amber-200 bg-amber-500/10' },
  league: { label: 'LEAGUE', color: 'text-teal-300 bg-teal-500/15' },
  match: { label: 'RESULT', color: 'text-white bg-white/10' },
};

export const NewsAndAwardsSection: React.FC<{
  news: NewsItem[];
  ballonDorHistory: BallonDorResult[];
  trophies?: Array<{ label: string; sub?: string }>;
}> = ({ news, ballonDorHistory, trophies }) => {
  const [filter, setFilter] = useState<'all' | NewsCategory>('all');
  const shown = filter === 'all' ? news : news.filter((n) => n.category === filter);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-6">
      {/* Daily News Feed */}
      <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
          <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Newspaper className="w-5 h-5 text-[#1DB954]" />
            Daily News & Rumours
          </h3>
          <div className="flex flex-wrap gap-1">
            {([
              ['all', 'All'],
              ['transfer', 'Transfers'],
              ['rumour', 'Rumours'],
              ['injury', 'Injuries'],
              ['academy', 'Youth'],
              ['award', 'Awards'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  filter === id ? 'bg-[#1DB954] text-[#052E16]' : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
          {shown.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No news stories in this category yet. Play matches to unfold the season!</p>
          ) : (
            shown.map((item) => {
              const badge = CATEGORY_BADGES[item.category] ?? CATEGORY_BADGES.match;
              return (
                <div key={item.id} className="p-3.5 rounded-lg bg-[#0E141B] border border-white/5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${badge.color}`}>
                      {badge.label}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {item.seasonLabel} · Day {item.day}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white leading-snug">{item.headline}</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.body}</p>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Ballon d'Or + Trophies */}
      <div className="space-y-4">
        <div className="bg-[#141B23] border border-amber-400/25 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            Ballon d'Or History
          </h3>
          {ballonDorHistory.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-amber-400/40 mx-auto" />
              <p className="text-xs text-slate-400">
                Awarded at the end of every season based on goals, assists, ratings, and trophies across all 11 European leagues, Champions League & World Cup.
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
              {ballonDorHistory.map((bd) => (
                <div key={bd.seasonLabel} className="rounded-lg bg-[#0E141B] border border-amber-400/20 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-300">{bd.seasonLabel} Ceremony</span>
                    <span className="text-[10px] text-slate-500">Top 5 Finalists</span>
                  </div>
                  {bd.top5.map((entry, idx) => (
                    <div
                      key={entry.playerId}
                      className={`flex items-center justify-between gap-2 text-xs py-1 px-1.5 rounded ${
                        idx === 0 ? 'bg-amber-500/15 text-white font-bold' : entry.isUserPro ? 'bg-[#1DB954]/15 text-[#3BE477]' : 'text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-amber-400 w-4">#{idx + 1}</span>
                        <span className="truncate">{entry.playerName}{entry.isUserPro ? ' (You)' : ''}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono">
                        <span className="text-slate-400">{entry.goals}G/{entry.assists}A</span>
                        <span className="text-amber-300">{entry.score}pt</span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {trophies && (
          <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              Trophy Cabinet ({trophies.length})
            </h4>
            {trophies.length === 0 ? (
              <p className="text-xs text-slate-500">Win divisions, Champions League, or World Cup to fill your cabinet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {trophies.map((tr, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-semibold">
                    <Flame className="w-3 h-3" />
                    {tr.label}
                    {tr.sub ? <span className="text-amber-300/70">({tr.sub})</span> : null}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const InjuryBadge: React.FC<{ weeks?: number; name?: string }> = ({ weeks, name }) => {
  if (!weeks || weeks <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/35 text-rose-200 text-[10px] font-bold">
      <ShieldAlert className="w-2.5 h-2.5" />
      INJ {weeks}w{name ? ` · ${name}` : ''}
    </span>
  );
};

export interface SimResultInfo {
  label: string;
  competition: 'league' | 'champions_league' | 'world_cup';
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  userSide: 'home' | 'away';
  note?: string;
}

export const SimulatedResultCard: React.FC<{
  result: SimResultInfo;
  onDismiss: () => void;
}> = ({ result, onDismiss }) => {
  const home = getTeamById(result.homeTeamId);
  const away = getTeamById(result.awayTeamId);
  const myScore = result.userSide === 'home' ? result.homeScore : result.awayScore;
  const oppScore = result.userSide === 'home' ? result.awayScore : result.homeScore;
  const outcome = myScore > oppScore ? 'WIN' : myScore < oppScore ? 'LOSS' : 'DRAW';

  const tone =
    outcome === 'WIN'
      ? 'bg-emerald-500/12 border-emerald-400/40'
      : outcome === 'DRAW'
        ? 'bg-amber-500/12 border-amber-400/40'
        : 'bg-rose-500/12 border-rose-400/40';

  const badgeTone =
    outcome === 'WIN'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
      : outcome === 'DRAW'
        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
        : 'bg-rose-500/20 text-rose-200 border-rose-400/40';

  return (
    <div className={`rounded-xl border px-4 py-3.5 ${tone} flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-view-in`}>
      <div className="flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`px-2 py-0.5 rounded border text-[10px] font-bold tracking-wider ${badgeTone}`}>
            FT · {outcome}
          </span>
          <span className="text-[11px] font-medium text-slate-300 truncate">{result.label}</span>
          {result.note && <span className="text-[11px] text-slate-400">· {result.note}</span>}
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4">
        <div className="flex items-center gap-3 font-display">
          <div className="flex items-center gap-2">
            <TeamCrest team={home} size={24} />
            <span className={`text-sm font-bold ${result.userSide === 'home' ? 'text-white' : 'text-slate-300'}`}>
              {home.shortName}
            </span>
          </div>
          <div className="px-3 py-1 rounded-lg bg-[#0E141B] border border-white/10 font-mono text-lg font-black text-white tabular-nums tracking-wider">
            {result.homeScore} – {result.awayScore}
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-sm font-bold ${result.userSide === 'away' ? 'text-white' : 'text-slate-300'}`}>
              {away.shortName}
            </span>
            <TeamCrest team={away} size={24} />
          </div>
        </div>
        <button
          onClick={onDismiss}
          title="Dismiss result"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

