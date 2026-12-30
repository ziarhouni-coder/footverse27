import React, { useMemo, useState } from 'react';
import {
  Play,
  RotateCcw,
  Trophy,
  FastForward,
  Check,
  Grid,
  ListOrdered,
  GitBranch,
  Table2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Shield,
} from 'lucide-react';
import {
  BotDifficulty,
  MatchSettings,
  StadiumId,
  TournamentFormat,
  TournamentSave,
  TournamentType,
} from '../shared/types';
import {
  LEAGUES,
  TEAMS,
  getActiveCustomTournaments,
  getClubTeams,
  getNationalTeams,
  getTeamById,
  getTeamsByLeague,
} from '../shared/teamsData';
import { getTeamSizeForStadium, simulateQuickMatchResult } from '../shared/pitchPhysics';
import {
  applyTournamentMatchResult,
  clearTournament,
  createTournamentSave,
  simulateEntireTournamentStage,
  simulateOtherBracketMatchesInRound,
  sortStandings,
} from '../game/storage';
import { TeamCrest } from './TeamCrest';
import { TeamPickerModal } from './TeamPicker';

interface TournamentViewProps {
  tournament: TournamentSave | null;
  onUpdateTournament: (save: TournamentSave | null) => void;
  onPlayMatch: (opts: {
    matchId: string;
    homeTeamId: string;
    awayTeamId: string;
    label: string;
    settings: MatchSettings;
    userSide: 'home' | 'away';
  }) => void;
}

import euroTrophyImg from '../assets/images/ucl_starball_clean_1798667432115.jpg';
import worldTrophyImg from '../assets/images/world_cup_isolated_1798667431487.jpg';

const CUSTOM_LEAGUE_ID = '__custom_league__';

interface TournamentOptionCard {
  key: string;
  type: TournamentType;
  title: string;
  subtitle: string;
  seasonLabel?: string;
  filter: 'clubs' | 'national' | 'all';
  defaultTeam: string;
  defaultSize: number;
  defaultFormat: TournamentFormat;
  defaultStadium?: StadiumId;
  defaultDifficulty?: BotDifficulty;
  defaultTimeLimitSeconds?: number;
  defaultScoreLimit?: number;
  fixedTeamIds?: string[];
  image?: string;
  isDatapackCustom?: boolean;
}

const BASE_TOURNAMENTS: TournamentOptionCard[] = [
  {
    key: 'champions_league',
    type: 'champions_league',
    title: 'UEFA Champions League',
    subtitle: '16 European clubs · Groups, League or Knockout',
    filter: 'clubs',
    defaultTeam: 'real_madrid',
    defaultSize: 16,
    defaultFormat: 'groups_knockout',
    image: euroTrophyImg,
  },
  {
    key: 'world_cup',
    type: 'world_cup',
    title: 'FIFA World Cup 2026',
    subtitle: 'Top 20 FIFA national squads battling for global glory',
    filter: 'national',
    defaultTeam: 'spain',
    defaultSize: 20,
    defaultFormat: 'groups_knockout',
    image: worldTrophyImg,
  },
  {
    key: 'league',
    type: 'league',
    title: 'League',
    subtitle: 'Play La Liga, Ligue 1, Premier League, or create your own',
    filter: 'clubs',
    defaultTeam: 'barcelona',
    defaultSize: 8,
    defaultFormat: 'league',
  },
  {
    key: 'custom_cup',
    type: 'custom_cup',
    title: 'Custom Tournament',
    subtitle: 'Mix all clubs & nations in any format',
    filter: 'all',
    defaultTeam: 'psg',
    defaultSize: 16,
    defaultFormat: 'groups_knockout',
  },
];

const FORMAT_OPTIONS: Array<{
  id: TournamentFormat;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'league', label: 'League Table', desc: 'Pure standings · #1 wins', icon: Table2 },
  { id: 'bracket', label: 'Bracket', desc: 'Direct knockout', icon: GitBranch },
  { id: 'groups_knockout', label: 'Groups → KO', desc: 'Groups then knockouts', icon: Grid },
  { id: 'league_knockout', label: 'League → KO', desc: 'League table then knockouts', icon: ListOrdered },
];

function cleanLeagueDisplayName(name: string): string {
  return name.replace(' EA Sports', '').replace(' McDonald’s', '').replace(" McDonald's", '');
}

