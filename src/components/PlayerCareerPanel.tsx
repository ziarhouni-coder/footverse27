import React, { useMemo, useState } from 'react';
import {
  Play,
  FastForward,
  RotateCcw,
  Trophy,
  ArrowUpCircle,
  Globe,
  Newspaper,
  Calendar,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { BotDifficulty, CupMatch, MatchSettings, PlayerCareerSave, PlayerProfile, Position, StadiumId } from '../shared/types';
import { getTeamById } from '../shared/teamsData';
import { getTeamSizeForStadium, simulateQuickMatchResult } from '../shared/pitchPhysics';
import {
  acceptPlayerCareerOffer,
  applyPlayerCareerCupMatchResult,
  applyPlayerCareerMatchResult,
  clearPlayerCareer,
  createPlayerCareerSave,
  ensurePlayerCareerWorld,
  getDivisionName,
  isWorldCupSeason,
  sortStandings,
  startNextPlayerCareerSeason,
  upgradePlayerCareerStat,
} from '../game/storage';
import { findNextUserCupMatch } from '../game/careerWorld';
import { TeamCrest } from './TeamCrest';
import { TeamPickerModal } from './TeamPicker';
import { CupBracketSection, DivisionTableCard, InjuryBadge, NewsAndAwardsSection, SimResultInfo, SimulatedResultCard } from './CareerWidgets';

interface PlayerCareerPanelProps {
  save: PlayerCareerSave | null;
  onUpdate: (next: PlayerCareerSave | null) => void;
  onPlayFixture: (opts: {
    fixtureId: string;
    homeTeamId: string;
    awayTeamId: string;
    label: string;
    settings: MatchSettings;
    homeLineup?: PlayerProfile[];
    awayLineup?: PlayerProfile[];
    userSide: 'home' | 'away';
    competition?: 'league' | 'champions_league' | 'world_cup';
    cupMatchId?: string;
  }) => void;
}

const NATIONALITIES = [
  'Spain', 'France', 'Argentina', 'England', 'Brazil', 'Portugal', 'Germany', 'Netherlands',
  'Italy', 'Morocco', 'Croatia', 'Japan', 'Belgium', 'Uruguay', 'Colombia', 'USA',
  'Mexico', 'Switzerland', 'Senegal', 'Denmark',
];

export const PlayerCareerPanel: React.FC<PlayerCareerPanelProps> = ({ save: rawSave, onUpdate, onPlayFixture }) => {
  const save = useMemo(() => (rawSave ? ensurePlayerCareerWorld(rawSave) : null), [rawSave]);

  const [tab, setTab] = useState<'hub' | 'leagues' | 'cups' | 'news'>('hub');
  const [name, setName] = useState('Mateo Silva');
  const [nationality, setNationality] = useState('Spain');
  const [position, setPosition] = useState<Position>('FWD');
  const [clubId, setClubId] = useState('benfica');
  const [difficulty, setDifficulty] = useState<BotDifficulty>('pro');
  const [stadiumId, setStadiumId] = useState<StadiumId>('big');
  const [matchMinutes, setMatchMinutes] = useState(3);
  const [showPicker, setShowPicker] = useState(false);
  const [lastSimResult, setLastSimResult] = useState<SimResultInfo | null>(null);
  const [selectedComp, setSelectedComp] = useState<'league' | 'champions_league' | 'world_cup' | null>(null);

  const handleCreate = () => {
    const created = createPlayerCareerSave({
      playerName: name,
      nationality,
      position,
      clubId,
      difficulty,
      stadiumId,
      matchMinutes,
    });
    onUpdate(created);
  };

  if (!save) {
    const chosen = getTeamById(clubId);
    return (
      <div className="bg-[#141B23] border border-white/10 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Create Your Footballer</h2>
            <p className="text-xs text-slate-400 mt-1">
              Earn realistic transfer offers during the window, compete across 11 European leagues, chase the 16-club Champions League, 20-nation World Cup & Ballon d'Or!
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Player Name</label>
            <input
              type="text"
              value={name}
              maxLength={22}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#0E141B] border border-white/10 focus:border-[#1DB954] rounded-lg text-sm text-white outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Nationality</label>
              <select
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#0E141B] border border-white/10 rounded-lg text-xs text-white outline-none"
              >
                {NATIONALITIES.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Position</label>
              <div className="grid grid-cols-4 gap-1">
                {(['FWD', 'MID', 'DEF', 'GK'] as Position[]).map((pos) => (
                  <button
                    key={pos}
                    onClick={() => setPosition(pos)}
                    className={`py-2 rounded-md text-xs font-bold border transition cursor-pointer ${
                      position === pos
                        ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                        : 'bg-[#0E141B] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Starting Club</label>
            <button
              onClick={() => setShowPicker(true)}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#0E141B] border border-white/10 hover:border-[#1DB954] transition cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <TeamCrest team={chosen} size={38} />
                <div className="text-left min-w-0">
                  <div className="text-sm font-bold text-white truncate">{chosen.name}</div>
                  <div className="text-xs text-slate-400">{chosen.rating} OVR · €{chosen.budgetMillions}M Budget</div>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#1DB954]">Change</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as BotDifficulty)}
              className="px-2.5 py-2 bg-[#0E141B] border border-white/10 rounded-lg text-xs text-white outline-none"
            >
              <option value="amateur">Amateur</option>
              <option value="pro">Pro</option>
              <option value="world_class">World Class</option>
              <option value="legendary">Legendary</option>
            </select>
            <select
              value={stadiumId}
              onChange={(e) => setStadiumId(e.target.value as StadiumId)}
              className="px-2.5 py-2 bg-[#0E141B] border border-white/10 rounded-lg text-xs text-white outline-none"
            >
              <option value="classic">Classic (2v2)</option>
              <option value="big">Big Stadium (4v4)</option>
              <option value="grand">Grand Arena (5v5)</option>
              <option value="rounded">Rounded (2v2)</option>
              <option value="world_cup">World Cup (4v4)</option>
            </select>
            <select
              value={matchMinutes}
              onChange={(e) => setMatchMinutes(Number(e.target.value))}
              className="px-2.5 py-2 bg-[#0E141B] border border-white/10 rounded-lg text-xs text-white outline-none"
            >
              <option value={2}>2 min</option>
              <option value={3}>3 min</option>
              <option value={4}>4 min</option>
            </select>
          </div>
          <button
            onClick={handleCreate}
            className="w-full py-3 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-display font-bold text-xl rounded-lg transition cursor-pointer"
          >
            Start Player Career
          </button>
        </div>

        {showPicker && (
          <TeamPickerModal
            title="Choose Starting Club"
            selectedId={clubId}
            filterMode="clubs"
            onSelect={setClubId}
            onClose={() => setShowPicker(false)}
          />
        )}
      </div>
    );
  }

  const club = getTeamById(save.clubId);
  const divName = getDivisionName(save.division);
  const standings = sortStandings(save.divisions[save.division].standings);
  const myPos = standings.findIndex((r) => r.teamId === save.clubId) + 1;
  const nextFixture = save.divisions[save.division].fixtures.find(
    (f) => !f.played && (f.homeTeamId === save.clubId || f.awayTeamId === save.clubId)
  );
  const nextUclMatch = findNextUserCupMatch(save.championsLeague);
  const nextWcMatch = findNextUserCupMatch(save.worldCup);
  const userSide: 'home' | 'away' = nextFixture?.homeTeamId === save.clubId ? 'home' : 'away';

  const customPro: PlayerProfile = {
    id: `pro_${save.id}`,
    name: save.playerName,
    shortName: save.playerName.split(' ').slice(-1)[0] || save.playerName,
    number: 10,
    position: save.position,
    rating: save.rating,
    pace: save.pace,
    shooting: save.shooting,
    passing: save.passing,
    defending: save.defending,
    nationality: save.nationality,
    valueMillions: Math.max(10, (save.rating - 60) * 3),
    age: save.age,
  };

  const handlePlay = () => {
    if (!nextFixture || save.injuryWeeks > 0) return;
    const oppId = userSide === 'home' ? nextFixture.awayTeamId : nextFixture.homeTeamId;
    const opp = getTeamById(oppId);
    const mates = (save.worldClubs[save.clubId]?.squad ?? club.squad).slice().sort((a, b) => b.rating - a.rating).slice(0, 4);
    const myLineup = [customPro, ...mates];
    const oppLineup = (save.worldClubs[oppId]?.squad ?? opp.squad).slice().sort((a, b) => b.rating - a.rating).slice(0, 5);
    const teamSize = getTeamSizeForStadium(save.stadiumId);
    onPlayFixture({
      fixtureId: nextFixture.id,
      homeTeamId: nextFixture.homeTeamId,
      awayTeamId: nextFixture.awayTeamId,
      label: `Player Career · ${divName} MD ${nextFixture.matchday}`,
      userSide,
      competition: 'league',
      homeLineup: userSide === 'home' ? myLineup : oppLineup,
      awayLineup: userSide === 'away' ? myLineup : oppLineup,
      settings: {
        stadiumId: save.stadiumId,
        themeId: 'night_stadium',
        teamSize,
        timeLimitSeconds: save.matchMinutes * 60,
        scoreLimit: 0,
        difficulty: save.difficulty,
        extraTimeGoldenGoal: false,
      },
    });
  };

  const handleSim = () => {
    if (!nextFixture) return;
    const sim = simulateQuickMatchResult(nextFixture.homeTeamId, nextFixture.awayTeamId, true);
    const mySideGoals = userSide === 'home' ? sim.homeScore : sim.awayScore;
    const goalsList =
      save.injuryWeeks > 0
        ? []
        : Array.from({ length: mySideGoals }, (_, idx) => ({
            minute: 1 + idx,
            seconds: 30,
            side: userSide,
            scorerName: idx === 0 ? save.playerName : club.squad[idx % club.squad.length]?.name ?? save.playerName,
            scorerShortName: customPro.shortName,
            ownGoal: false,
          }));
    const updated = applyPlayerCareerMatchResult(save, nextFixture.id, {
      homeTeamId: nextFixture.homeTeamId,
      awayTeamId: nextFixture.awayTeamId,
      homeScore: sim.homeScore,
      awayScore: sim.awayScore,
      durationSeconds: save.matchMinutes * 60,
      endedByGoldenGoal: false,
      stats: {
        homePossessionTicks: 50,
        awayPossessionTicks: 50,
        homeShots: 5,
        awayShots: 4,
        homePasses: 12,
        awayPasses: 10,
        goals: goalsList,
      },
    });
    const gDiff = updated.seasonGoals - save.seasonGoals;
    const aDiff = updated.seasonAssists - save.seasonAssists;
    const note = save.injuryWeeks > 0
      ? 'Rested (injured)'
      : gDiff > 0 || aDiff > 0
        ? `You: ${gDiff}G / ${aDiff}A`
        : undefined;
    setLastSimResult({
      label: `${divName} · Matchday ${nextFixture.matchday}`,
      competition: 'league',
      homeTeamId: nextFixture.homeTeamId,
      awayTeamId: nextFixture.awayTeamId,
      homeScore: sim.homeScore,
      awayScore: sim.awayScore,
      userSide,
      note,
    });
    onUpdate(updated);
  };

  const handlePlayCup = (cupType: 'champions_league' | 'world_cup', m: CupMatch) => {
    if (!m.homeTeamId || !m.awayTeamId) return;
    const targetId = cupType === 'world_cup' ? save.nationalTeamId : save.clubId;
    const side: 'home' | 'away' = m.homeTeamId === targetId ? 'home' : 'away';
    const oppId = side === 'home' ? m.awayTeamId : m.homeTeamId;
    const myPool = getTeamById(targetId ?? save.clubId).squad.slice(0, 4);
    const myLineup = [customPro, ...myPool];
    const oppLineup = getTeamById(oppId).squad.slice(0, 5);
    const teamSize = getTeamSizeForStadium(cupType === 'world_cup' ? 'world_cup' : save.stadiumId);
    onPlayFixture({
      fixtureId: m.id,
      cupMatchId: m.id,
      competition: cupType,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      label: `${cupType === 'world_cup' ? 'World Cup' : 'Champions League'} · ${m.label}`,
      userSide: side,
      homeLineup: side === 'home' ? myLineup : oppLineup,
      awayLineup: side === 'away' ? myLineup : oppLineup,
      settings: {
        stadiumId: cupType === 'world_cup' ? 'world_cup' : save.stadiumId,
        themeId: cupType === 'world_cup' ? 'world_cup_sun' : 'night_stadium',
        teamSize,
        timeLimitSeconds: save.matchMinutes * 60,
        scoreLimit: 0,
        difficulty: save.difficulty,
        extraTimeGoldenGoal: m.round >= 1,
        penaltiesAfterExtraTime: m.round >= 1,
      },
    });
  };

  const handleSimCup = (cupType: 'champions_league' | 'world_cup', m: CupMatch) => {
    if (!m.homeTeamId || !m.awayTeamId) return;
    const sim = simulateQuickMatchResult(m.homeTeamId, m.awayTeamId, m.round === -1);
    let hs = sim.homeScore;
    let as = sim.awayScore;
    if (m.round >= 1 && hs === as) {
      if (Math.random() < 0.5) hs += 1;
      else as += 1;
    }
    const updated = applyPlayerCareerCupMatchResult(save, cupType, m.id, {
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeScore: hs,
      awayScore: as,
      durationSeconds: save.matchMinutes * 60,
      endedByGoldenGoal: false,
      stats: { homePossessionTicks: 50, awayPossessionTicks: 50, homeShots: 4, awayShots: 4, homePasses: 10, awayPasses: 10, goals: [] },
    });
    const cupUpdated = cupType === 'champions_league' ? updated.championsLeague : updated.worldCup;
    const applied = cupUpdated?.matches.find((x) => x.id === m.id);
    const targetId = cupType === 'world_cup' ? save.nationalTeamId : save.clubId;
    const side: 'home' | 'away' = m.homeTeamId === targetId ? 'home' : 'away';
    setLastSimResult({
      label: `${cupType === 'world_cup' ? 'World Cup' : 'Champions League'} · ${m.label}`,
      competition: cupType,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeScore: applied?.homeScore ?? hs,
      awayScore: applied?.awayScore ?? as,
      userSide: side,
    });
    onUpdate(updated);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#1DB954]/15 border border-[#1DB954]/40 flex flex-col items-center justify-center shrink-0">
            <span className="font-display font-black text-2xl text-[#3BE477] leading-none">{save.rating}</span>
            <span className="text-[10px] font-bold text-white/70">{save.position}</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <TeamCrest team={club} size={22} />
              <span className="text-xs text-slate-400">
                {club.name} ({divName}) · {save.seasonLabel} · Age {save.age} · {save.nationality}
                {isWorldCupSeason(save.seasonNumber) ? ' · 🌍 World Cup Year!' : ''}
              </span>
              <InjuryBadge weeks={save.injuryWeeks} name={save.injuryName} />
            </div>
            <h2 className="font-display text-3xl font-bold text-white mt-0.5">{save.playerName}</h2>
          </div>
        </div>
        <div className="flex items-center gap-5 tabular-nums">
          <Metric label={divName} value={`#${myPos || '-'}`} />
          <Metric label="Season G" value={String(save.seasonGoals)} />
          <Metric label="Career G" value={String(save.goals)} />
          <Metric label="Assists" value={String(save.assists)} />
          <button
            onClick={() => {
              clearPlayerCareer();
              onUpdate(null);
            }}
            title="New Player Career"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1 pb-2 border-b border-white/5 overflow-x-auto">
        {([
          { id: 'hub', label: 'Career Hub', icon: Calendar },
          { id: 'leagues', label: 'Leagues (11)', icon: Trophy },
          { id: 'cups', label: save.worldCup ? 'UCL & World Cup' : 'Champions League', icon: Globe },
          { id: 'news', label: 'News & Ballon d\'Or', icon: Newspaper },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id ? 'bg-[#1DB954] text-[#052E16]' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'hub' && (() => {
        type UpcomingItem = {
          comp: 'league' | 'champions_league' | 'world_cup';
          tabLabel: string;
          label: string;
          homeTeamId: string;
          awayTeamId: string;
          accent: string;
          cupMatch?: CupMatch;
        };
        const upcoming: UpcomingItem[] = [];
        if (nextWcMatch && nextWcMatch.homeTeamId && nextWcMatch.awayTeamId) {
          upcoming.push({
            comp: 'world_cup',
            tabLabel: 'World Cup',
            label: `${save.worldCup?.name ?? 'World Cup'} · ${nextWcMatch.label}`,
            homeTeamId: nextWcMatch.homeTeamId,
            awayTeamId: nextWcMatch.awayTeamId,
            accent: 'text-sky-300',
            cupMatch: nextWcMatch,
          });
        }
        if (nextUclMatch && nextUclMatch.homeTeamId && nextUclMatch.awayTeamId) {
          upcoming.push({
            comp: 'champions_league',
            tabLabel: 'UCL',
            label: `Champions League · ${nextUclMatch.label}`,
            homeTeamId: nextUclMatch.homeTeamId,
            awayTeamId: nextUclMatch.awayTeamId,
            accent: 'text-amber-300',
            cupMatch: nextUclMatch,
          });
        }
        if (nextFixture) {
          upcoming.push({
            comp: 'league',
            tabLabel: divName,
            label: `${divName} · Matchday ${nextFixture.matchday} of ${save.totalMatchdays}`,
            homeTeamId: nextFixture.homeTeamId,
            awayTeamId: nextFixture.awayTeamId,
            accent: 'text-[#1DB954]',
          });
        }
        const activeMatch = upcoming.find((u) => u.comp === selectedComp) ?? upcoming[0] ?? null;

        const playActive = () => {
          if (!activeMatch) return;
          if (activeMatch.comp === 'league') handlePlay();
          else if (activeMatch.cupMatch) handlePlayCup(activeMatch.comp, activeMatch.cupMatch);
        };
        const simActive = () => {
          if (!activeMatch) return;
          if (activeMatch.comp === 'league') handleSim();
          else if (activeMatch.cupMatch) handleSimCup(activeMatch.comp, activeMatch.cupMatch);
        };

        return (
        <div className="space-y-5">
          {lastSimResult && (
            <SimulatedResultCard result={lastSimResult} onDismiss={() => setLastSimResult(null)} />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6">
            {/* Unified Main Match Card (ALL competitions) / Transfer Window */}
            <div className="bg-[#141B23] border border-white/10 rounded-xl p-6">
              {activeMatch && (save.phase !== 'transfer_window' || activeMatch.comp !== 'league') ? (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className={`text-xs font-semibold flex items-center gap-1.5 ${activeMatch.accent}`}>
                      {activeMatch.comp === 'world_cup' ? (
                        <Globe className="w-3.5 h-3.5" />
                      ) : activeMatch.comp === 'champions_league' ? (
                        <Trophy className="w-3.5 h-3.5" />
                      ) : null}
                      {activeMatch.label}
                    </div>
                    {upcoming.length > 1 && (
                      <div className="flex items-center gap-1 bg-[#0E141B] p-1 rounded-lg border border-white/10">
                        {upcoming.map((u) => (
                          <button
                            key={u.comp}
                            onClick={() => setSelectedComp(u.comp)}
                            className={`px-2.5 py-1 rounded text-[10px] font-bold transition cursor-pointer ${
                              u.comp === activeMatch.comp
                                ? 'bg-[#1DB954] text-[#052E16]'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {u.tabLabel}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-around">
                    <div className="flex flex-col items-center gap-2">
                      <TeamCrest team={getTeamById(activeMatch.homeTeamId)} size={56} />
                      <span className="font-display text-lg font-bold text-white">{getTeamById(activeMatch.homeTeamId).shortName}</span>
                    </div>
                    <span className="font-display text-2xl text-slate-500">VS</span>
                    <div className="flex flex-col items-center gap-2">
                      <TeamCrest team={getTeamById(activeMatch.awayTeamId)} size={56} />
                      <span className="font-display text-lg font-bold text-white">{getTeamById(activeMatch.awayTeamId).shortName}</span>
                    </div>
                  </div>
                  {save.injuryWeeks > 0 ? (
                    <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-400/35 text-center space-y-3">
                      <ShieldAlert className="w-7 h-7 text-rose-300 mx-auto" />
                      <div className="text-xs text-rose-200 font-semibold">
                        Injured: {save.injuryName} ({save.injuryWeeks} {save.injuryWeeks === 1 ? 'matchday' : 'matchdays'} left)
                      </div>
                      <button
                        onClick={simActive}
                        className="px-5 py-2 bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs rounded-lg cursor-pointer"
                      >
                        Rest & Advance Match
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={playActive}
                        className="flex-1 py-3 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-display font-bold text-lg rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Play Match
                      </button>
                      <button
                        onClick={simActive}
                        className="px-5 py-3 bg-white/10 hover:bg-white/15 text-white font-semibold text-sm rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <FastForward className="w-4 h-4" />
                        Simulate
                      </button>
                    </div>
                  )}
                </div>
              ) : save.phase === 'transfer_window' ? (
                <div className="space-y-5">
                  <div className="text-center">
                    <Trophy className="w-11 h-11 text-amber-400 mx-auto" />
                    <h3 className="font-display text-3xl font-bold text-white mt-2">
                      Season {save.seasonLabel} Complete · Transfer Window
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Finished #{myPos} in {divName} ({save.seasonGoals}G / {save.seasonAssists}A). You can only sign with clubs that sent you an official offer below!
                    </p>
                  </div>

                  {/* Realistic Incoming Transfer Offers */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Official Incoming Offers ({save.transferOffers.length})
                    </div>
                    {save.transferOffers.length === 0 ? (
                      <p className="text-xs text-slate-500 p-4 bg-[#0E141B] rounded-lg border border-white/5 text-center">
                        No formal bids arrived this window. Keep scoring to attract top clubs next season!
                      </p>
                    ) : (
                      save.transferOffers.map((offer) => {
                        const t = getTeamById(offer.clubId);
                        return (
                          <div key={offer.id} className="p-3.5 rounded-xl bg-[#0E141B] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <TeamCrest team={t} size={36} />
                              <div className="min-w-0">
                                <div className="font-bold text-white text-sm truncate">
                                  {t.name}{' '}
                                  <span className="text-[11px] font-normal text-slate-400">({getDivisionName(offer.division)})</span>
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  Role: <strong className="text-[#3BE477]">{offer.role}</strong> · €{offer.feeMillions}M fee · €{offer.salaryK}K/wk
                                </div>
                                <div className="text-[11px] text-slate-500 italic">{offer.reason}</div>
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setLastSimResult(null);
                                onUpdate(acceptPlayerCareerOffer(save, offer.id));
                              }}
                              className="px-4 py-2 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold rounded-lg shrink-0 cursor-pointer"
                            >
                              Accept Offer
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setLastSimResult(null);
                      onUpdate(startNextPlayerCareerSeason(save));
                    }}
                    className="w-full py-2.5 bg-white/10 hover:bg-white/15 text-white font-semibold text-sm rounded-lg cursor-pointer"
                  >
                    Stay at {club.shortName} & Start Next Season
                  </button>
                </div>
              ) : null}
            </div>

            {/* Attributes + Contract Status */}
            <div className="space-y-4">
              <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-white">Attributes</h3>
                  <span className="text-xs font-bold text-[#3BE477] tabular-nums">{save.skillPoints} Skill Points</span>
                </div>
                <div className="space-y-2.5">
                  {(['pace', 'shooting', 'passing', 'defending'] as const).map((stat) => (
                    <div key={stat} className="flex items-center justify-between gap-3">
                      <span className="text-xs uppercase tracking-wider text-slate-400 w-24">{stat}</span>
                      <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-[#1DB954]" style={{ width: `${save[stat]}%` }} />
                      </div>
                      <span className="font-mono text-xs font-bold text-white w-7 text-right tabular-nums">{save[stat]}</span>
                      <button
                        disabled={save.skillPoints <= 0 || save[stat] >= 99}
                        onClick={() => onUpdate(upgradePlayerCareerStat(save, stat))}
                        className={`p-1 rounded transition ${
                          save.skillPoints > 0 && save[stat] < 99
                            ? 'text-[#3BE477] hover:bg-[#1DB954]/20 cursor-pointer'
                            : 'text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <ArrowUpCircle className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#141B23] border border-white/10 rounded-xl p-4 space-y-1.5 text-xs">
                <div className="font-bold text-slate-300 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#1DB954]" /> Transfer Status
                </div>
                <p className="text-slate-400 leading-relaxed">
                  {save.phase === 'transfer_window'
                    ? 'Window open! Review your incoming offers to move clubs.'
                    : `Locked under contract with ${club.shortName} until the end of ${save.seasonLabel}. Strong performances attract realistic offers in the transfer window.`}
                </p>
              </div>
            </div>
          </div>

          {save.history.length > 0 && (
            <div className="bg-[#141B23] border border-white/10 rounded-xl p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Career History</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-slate-400 border-b border-white/10">
                    <tr>
                      <th className="py-2 text-left">Season</th>
                      <th className="py-2 text-left">Club</th>
                      <th className="py-2 text-right">OVR</th>
                      <th className="py-2 text-right">Apps</th>
                      <th className="py-2 text-right">Goals</th>
                      <th className="py-2 text-right">Assists</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                    {save.history.map((h, i) => (
                      <tr key={i}>
                        <td className="py-2 text-slate-300">{h.season}</td>
                        <td className="py-2 font-sans text-white">{getTeamById(h.clubId).name}</td>
                        <td className="py-2 text-right text-[#3BE477]">{h.rating}</td>
                        <td className="py-2 text-right">{h.apps}</td>
                        <td className="py-2 text-right">{h.goals}</td>
                        <td className="py-2 text-right">{h.assists}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
        );
      })()}

      {tab === 'leagues' && (
        <DivisionTableCard divisions={save.divisions} initialDivision={save.division} userClubId={save.clubId} />
      )}

      {tab === 'cups' && (
        <div className="space-y-6">
          {lastSimResult && (
            <SimulatedResultCard result={lastSimResult} onDismiss={() => setLastSimResult(null)} />
          )}
          {save.championsLeague && (
            <CupBracketSection
              cup={save.championsLeague}
              onPlayCupMatch={(m) => handlePlayCup('champions_league', m)}
              onSimCupMatch={(m) => handleSimCup('champions_league', m)}
            />
          )}
          {save.worldCup ? (
            <CupBracketSection
              cup={save.worldCup}
              onPlayCupMatch={(m) => handlePlayCup('world_cup', m)}
              onSimCupMatch={(m) => handleSimCup('world_cup', m)}
            />
          ) : (
            <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 flex items-center gap-3 text-xs text-slate-400">
              <Globe className="w-5 h-5 text-sky-400/60 shrink-0" />
              <span>Next World Cup (20 top FIFA national teams, 4 groups of 5) is in Season {Math.ceil(save.seasonNumber / 4) * 4}.</span>
            </div>
          )}
        </div>
      )}

      {tab === 'news' && (
        <NewsAndAwardsSection
          news={save.news}
          ballonDorHistory={save.ballonDorHistory}
          trophies={save.awards.map((a) => ({ label: a }))}
        />
      )}
    </div>
  );
};

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-right">
      <div className="text-[10px] uppercase tracking-wider text-slate-400">{label}</div>
      <div className="font-display text-2xl font-bold text-white leading-tight">{value}</div>
    </div>
  );
}