export const TournamentView: React.FC<TournamentViewProps> = ({
  tournament,
  onUpdateTournament,
  onPlayMatch,
}) => {
  const customDefs = getActiveCustomTournaments();
  const tournamentCards: TournamentOptionCard[] = useMemo(() => {
    const cards: TournamentOptionCard[] = BASE_TOURNAMENTS.map((base) => {
      const override = customDefs.find((d) => d.overridesType === base.type);
      if (!override) return base;
      const filter =
        override.poolMode === 'clubs'
          ? 'clubs'
          : override.poolMode === 'national'
            ? 'national'
            : 'all';
      return {
        key: base.key,
        type: base.type,
        title: override.title,
        subtitle: override.subtitle,
        seasonLabel: override.seasonLabel,
        filter,
        defaultTeam: override.defaultTeamId,
        defaultSize: override.teamIds.length || base.defaultSize,
        defaultFormat: override.format,
        defaultStadium: override.stadiumId,
        defaultDifficulty: override.difficulty,
        defaultTimeLimitSeconds: override.timeLimitSeconds,
        defaultScoreLimit: override.scoreLimit,
        fixedTeamIds:
          override.poolMode === 'custom' && override.teamIds.length >= 2 ? override.teamIds : undefined,
        image: override.imageUrl || base.image,
        isDatapackCustom: true,
      };
    });
    for (const def of customDefs) {
      if (def.overridesType) continue;
      cards.push({
        key: `dp_${def.id}`,
        type: 'custom_cup',
        title: def.title,
        subtitle: def.subtitle,
        seasonLabel: def.seasonLabel,
        filter:
          def.poolMode === 'clubs' ? 'clubs' : def.poolMode === 'national' ? 'national' : 'all',
        defaultTeam: def.defaultTeamId,
        defaultSize: def.poolMode === 'custom' ? Math.max(2, def.teamIds.length) : 16,
        defaultFormat: def.format,
        defaultStadium: def.stadiumId,
        defaultDifficulty: def.difficulty,
        defaultTimeLimitSeconds: def.timeLimitSeconds,
        defaultScoreLimit: def.scoreLimit,
        fixedTeamIds:
          def.poolMode === 'custom'
            ? def.teamIds
            : def.poolMode === 'clubs'
              ? getClubTeams().map((t) => t.id)
              : def.poolMode === 'national'
                ? getNationalTeams().map((t) => t.id)
                : TEAMS.map((t) => t.id),
        image: def.imageUrl,
        isDatapackCustom: true,
      });
    }
    return cards;
  }, [customDefs]);

  const playableLeagues = useMemo(
    () =>
      LEAGUES.map((lg) => ({
        league: lg,
        teams: getTeamsByLeague(lg.id),
      })).filter((entry) => entry.teams.length >= 2),
    []
  );

  const [selectedCardKey, setSelectedCardKey] = useState<string>('champions_league');
  const [format, setFormat] = useState<TournamentFormat>('groups_knockout');
  const [userTeamId, setUserTeamId] = useState('real_madrid');
  const [bracketSize, setBracketSize] = useState<number>(16);
  const [customUseAll, setCustomUseAll] = useState<boolean>(false);
  const [difficulty, setDifficulty] = useState<BotDifficulty>('pro');
  const [stadiumId, setStadiumId] = useState<StadiumId>('world_cup');
  const [showPicker, setShowPicker] = useState(false);

  // League mode state
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(() =>
    playableLeagues.some((e) => e.league.id === 'la_liga')
      ? 'la_liga'
      : playableLeagues[0]?.league.id ?? CUSTOM_LEAGUE_ID
  );
  const [customLeagueName, setCustomLeagueName] = useState<string>('My Super League');
  const [doubleRoundRobin, setDoubleRoundRobin] = useState<boolean>(true);
  const [customLeagueTeamIds, setCustomLeagueTeamIds] = useState<string[]>(() => [
    'real_madrid',
    'barcelona',
    'atletico',
    'man_city',
    'liverpool',
    'arsenal',
    'psg',
    'bayern',
    'inter',
    'juventus',
  ].filter((id) => TEAMS.some((t) => t.id === id)));

  // Active league fixtures browser state
  const [fixtureMatchday, setFixtureMatchday] = useState<number | null>(null);

  // Custom Tournament team pool
  const [customTeamIds, setCustomTeamIds] = useState<string[]>([
    'real_madrid', 'barcelona', 'man_city', 'bayern',
    'spain', 'france', 'argentina', 'psg',
    'liverpool', 'arsenal', 'inter', 'brazil',
    'england', 'portugal', 'milan', 'juventus',
  ]);

  const selectedMeta = tournamentCards.find((t) => t.key === selectedCardKey) ?? tournamentCards[0];
  const selectedType = selectedMeta.type;
  const isLeagueMode = selectedType === 'league';
  const isCustomLeague = isLeagueMode && selectedLeagueId === CUSTOM_LEAGUE_ID;
  const activeBuiltInLeague = isLeagueMode && !isCustomLeague
    ? playableLeagues.find((e) => e.league.id === selectedLeagueId) ?? playableLeagues[0]
    : null;

  const handleSelectLeague = (leagueId: string) => {
    setSelectedLeagueId(leagueId);
    if (leagueId === CUSTOM_LEAGUE_ID) {
      if (!customLeagueTeamIds.includes(userTeamId) && customLeagueTeamIds.length > 0) {
        const fallback = customLeagueTeamIds.find((id) => TEAMS.some((t) => t.id === id));
        if (fallback) setUserTeamId(fallback);
      }
      return;
    }
    const found = playableLeagues.find((e) => e.league.id === leagueId);
    if (found && found.teams.length > 0) {
      const hasCurrent = found.teams.some((t) => t.id === userTeamId);
      if (!hasCurrent) {
        const topTeam = [...found.teams].sort((a, b) => b.rating - a.rating)[0];
        setUserTeamId(topTeam.id);
      }
    }
  };

  const handleSelectCard = (card: TournamentOptionCard) => {
    setSelectedCardKey(card.key);
    setBracketSize(card.defaultSize);
    setFormat(card.defaultFormat);
    if (card.defaultStadium) setStadiumId(card.defaultStadium);
    if (card.defaultDifficulty) setDifficulty(card.defaultDifficulty);

    if (card.type === 'league') {
      const targetLeague = activeBuiltInLeague ?? playableLeagues.find((e) => e.league.id === 'la_liga') ?? playableLeagues[0];
      if (!isCustomLeague && targetLeague && targetLeague.teams.length > 0) {
        setSelectedLeagueId(targetLeague.league.id);
        const topTeam = [...targetLeague.teams].sort((a, b) => b.rating - a.rating)[0];
        setUserTeamId(targetLeague.teams.some((t) => t.id === card.defaultTeam) ? card.defaultTeam : topTeam.id);
      }
      setDoubleRoundRobin(true);
      setCustomUseAll(true);
      return;
    }

    setUserTeamId(TEAMS.some((t) => t.id === card.defaultTeam) ? card.defaultTeam : TEAMS[0].id);
    if (card.fixedTeamIds && card.fixedTeamIds.length >= 2) {
      setCustomTeamIds(card.fixedTeamIds.filter((id) => TEAMS.some((t) => t.id === id)));
      setCustomUseAll(true);
    } else {
      setCustomUseAll(card.type === 'custom_cup');
    }
  };

  const handleFormatChange = (next: TournamentFormat) => {
    setFormat(next);
    if (selectedType !== 'custom_cup' && selectedType !== 'league' && next === 'bracket' && bracketSize === 20) {
      setBracketSize(16);
    }
  };

  const toggleTeamInList = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    expandAll?: boolean
  ) => {
    setter((prev) => {
      if (id === userTeamId) return prev;
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      const next = [...prev, id];
      if (expandAll) {
        const nextTotal = new Set([userTeamId, ...next]).size;
        if (nextTotal > bracketSize) setCustomUseAll(true);
      }
      return next;
    });
  };

  const selectPresetFor = (
    preset: 'all' | 'clubs' | 'national' | 'clear',
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (preset === 'all') {
      setter(TEAMS.map((t) => t.id));
    } else if (preset === 'clubs') {
      setter(Array.from(new Set([userTeamId, ...getClubTeams().map((t) => t.id)])));
    } else if (preset === 'national') {
      setter(Array.from(new Set([userTeamId, ...getNationalTeams().map((t) => t.id)])));
    } else {
      setter([userTeamId]);
    }
    setCustomUseAll(true);
  };

  const handleCreate = () => {
    if (isLeagueMode) {
      let pool: string[];
      let leagueTitle: string;
      if (isCustomLeague) {
        pool = Array.from(new Set([userTeamId, ...customLeagueTeamIds])).filter((id) =>
          TEAMS.some((t) => t.id === id)
        );
        leagueTitle = customLeagueName.trim() || 'Custom League';
      } else if (activeBuiltInLeague) {
        pool = activeBuiltInLeague.teams.map((t) => t.id);
        leagueTitle = cleanLeagueDisplayName(activeBuiltInLeague.league.name);
      } else {
        pool = getTeamsByLeague('la_liga').map((t) => t.id);
        leagueTitle = 'La Liga';
      }

      if (pool.length < 2) return;
      const safeUserTeam = pool.includes(userTeamId) ? userTeamId : pool[0];
      const save = createTournamentSave({
        type: 'league',
        format,
        userTeamId: safeUserTeam,
        size: pool.length,
        difficulty,
        stadiumId,
        timeLimitSeconds: selectedMeta.defaultTimeLimitSeconds ?? 180,
        scoreLimit: selectedMeta.defaultScoreLimit ?? 0,
        customTeamIds: pool,
        doubleRoundRobin: format === 'league' ? doubleRoundRobin && pool.length <= 20 : false,
        name: leagueTitle,
        seasonLabel: selectedMeta.seasonLabel,
      });
      setFixtureMatchday(1);
      onUpdateTournament(save);
      return;
    }

    const customPool =
      selectedType === 'custom_cup' ? Array.from(new Set([userTeamId, ...customTeamIds])) : undefined;
    const effectiveSize =
      selectedType === 'custom_cup'
        ? customUseAll
          ? Math.max(2, customPool!.length)
          : bracketSize
        : bracketSize;
    const save = createTournamentSave({
      type: selectedType,
      format,
      userTeamId,
      size: effectiveSize,
      difficulty,
      stadiumId,
      timeLimitSeconds: selectedMeta.defaultTimeLimitSeconds ?? 180,
      scoreLimit: selectedMeta.defaultScoreLimit ?? 0,
      customTeamIds:
        customPool && customPool.length >= 2
          ? customPool
          : selectedMeta.fixedTeamIds && selectedMeta.fixedTeamIds.length >= 2
            ? Array.from(new Set([userTeamId, ...selectedMeta.fixedTeamIds]))
            : undefined,
      doubleRoundRobin: format === 'league' ? doubleRoundRobin && effectiveSize <= 20 : false,
      name: selectedMeta.isDatapackCustom ? selectedMeta.title : undefined,
      seasonLabel: selectedMeta.seasonLabel,
    });
    setFixtureMatchday(1);
    onUpdateTournament(save);
  };

  if (!tournament) {
    const team = getTeamById(userTeamId);
    const customSelectedCount = new Set([userTeamId, ...customTeamIds]).size;
    const customLeagueSelectedCount = new Set([userTeamId, ...customLeagueTeamIds]).size;
    const leaguePoolSize = isCustomLeague
      ? customLeagueSelectedCount
      : activeBuiltInLeague?.teams.length ?? 0;
    const canDoubleLeg = leaguePoolSize <= 20;
    const estimatedMatchdays =
      leaguePoolSize < 2
        ? 0
        : leaguePoolSize > 24
          ? 14
          : (leaguePoolSize % 2 === 0 ? leaguePoolSize - 1 : leaguePoolSize) *
            (doubleRoundRobin && canDoubleLeg ? 2 : 1);

    const sizeOptions: Array<{ value: number | 'all'; label: string }> =
      selectedType === 'custom_cup'
        ? [
            { value: 8, label: '8' },
            { value: 16, label: '16' },
            { value: 32, label: '32' },
            { value: 'all', label: `All (${customSelectedCount})` },
          ]
        : (format === 'bracket' ? [4, 8, 16] : [8, 16, 20]).map((n) => ({
            value: n,
            label: String(n),
          }));

    const isSizeDisabled = (sz: number | 'all') => {
      if (sz === 'all') return false;
      if (sz === 20 && selectedType === 'champions_league') return true;
      return false;
    };

    const leagueNotReady = isLeagueMode && leaguePoolSize < 2;

    return (
      <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 py-8 animate-view-in">
        <div className="pb-6 border-b border-white/10">
          <p className="text-xs font-medium text-slate-400">
            2026/27 Season · {getClubTeams().length} Clubs & {getNationalTeams().length} Nations · Leagues, Brackets & Groups
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mt-1">
            Tournament Mode
          </h1>
        </div>

        {/* Competition Cards */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tournamentCards.map((item) => {
            const active = selectedCardKey === item.key;
            return (
              <button
                key={item.key}
                onClick={() => handleSelectCard(item)}
                className={`group rounded-xl overflow-hidden border text-left transition-colors flex flex-col cursor-pointer ${
                  active ? 'bg-[#1C2530] border-[#1DB954]' : 'bg-[#141B23] border-white/10 hover:border-white/25'
                }`}
              >
                <div
                  className={`h-44 w-full relative overflow-hidden flex items-center justify-center ${
                    item.key === 'champions_league'
                      ? 'bg-gradient-to-br from-[#07112B] via-[#0B1C47] to-[#081226]'
                      : 'bg-[#0E141B]'
                  }`}
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className={`transition-transform duration-300 ${
                        item.key === 'champions_league'
                          ? 'w-32 h-32 object-contain mix-blend-lighten group-hover:scale-105'
                          : item.key === 'world_cup'
                            ? 'w-36 h-36 object-contain mix-blend-lighten group-hover:scale-105'
                            : 'w-full h-full object-cover group-hover:scale-105'
                      }`}
                    />
                  ) : item.type === 'league' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F241A] via-[#0E141B] to-[#172133] relative">
                      <Shield className={`w-14 h-14 ${active ? 'text-[#1DB954]' : 'text-amber-400/80'} transition-transform group-hover:scale-105`} />
                      <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase text-slate-400">
                        <span>LALIGA</span>
                        <span>·</span>
                        <span>LIGUE 1</span>
                        <span>·</span>
                        <span>EPL</span>
                      </div>
                    </div>
                  ) : (
                    <Trophy className={`w-14 h-14 ${active ? 'text-[#1DB954]' : 'text-slate-600'}`} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141B23]/90 via-transparent to-transparent" />
                  {item.isDatapackCustom && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#1DB954] text-[#052E16] text-[10px] font-bold uppercase tracking-wider">
                      Datapack
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1">
                  <h3 className="font-display text-2xl font-bold text-white leading-tight">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{item.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* League Selector (when League card is active) */}
        {isLeagueMode && (
          <div className="mt-6 bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Choose a League</h3>
                <p className="text-xs text-slate-400">
                  Play any real league (including datapack leagues) or build your own custom league.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#1DB954] tabular-nums">
                {leaguePoolSize} teams{format === 'league' && estimatedMatchdays > 0 ? ` · ${estimatedMatchdays} matchdays` : ''}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {playableLeagues.map(({ league, teams }) => {
                const active = selectedLeagueId === league.id;
                return (
                  <button
                    key={league.id}
                    type="button"
                    onClick={() => handleSelectLeague(league.id)}
                    className={`rounded-lg border p-3 text-left transition cursor-pointer relative overflow-hidden ${
                      active
                        ? 'bg-[#1C2530] border-[#1DB954] text-white'
                        : 'bg-[#0E141B] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span
                      className="block w-full h-0.5 rounded-full mb-2"
                      style={{ backgroundColor: league.accent || '#1DB954' }}
                    />
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {league.shortName}
                    </div>
                    <div className="text-xs font-bold leading-snug mt-0.5 truncate">
                      {cleanLeagueDisplayName(league.name)}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 tabular-nums">
                      {teams.length} teams
                    </div>
                  </button>
                );
              })}

              {/* Create Your Own League card */}
              <button
                type="button"
                onClick={() => handleSelectLeague(CUSTOM_LEAGUE_ID)}
                className={`rounded-lg border border-dashed p-3 text-left transition cursor-pointer flex flex-col justify-between ${
                  isCustomLeague
                    ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                    : 'bg-[#0E141B] border-white/20 text-slate-300 hover:border-[#1DB954]/60 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[#1DB954] text-[10px] font-bold uppercase tracking-wider">
                  <Plus className="w-3.5 h-3.5" />
                  Custom
                </div>
                <div className="text-xs font-bold leading-snug mt-1">
                  Create Your Own League
                </div>
                <div className="text-[10px] text-slate-400 mt-1 tabular-nums">
                  {customLeagueSelectedCount} picked
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Format Selector */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FORMAT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = format === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleFormatChange(opt.id)}
                className={`flex items-center gap-3 p-4 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#1DB954]/12 border-[#1DB954] text-white'
                    : 'bg-[#141B23] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#1DB954] text-[#052E16]' : 'bg-white/5 text-slate-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm leading-tight">{opt.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Configuration Panel */}
        <div className="mt-4 bg-[#141B23] border border-white/10 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">Your Team</label>
            <button
              onClick={() => setShowPicker(true)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#0E141B] border border-white/10 hover:border-[#1DB954] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <TeamCrest team={team} size={32} />
                <div className="text-left min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{team.name}</div>
                  <div className="text-xs text-slate-400 tabular-nums">{team.rating} OVR</div>
                </div>
              </div>
              <span className="text-xs text-[#1DB954] font-semibold shrink-0">Change</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {isLeagueMode ? (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">
                  {format === 'league' ? 'Schedule' : 'Entrants'}
                </label>
                {format === 'league' ? (
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setDoubleRoundRobin(false)}
                      className={`py-2.5 px-1.5 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        !doubleRoundRobin || !canDoubleLeg
                          ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                          : 'bg-[#0E141B] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      disabled={!canDoubleLeg}
                      onClick={() => setDoubleRoundRobin(true)}
                      className={`py-2.5 px-1.5 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap ${
                        doubleRoundRobin && canDoubleLeg
                          ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16] cursor-pointer'
                          : !canDoubleLeg
                            ? 'bg-[#0E141B]/50 border-white/5 text-slate-600 cursor-not-allowed'
                            : 'bg-[#0E141B] border-white/10 text-slate-300 hover:border-white/25 cursor-pointer'
                      }`}
                    >
                      2 Legs
                    </button>
                  </div>
                ) : (
                  <div className="py-2.5 px-3 bg-[#0E141B] border border-white/10 rounded-md text-xs font-semibold text-white tabular-nums">
                    {leaguePoolSize} Teams
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Teams</label>
                <div className={`grid gap-1 ${selectedType === 'custom_cup' ? 'grid-cols-4' : 'grid-cols-3'}`}>
                  {sizeOptions.map((opt) => {
                    const disabled = isSizeDisabled(opt.value);
                    const active =
                      selectedType === 'custom_cup'
                        ? opt.value === 'all'
                          ? customUseAll
                          : !customUseAll && bracketSize === opt.value
                        : bracketSize === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        onClick={() => {
                          if (disabled) return;
                          if (opt.value === 'all') {
                            setCustomUseAll(true);
                          } else {
                            setCustomUseAll(false);
                            setBracketSize(opt.value);
                          }
                        }}
                        disabled={disabled}
                        className={`py-2.5 px-1 rounded-md border text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16] cursor-pointer'
                            : disabled
                              ? 'bg-[#0E141B]/50 border-white/5 text-slate-600 cursor-not-allowed'
                              : 'bg-[#0E141B] border-white/10 text-slate-300 hover:border-white/25 cursor-pointer'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Pitch</label>
              <select
                value={stadiumId}
                onChange={(e) => setStadiumId(e.target.value as StadiumId)}
                className="w-full py-2.5 px-3 bg-[#0E141B] border border-white/10 rounded-md text-xs text-white outline-none"
              >
                <option value="world_cup">World Cup Arena (4v4)</option>
                <option value="big">Big Stadium (4v4)</option>
                <option value="grand">Grand Arena (5v5)</option>
                <option value="classic">Classic (2v2)</option>
                <option value="rounded">Rounded (2v2)</option>
              </select>
            </div>
          </div>

          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-400 mb-2">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as BotDifficulty)}
                className="w-full py-2.5 px-3 bg-[#0E141B] border border-white/10 rounded-md text-xs text-white outline-none"
              >
                <option value="amateur">Amateur</option>
                <option value="pro">Pro</option>
                <option value="world_class">World Class</option>
                <option value="legendary">Legendary</option>
              </select>
            </div>
            <button
              onClick={handleCreate}
              disabled={leagueNotReady}
              className={`py-2.5 px-6 font-display font-bold text-xl tracking-wide rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                leagueNotReady
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                  : 'bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] cursor-pointer'
              }`}
            >
              {isLeagueMode ? 'Start League' : 'Create Cup'}
            </button>
          </div>
        </div>

        {/* Custom League Creator */}
        {isCustomLeague && (
          <div className="mt-5 bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1 max-w-md">
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">League Name</label>
                <input
                  type="text"
                  maxLength={40}
                  value={customLeagueName}
                  onChange={(e) => setCustomLeagueName(e.target.value)}
                  placeholder="e.g. European Super League, Friends League..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#0E141B] border border-white/15 text-sm font-semibold text-white focus:outline-none focus:border-[#1DB954]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectPresetFor('all', setCustomLeagueTeamIds)}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-white cursor-pointer"
                >
                  Select All ({TEAMS.length})
                </button>
                <button
                  type="button"
                  onClick={() => selectPresetFor('clubs', setCustomLeagueTeamIds)}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-300 cursor-pointer"
                >
                  All Clubs ({getClubTeams().length})
                </button>
                <button
                  type="button"
                  onClick={() => selectPresetFor('national', setCustomLeagueTeamIds)}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-300 cursor-pointer"
                >
                  All Nations ({getNationalTeams().length})
                </button>
                <button
                  type="button"
                  onClick={() => selectPresetFor('clear', setCustomLeagueTeamIds)}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
                <span className="text-xs font-mono font-bold text-[#1DB954] tabular-nums ml-1.5">
                  {customLeagueSelectedCount} selected
                </span>
              </div>
            </div>

            {leaguePoolSize < 2 && (
              <p className="text-xs text-amber-300">Pick at least 2 teams to start your custom league.</p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-72 overflow-y-auto pr-1">
              {TEAMS.map((tm) => {
                const picked = tm.id === userTeamId || customLeagueTeamIds.includes(tm.id);
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => toggleTeamInList(tm.id, setCustomLeagueTeamIds)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left text-xs transition cursor-pointer ${
                      picked
                        ? 'bg-[#1DB954]/15 border-[#1DB954]/60 text-white'
                        : 'bg-[#0E141B] border-white/5 text-slate-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <TeamCrest team={tm} size={20} />
                    <span className="truncate flex-1">{tm.shortName}</span>
                    {picked && <Check className="w-3 h-3 text-[#1DB954] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Custom Tournament Team Selector */}
        {selectedType === 'custom_cup' && (
          <div className="mt-5 bg-[#141B23] border border-white/10 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Custom Tournament Entrants</h3>
                <p className="text-xs text-slate-400">No maximum team limit — pick as many clubs & nations as you want.</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectPresetFor('all', setCustomTeamIds)}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-white cursor-pointer"
                >
                  Select All ({TEAMS.length})
                </button>
                <button
                  type="button"
                  onClick={() => selectPresetFor('clubs', setCustomTeamIds)}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-300 cursor-pointer"
                >
                  All Clubs ({getClubTeams().length})
                </button>
                <button
                  type="button"
                  onClick={() => selectPresetFor('national', setCustomTeamIds)}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-300 cursor-pointer"
                >
                  All Nations ({getNationalTeams().length})
                </button>
                <button
                  type="button"
                  onClick={() => selectPresetFor('clear', setCustomTeamIds)}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
                <span className="text-xs font-mono font-bold text-[#1DB954] tabular-nums ml-1.5">
                  {customSelectedCount} selected
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-72 overflow-y-auto pr-1">
              {TEAMS.map((tm) => {
                const picked = tm.id === userTeamId || customTeamIds.includes(tm.id);
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => toggleTeamInList(tm.id, setCustomTeamIds, true)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left text-xs transition cursor-pointer ${
                      picked
                        ? 'bg-[#1DB954]/15 border-[#1DB954]/60 text-white'
                        : 'bg-[#0E141B] border-white/5 text-slate-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <TeamCrest team={tm} size={20} />
                    <span className="truncate flex-1">{tm.shortName}</span>
                    {picked && <Check className="w-3 h-3 text-[#1DB954] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {showPicker && (
          <TeamPickerModal
            title={
              activeBuiltInLeague
                ? `Select Team · ${cleanLeagueDisplayName(activeBuiltInLeague.league.name)}`
                : `Select Team · ${selectedMeta.title}`
            }
            selectedId={userTeamId}
            filterMode={isCustomLeague ? 'all' : selectedMeta.filter}
            allowedLeagueId={activeBuiltInLeague ? activeBuiltInLeague.league.id : undefined}
            onSelect={(id) => {
              setUserTeamId(id);
              if (isCustomLeague) {
                setCustomLeagueTeamIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
              }
            }}
            onClose={() => setShowPicker(false)}
          />
        )}
      </div>
    );
  }

  /* ================= ACTIVE TOURNAMENT / LEAGUE ================= */
  const myTeam = getTeamById(tournament.userTeamId);
  const effectiveFormat: TournamentFormat = tournament.format ?? 'bracket';
  const isPureLeague = effectiveFormat === 'league';
  const isInGroupOrLeague = tournament.stage === 'groups' || tournament.stage === 'league';
  const stageMatches = tournament.matches.filter((m) => m.round === -1);
  const koRounds = Array.from({ length: tournament.totalRounds }, (_, r) =>
    tournament.matches.filter((m) => m.round === r).sort((a, b) => a.slot - b.slot)
  );

  const nextUserMatch = tournament.matches
    .filter(
      (m) =>
        !m.played &&
        m.homeTeamId &&
        m.awayTeamId &&
        (m.homeTeamId === tournament.userTeamId || m.awayTeamId === tournament.userTeamId)
    )
    .sort((a, b) => a.round - b.round || (a.matchday ?? 0) - (b.matchday ?? 0))[0];

  const userEliminated =
    !isPureLeague &&
    !tournament.completed &&
    tournament.stage === 'knockout' &&
    (tournament.matches.some(
      (m) =>
        m.round >= 0 &&
        m.played &&
        (m.homeTeamId === tournament.userTeamId || m.awayTeamId === tournament.userTeamId) &&
        m.winnerId !== tournament.userTeamId
    ) ||
      (effectiveFormat !== 'bracket' &&
        !tournament.matches.some(
          (m) =>
            m.round >= 0 &&
            (m.homeTeamId === tournament.userTeamId || m.awayTeamId === tournament.userTeamId)
        )));

  const nextPlayableAny = tournament.matches
    .filter((m) => !m.played && m.homeTeamId && m.awayTeamId)
    .sort((a, b) => a.round - b.round || (a.matchday ?? 0) - (b.matchday ?? 0))[0];

  const maxMatchday = stageMatches.reduce((max, m) => Math.max(max, m.matchday ?? 1), 1);
  const defaultDisplayMd =
    nextUserMatch?.round === -1 && nextUserMatch.matchday
      ? nextUserMatch.matchday
      : nextPlayableAny?.round === -1 && nextPlayableAny.matchday
        ? nextPlayableAny.matchday
        : maxMatchday;
  const displayedMatchday =
    fixtureMatchday && fixtureMatchday >= 1 && fixtureMatchday <= maxMatchday
      ? fixtureMatchday
      : defaultDisplayMd;
  const matchdayFixtures = stageMatches
    .filter((m) => (m.matchday ?? 1) === displayedMatchday)
    .sort((a, b) => a.slot - b.slot);

  const handlePlayNext = () => {
    if (!nextUserMatch || !nextUserMatch.homeTeamId || !nextUserMatch.awayTeamId) return;
    const isGroupMatch = Boolean(nextUserMatch.isGroupOrLeague || nextUserMatch.round === -1);
    const userSide: 'home' | 'away' = nextUserMatch.homeTeamId === tournament.userTeamId ? 'home' : 'away';
    const teamSize = getTeamSizeForStadium(tournament.stadiumId);
    onPlayMatch({
      matchId: nextUserMatch.id,
      homeTeamId: nextUserMatch.homeTeamId,
      awayTeamId: nextUserMatch.awayTeamId,
      label: `${tournament.name} · ${nextUserMatch.label ?? 'Knockout'}`,
      userSide,
      settings: {
        stadiumId: tournament.stadiumId,
        themeId: tournament.type === 'world_cup' ? 'world_cup_sun' : 'night_stadium',
        teamSize,
        timeLimitSeconds: tournament.timeLimitSeconds,
        scoreLimit: tournament.scoreLimit,
        difficulty: tournament.difficulty,
        extraTimeGoldenGoal: !isGroupMatch,
        penaltiesAfterExtraTime: !isGroupMatch,
      },
    });
  };

  const handleSimRound = () => {
    const target = nextUserMatch ?? nextPlayableAny;
    if (!target || !target.homeTeamId || !target.awayTeamId) return;
    const allowDraw = target.round === -1;
    const simRes = simulateQuickMatchResult(target.homeTeamId, target.awayTeamId, allowDraw);
    let updated = applyTournamentMatchResult(tournament, target.id, simRes.homeScore, simRes.awayScore);
    updated = simulateOtherBracketMatchesInRound(updated, target.round, target.matchday);
    setFixtureMatchday(null);
    onUpdateTournament(updated);
  };

  const handleSimEntireStage = () => {
    setFixtureMatchday(null);
    onUpdateTournament(simulateEntireTournamentStage(tournament));
  };

  const handleReset = () => {
    clearTournament();
    setFixtureMatchday(null);
    onUpdateTournament(null);
  };

  const formatSubtitle = isPureLeague
    ? `League (${tournament.teamIds.length} Teams · ${tournament.doubleRoundRobin ? 'Home & Away' : 'Single Leg'}) · #1 Wins Title`
    : effectiveFormat === 'groups_knockout'
      ? `${tournament.groups?.length ?? 4} Groups → Knockout`
      : effectiveFormat === 'league_knockout'
        ? `League (${tournament.teamIds.length} Teams) → Top ${tournament.qualifiersCount ?? 8} KO`
        : 'Knockout Bracket';

  return (
    <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 py-8 animate-view-in space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div className="flex items-center gap-4">
          <TeamCrest team={myTeam} size={52} />
          <div>
            <p className="text-xs font-medium text-[#1DB954]">
              {tournament.seasonLabel} · {formatSubtitle}
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-white leading-none mt-1">
              {tournament.name}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {nextUserMatch && (
            <button
              onClick={handlePlayNext}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-display font-bold text-lg rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Play {nextUserMatch.label}
            </button>
          )}
          {!tournament.completed && nextPlayableAny && (
            <button
              onClick={handleSimRound}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <FastForward className="w-3.5 h-3.5" />
              {userEliminated ? 'Sim Rest' : nextUserMatch?.round === -1 ? 'Sim Matchday' : 'Sim Match'}
            </button>
          )}
          {isInGroupOrLeague && stageMatches.some((m) => !m.played) && (
            <button
              onClick={handleSimEntireStage}
              className="px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {isPureLeague ? 'Sim Rest of Season' : 'Sim Stage → KO'}
            </button>
          )}
          <button
            onClick={handleReset}
            title="New Tournament"
            className="p-2.5 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Champion Banner */}
      {tournament.completed && tournament.championTeamId && (
        <div className="bg-[#141B23] border border-[#1DB954]/50 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Trophy className="w-10 h-10 text-amber-400 shrink-0" />
            <div>
              <p className="text-xs font-medium text-[#1DB954]">
                {isPureLeague ? 'League Champion' : 'Champion'} · {tournament.name}
              </p>
              <h2 className="font-display text-3xl font-bold text-white">
                {getTeamById(tournament.championTeamId).name}
              </h2>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="px-5 py-2.5 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-semibold text-sm rounded-lg transition-colors cursor-pointer"
          >
            {isPureLeague ? 'Start New Season' : 'Start New Tournament'}
          </button>
        </div>
      )}

      {/* Eliminated Banner */}
      {userEliminated && !tournament.completed && (
        <div className="bg-[#141B23] border border-white/10 rounded-xl px-5 py-3.5 text-sm text-slate-300 flex items-center justify-between">
          <span>You were eliminated. Simulate remaining fixtures to crown the champion or start a new cup.</span>
          <button onClick={handleReset} className="text-xs font-semibold text-[#1DB954] hover:underline ml-4 cursor-pointer shrink-0">
            New Cup
          </button>
        </div>
      )}

      {/* GROUP STAGE TABLES */}
      {tournament.groups && tournament.groups.length > 0 && (
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Group Stage {tournament.stage === 'knockout' ? '· Complete' : '· Top 2 per group qualify for Knockouts'}
          </div>
          <div className={`grid grid-cols-1 md:grid-cols-2 ${tournament.groups.length > 4 ? 'xl:grid-cols-3' : ''} gap-4`}>
            {tournament.groups.map((grp) => {
              const sorted = sortStandings(grp.standings);
              return (
                <div key={grp.id} className="bg-[#141B23] border border-white/10 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{grp.name}</span>
                    <span className="text-[11px] text-emerald-400 font-semibold">Top 2 Advance</span>
                  </div>
                  <table className="w-full text-xs">
                    <thead className="text-slate-400 border-b border-white/5">
                      <tr>
                        <th className="py-2 px-3 text-left">#</th>
                        <th className="py-2 px-2 text-left">Team</th>
                        <th className="py-2 px-2 text-right">P</th>
                        <th className="py-2 px-2 text-right">W</th>
                        <th className="py-2 px-2 text-right">D</th>
                        <th className="py-2 px-2 text-right">L</th>
                        <th className="py-2 px-2 text-right">GD</th>
                        <th className="py-2 px-3 text-right">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                      {sorted.map((row, idx) => {
                        const t = getTeamById(row.teamId);
                        const isMe = row.teamId === tournament.userTeamId;
                        const gd = row.gf - row.ga;
                        return (
                          <tr key={row.teamId} className={isMe ? 'bg-[#1DB954]/12' : ''}>
                            <td className={`py-2 px-3 font-bold ${idx < 2 ? 'text-emerald-400' : 'text-slate-500'}`}>{idx + 1}</td>
                            <td className="py-2 px-2 font-sans">
                              <div className="flex items-center gap-2 min-w-0">
                                <TeamCrest team={t} size={18} />
                                <span className={`truncate ${isMe ? 'text-white font-bold' : 'text-slate-200'}`}>{t.shortName}</span>
                              </div>
                            </td>
                            <td className="py-2 px-2 text-right text-slate-400">{row.played}</td>
                            <td className="py-2 px-2 text-right text-slate-400">{row.won}</td>
                            <td className="py-2 px-2 text-right text-slate-400">{row.drawn}</td>
                            <td className="py-2 px-2 text-right text-slate-400">{row.lost}</td>
                            <td className="py-2 px-2 text-right text-slate-300">{gd > 0 ? `+${gd}` : gd}</td>
                            <td className="py-2 px-3 text-right text-white font-bold">{row.pts}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LEAGUE STANDINGS TABLE */}
      {tournament.leagueStandings && tournament.leagueStandings.length > 0 && (
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {isPureLeague
              ? `League Standings ${tournament.completed ? '· Final Table' : '· #1 Wins the Title'}`
              : `League Phase ${tournament.stage === 'knockout' ? '· Complete' : `· Top ${tournament.qualifiersCount ?? 8} qualify for Knockouts`}`}
          </div>
          <div className="bg-[#141B23] border border-white/10 rounded-xl overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2.5 px-4 text-left">#</th>
                  <th className="py-2.5 px-3 text-left">Team</th>
                  <th className="py-2.5 px-2.5 text-right">P</th>
                  <th className="py-2.5 px-2.5 text-right">W</th>
                  <th className="py-2.5 px-2.5 text-right">D</th>
                  <th className="py-2.5 px-2.5 text-right">L</th>
                  <th className="py-2.5 px-2.5 text-right">GF</th>
                  <th className="py-2.5 px-2.5 text-right">GA</th>
                  <th className="py-2.5 px-2.5 text-right">GD</th>
                  <th className="py-2.5 px-4 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                {sortStandings(tournament.leagueStandings).map((row, idx) => {
                  const t = getTeamById(row.teamId);
                  const isMe = row.teamId === tournament.userTeamId;
                  const gd = row.gf - row.ga;
                  const isLeader = idx === 0 && isPureLeague;
                  const qualifies = !isPureLeague && idx < (tournament.qualifiersCount ?? 8);
                  return (
                    <tr
                      key={row.teamId}
                      className={
                        isMe
                          ? 'bg-[#1DB954]/12'
                          : isLeader
                            ? 'bg-amber-400/[0.06]'
                            : 'hover:bg-white/[0.02]'
                      }
                    >
                      <td
                        className={`py-2.5 px-4 font-bold ${
                          isLeader ? 'text-amber-400' : qualifies ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>{idx + 1}</span>
                          {isLeader && <Trophy className="w-3 h-3 text-amber-400" />}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamCrest team={t} size={20} />
                          <span className={`truncate ${isMe ? 'text-white font-bold' : 'text-slate-200'}`}>
                            {t.name}
                          </span>
                          {isLeader && tournament.completed && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 shrink-0">
                              Champion
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-400">{row.played}</td>
                      <td className="py-2.5 px-2.5 text-right text-slate-400">{row.won}</td>
                      <td className="py-2.5 px-2.5 text-right text-slate-400">{row.drawn}</td>
                      <td className="py-2.5 px-2.5 text-right text-slate-400">{row.lost}</td>
                      <td className="py-2.5 px-2.5 text-right text-slate-400">{row.gf}</td>
                      <td className="py-2.5 px-2.5 text-right text-slate-400">{row.ga}</td>
                      <td className="py-2.5 px-2.5 text-right text-slate-300">{gd > 0 ? `+${gd}` : gd}</td>
                      <td className="py-2.5 px-4 text-right text-white font-bold">{row.pts}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MATCHDAY FIXTURES (Pure League & League Phase) */}
      {(isPureLeague || effectiveFormat === 'league_knockout') && stageMatches.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Matchday {displayedMatchday} of {maxMatchday}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={displayedMatchday <= 1}
                onClick={() => setFixtureMatchday(Math.max(1, displayedMatchday - 1))}
                className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 disabled:opacity-30 text-slate-300 cursor-pointer disabled:cursor-not-allowed"
                aria-label="Previous matchday"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={displayedMatchday >= maxMatchday}
                onClick={() => setFixtureMatchday(Math.min(maxMatchday, displayedMatchday + 1))}
                className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 disabled:opacity-30 text-slate-300 cursor-pointer disabled:cursor-not-allowed"
                aria-label="Next matchday"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {matchdayFixtures.map((m) => {
              const home = m.homeTeamId ? getTeamById(m.homeTeamId) : null;
              const away = m.awayTeamId ? getTeamById(m.awayTeamId) : null;
              const isUserMatch =
                m.homeTeamId === tournament.userTeamId || m.awayTeamId === tournament.userTeamId;
              return (
                <div
                  key={m.id}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-xs ${
                    isUserMatch && !m.played
                      ? 'bg-[#1C2530] border-[#1DB954]'
                      : isUserMatch
                        ? 'bg-[#1DB954]/10 border-[#1DB954]/40'
                        : 'bg-[#141B23] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {home && <TeamCrest team={home} size={18} />}
                    <span className={`truncate ${m.homeTeamId === tournament.userTeamId ? 'text-white font-bold' : 'text-slate-200'}`}>
                      {home?.shortName ?? 'TBD'}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums font-bold px-2 py-0.5 rounded bg-[#0E141B] text-white shrink-0">
                    {m.played ? `${m.homeScore} – ${m.awayScore}` : 'vs'}
                  </span>
                  <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
                    <span className={`truncate text-right ${m.awayTeamId === tournament.userTeamId ? 'text-white font-bold' : 'text-slate-200'}`}>
                      {away?.shortName ?? 'TBD'}
                    </span>
                    {away && <TeamCrest team={away} size={18} />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Visual Knockout Bracket Tree (hidden for pure league seasons) */}
      {!isPureLeague && koRounds.length > 0 && (
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Knockout Bracket</div>
          <div className="overflow-x-auto pb-4">
            <div className="flex items-stretch gap-5" style={{ minWidth: `${Math.max(680, koRounds.length * 220)}px` }}>
              {koRounds.map((matches, rIdx) => (
                <div key={rIdx} className="flex-1 min-w-[200px] flex flex-col">
                  <div className="text-xs font-medium text-slate-400 mb-4 text-center">
                    {matches[0]?.label ?? `Round ${rIdx + 1}`}
                  </div>
                  <div className="flex-1 flex flex-col justify-around gap-4">
                    {matches.map((m) => {
                      const home = m.homeTeamId ? getTeamById(m.homeTeamId) : null;
                      const away = m.awayTeamId ? getTeamById(m.awayTeamId) : null;
                      const isBye = m.played && ((m.homeTeamId && !m.awayTeamId) || (!m.homeTeamId && m.awayTeamId));
                      const isUserMatch =
                        m.homeTeamId === tournament.userTeamId || m.awayTeamId === tournament.userTeamId;
                      return (
                        <div
                          key={m.id}
                          className={`rounded-lg border overflow-hidden ${
                            isUserMatch && !m.played
                              ? 'bg-[#1C2530] border-[#1DB954]'
                              : 'bg-[#141B23] border-white/10'
                          }`}
                        >
                          <BracketTeamRow
                            team={home}
                            score={m.homeScore}
                            penScore={m.homePenScore}
                            isWinner={m.played && m.winnerId === m.homeTeamId}
                            isUser={m.homeTeamId === tournament.userTeamId}
                            isByeSlot={Boolean(isBye && !home)}
                          />
                          <div className="h-px bg-white/5" />
                          <BracketTeamRow
                            team={away}
                            score={m.awayScore}
                            penScore={m.awayPenScore}
                            isWinner={m.played && m.winnerId === m.awayTeamId}
                            isUser={m.awayTeamId === tournament.userTeamId}
                            isByeSlot={Boolean(isBye && !away)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const BracketTeamRow: React.FC<{
  team: ReturnType<typeof getTeamById> | null;
  score?: number;
  penScore?: number;
  isWinner: boolean;
  isUser: boolean;
  isByeSlot?: boolean;
}> = ({ team, score, penScore, isWinner, isUser, isByeSlot }) => (
  <div className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs ${isWinner ? 'bg-white/[0.04]' : ''}`}>
    <div className="flex items-center gap-2 min-w-0">
      {team ? (
        <>
          <TeamCrest team={team} size={20} />
          <span className={`truncate ${isUser ? 'text-[#1DB954] font-semibold' : isWinner ? 'text-white font-semibold' : 'text-slate-300'}`}>
            {team.shortName}
          </span>
        </>
      ) : (
        <span className="text-slate-600 italic">{isByeSlot ? 'BYE' : 'TBD'}</span>
      )}
    </div>
    <span className={`font-mono tabular-nums font-bold ${isWinner ? 'text-white' : 'text-slate-500'}`}>
      {score !== undefined ? score : isByeSlot ? '' : '—'}
      {penScore !== undefined && (
        <span className="ml-1 text-[10px] font-medium text-amber-400">({penScore})</span>
      )}
    </span>
  </div>
);
