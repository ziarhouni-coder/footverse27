import React, { useMemo, useState } from 'react';
import {
  Play,
  FastForward,
  RotateCcw,
  Trophy,
  ShoppingBag,
  Users,
  Calendar,
  GraduationCap,
  Newspaper,
  Globe,
  TrendingUp,
  TrendingDown,
  UserPlus,
  Trash2,
} from 'lucide-react';
import {
  BotDifficulty,
  CareerPlayer,
  CareerSave,
  CupMatch,
  DivisionId,
  LeagueId,
  MatchSettings,
  PlayerCareerSave,
  PlayerProfile,
  StadiumId,
} from '../shared/types';
import { getClubTeams, getNationalTeams, getTeamById } from '../shared/teamsData';
import { getTeamSizeForStadium, simulateQuickMatchResult } from '../shared/pitchPhysics';
import {
  applyCareerCupMatchResult,
  applyCareerMatchResult,
  buyPlayerInCareer,
  clearCareer,
  createCareerSave,
  DIVISION_META,
  ensureCareerWorld,
  getDivisionName,
  isWorldCupSeason,
  promoteAcademyPlayerInSave,
  releaseAcademyPlayerInSave,
  saveCareer,
  sellPlayerInCareer,
  sortStandings,
  startNextCareerSeason,
} from '../game/storage';
import { findNextUserCupMatch } from '../game/careerWorld';
import { TeamCrest } from './TeamCrest';
import { TeamPickerModal } from './TeamPicker';
import { PlayerCareerPanel } from './PlayerCareerPanel';
import { CupBracketSection, DivisionTableCard, InjuryBadge, NewsAndAwardsSection, SimResultInfo, SimulatedResultCard } from './CareerWidgets';
import careerHeaderImg from '../assets/images/career_pitch_tactics_1798490979135.jpg';

export interface CareerPlayFixtureOpts {
  fixtureId: string;
  homeTeamId: string;
  awayTeamId: string;
  label: string;
  settings: MatchSettings;
  homeLineup?: PlayerProfile[];
  awayLineup?: PlayerProfile[];
  userSide: 'home' | 'away';
  mode?: 'manager' | 'player';
  competition?: 'league' | 'champions_league' | 'world_cup';
  cupMatchId?: string;
}

interface CareerViewProps {
  career: CareerSave | null;
  playerCareer: PlayerCareerSave | null;
  onUpdateCareer: (save: CareerSave | null) => void;
  onUpdatePlayerCareer: (save: PlayerCareerSave | null) => void;
  onPlayFixture: (opts: CareerPlayFixtureOpts) => void;
}

function getPreviewDivision(clubId: string): DivisionId {
  const club = getTeamById(clubId);
  const lid = club.leagueId as DivisionId;
  return DIVISION_META[lid] ? lid : 'premier_league';
}

export const CareerView: React.FC<CareerViewProps> = ({
  career: rawCareer,
  playerCareer,
  onUpdateCareer,
  onUpdatePlayerCareer,
  onPlayFixture,
}) => {
  const career = useMemo(() => (rawCareer ? ensureCareerWorld(rawCareer) : null), [rawCareer]);

  const [mode, setMode] = useState<'manager' | 'player'>('manager');
  const [tab, setTab] = useState<'overview' | 'leagues' | 'cups' | 'squad' | 'academy' | 'transfers' | 'news'>('overview');
  const [selectedTeamId, setSelectedTeamId] = useState('real_madrid');
  const [selectedNationId, setSelectedNationId] = useState('spain');
  const [managerName, setManagerName] = useState('Alex Rivera');
  const [difficulty, setDifficulty] = useState<BotDifficulty>('pro');
  const [stadiumId, setStadiumId] = useState<StadiumId>('big');
  const [matchMinutes, setMatchMinutes] = useState(3);
  const [showPicker, setShowPicker] = useState(false);
  const [posFilter, setPosFilter] = useState<'ALL' | 'GK' | 'DEF' | 'MID' | 'FWD'>('ALL');
  const [transferFeedback, setTransferFeedback] = useState('');
  const [lastSimResult, setLastSimResult] = useState<SimResultInfo | null>(null);
  const [selectedComp, setSelectedComp] = useState<'league' | 'champions_league' | 'world_cup' | null>(null);

  const handleCreate = () => {
    const team = getTeamById(selectedTeamId);
    const save = createCareerSave({
      teamId: team.id,
      leagueId: team.leagueId as LeagueId,
      managerName,
      nationalTeamId: selectedNationId,
      difficulty,
      stadiumId,
      matchMinutes,
    });
    onUpdateCareer(save);
    setTab('overview');
  };

  const transferPool = useMemo(() => {
    if (!career) return [];
    const results: Array<{ player: CareerPlayer; sellerTeamId: string; sellerName: string; division: DivisionId }> = [];
    for (const wc of Object.values(career.worldClubs)) {
      if (wc.teamId === career.teamId) continue;
      const t = getTeamById(wc.teamId);
      for (const pl of wc.squad) {
        if (posFilter !== 'ALL' && pl.position !== posFilter) continue;
        results.push({ player: pl, sellerTeamId: wc.teamId, sellerName: t.shortName, division: wc.division });
      }
    }
    return results.sort((a, b) => b.player.rating - a.player.rating).slice(0, 40);
  }, [career, posFilter]);

  const submodeSwitcher = (
    <div className="max-w-6xl mx-auto px-6 pt-6 flex items-center gap-2">
      <button
        onClick={() => setMode('manager')}
        className={`px-4 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
          mode === 'manager'
            ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
            : 'bg-[#141B23] border-white/10 text-slate-300 hover:text-white'
        }`}
      >
        Manager Career
      </button>
      <button
        onClick={() => setMode('player')}
        className={`px-4 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
          mode === 'player'
            ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
            : 'bg-[#141B23] border-white/10 text-slate-300 hover:text-white'
        }`}
      >
        Player Career
      </button>
    </div>
  );

  if (mode === 'player') {
    return (
      <div className="animate-view-in">
        {submodeSwitcher}
        <div className="max-w-6xl mx-auto px-6 py-6">
          <PlayerCareerPanel
            save={playerCareer}
            onUpdate={onUpdatePlayerCareer}
            onPlayFixture={(opts) => onPlayFixture({ ...opts, mode: 'player' })}
          />
        </div>
      </div>
    );
  }

  if (!career) {
    const chosen = getTeamById(selectedTeamId);
    const startDiv = getPreviewDivision(selectedTeamId);
    const nations = getNationalTeams();

    return (
      <div className="animate-view-in">
        {submodeSwitcher}
        <div className="max-w-5xl mx-auto px-6 py-6">
          <div className="relative rounded-xl overflow-hidden border border-white/10">
            <img
              src={careerHeaderImg}
              alt="Stadium technical area at night"
              referrerPolicy="no-referrer"
              className="w-full h-56 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0C1116] via-[#0C1116]/65 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6">
              <p className="text-xs font-medium text-[#1DB954]">2026/27 Season · 11 European Leagues · 16-Club UCL · 20-Nation World Cup</p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mt-1">
                Manager Career
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-2xl">
                Compete in authentic domestic leagues across 64 European clubs, qualify for the 16-club Champions League (4 groups of 4), promote academy wonderkids, and chase the Ballon d'Or & 20-nation World Cup.
              </p>
            </div>
          </div>

          <div className="mt-6 bg-[#141B23] border border-white/10 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Choose Your Club</label>
                <button
                  onClick={() => setShowPicker(true)}
                  className="w-full flex items-center justify-between gap-4 p-4 rounded-lg bg-[#0E141B] border border-white/10 hover:border-[#1DB954] transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamCrest team={chosen} size={46} />
                    <div className="min-w-0">
                      <div className="font-display text-2xl font-bold text-white truncate leading-tight">{chosen.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                        {DIVISION_META[startDiv].name} · {chosen.rating} OVR · €{chosen.budgetMillions}M Budget
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#1DB954] whitespace-nowrap shrink-0">Change</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">Manager Name</label>
                  <input
                    type="text"
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    maxLength={24}
                    className="w-full px-3.5 py-2.5 bg-[#0E141B] border border-white/10 focus:border-[#1DB954] rounded-lg text-sm text-white outline-none"
                    placeholder="Enter your name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">National Team (World Cup)</label>
                  <select
                    value={selectedNationId}
                    onChange={(e) => setSelectedNationId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#0E141B] border border-white/10 rounded-lg text-sm text-white outline-none"
                  >
                    {nations.map((n) => (
                      <option key={n.id} value={n.id}>{n.name} ({n.rating})</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">AI Difficulty</label>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { id: 'amateur', label: 'Amateur' },
                    { id: 'pro', label: 'Pro' },
                    { id: 'world_class', label: 'World Class' },
                    { id: 'legendary', label: 'Legendary' },
                  ] as Array<{ id: BotDifficulty; label: string }>).map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setDifficulty(d.id)}
                      className={`py-2 px-3 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                        difficulty === d.id
                          ? 'bg-[#1C2530] border-[#1DB954] text-white'
                          : 'bg-[#0E141B] border-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">Home Pitch</label>
                  <select
                    value={stadiumId}
                    onChange={(e) => setStadiumId(e.target.value as StadiumId)}
                    className="w-full px-3 py-2 bg-[#0E141B] border border-white/10 rounded-lg text-xs text-white outline-none"
                  >
                    <option value="classic">Classic (2v2)</option>
                    <option value="big">Big Stadium (4v4)</option>
                    <option value="grand">Grand Arena (5v5)</option>
                    <option value="rounded">Rounded (2v2)</option>
                    <option value="world_cup">World Cup Arena (4v4)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">Match Length</label>
                  <select
                    value={matchMinutes}
                    onChange={(e) => setMatchMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#0E141B] border border-white/10 rounded-lg text-xs text-white outline-none"
                  >
                    <option value={2}>2 Minutes</option>
                    <option value={3}>3 Minutes</option>
                    <option value={4}>4 Minutes</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleCreate}
                className="w-full mt-2 py-3 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-display font-bold text-xl tracking-wide rounded-lg transition-colors cursor-pointer"
              >
                Start 2026/27 Career
              </button>
            </div>
          </div>

          <div className="mt-6">
            <p className="text-xs font-medium text-slate-400 mb-3">Quick Club Selection (Divisions A / B / C)</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {getClubTeams().slice(0, 14).map((club) => (
                <button
                  key={club.id}
                  onClick={() => setSelectedTeamId(club.id)}
                  className={`p-2.5 rounded-lg border flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                    selectedTeamId === club.id
                      ? 'bg-[#1C2530] border-[#1DB954]'
                      : 'bg-[#141B23] border-white/5 hover:border-white/20'
                  }`}
                >
                  <TeamCrest team={club} size={30} />
                  <span className="text-[11px] font-medium text-white truncate max-w-full">{club.shortName}</span>
                  <span className="text-[10px] text-slate-400">{DIVISION_META[getPreviewDivision(club.id)].shortName} · €{club.budgetMillions}M</span>
                </button>
              ))}
            </div>
          </div>

          {showPicker && (
            <TeamPickerModal
              title="Choose Career Club"
              selectedId={selectedTeamId}
              filterMode="clubs"
              onSelect={setSelectedTeamId}
              onClose={() => setShowPicker(false)}
            />
          )}
        </div>
      </div>
    );
  }

  /* ================= ACTIVE CAREER DASHBOARD ================= */
  const myTeam = getTeamById(career.teamId);
  const myClubState = career.worldClubs[career.teamId];
  const divName = getDivisionName(career.division);
  const standings = sortStandings(career.divisions[career.division].standings);
  const myPos = standings.findIndex((r) => r.teamId === career.teamId) + 1;
  const myRow = standings.find((r) => r.teamId === career.teamId);

  const nextFixture = career.divisions[career.division].fixtures.find(
    (f) => !f.played && (f.homeTeamId === career.teamId || f.awayTeamId === career.teamId)
  );
  const nextUclMatch = findNextUserCupMatch(career.championsLeague);
  const nextWcMatch = findNextUserCupMatch(career.worldCup);
  const userSide: 'home' | 'away' = nextFixture?.homeTeamId === career.teamId ? 'home' : 'away';

  const activeLineupPlayers = career.lineupIds
    .map((id) => career.customSquad.find((p) => p.id === id))
    .filter((p): p is CareerPlayer => Boolean(p && (p.injuryWeeks ?? 0) === 0));

  const toggleStarter = (player: CareerPlayer) => {
    if ((player.injuryWeeks ?? 0) > 0) return;
    const exists = career.lineupIds.includes(player.id);
    let nextIds: string[];
    if (exists) {
      if (career.lineupIds.length <= 2) return;
      nextIds = career.lineupIds.filter((id) => id !== player.id);
    } else {
      nextIds = [player.id, ...career.lineupIds].slice(0, 5);
    }
    const updated = { ...career, lineupIds: nextIds };
    saveCareer(updated);
    onUpdateCareer(updated);
  };

  const handleBuyPlayer = (sellerTeamId: string, playerId: string) => {
    const res = buyPlayerInCareer(career, sellerTeamId, playerId);
    onUpdateCareer(res.save);
    setTransferFeedback(res.message);
  };

  const handleSellPlayer = (playerId: string) => {
    const res = sellPlayerInCareer(career, playerId);
    onUpdateCareer(res.save);
    setTransferFeedback(res.message);
  };

  const handlePromoteAcademy = (academyId: string) => {
    const updated = promoteAcademyPlayerInSave(career, academyId);
    saveCareer(updated);
    onUpdateCareer(updated);
  };

  const handleReleaseAcademy = (academyId: string) => {
    const updated = releaseAcademyPlayerInSave(career, academyId);
    saveCareer(updated);
    onUpdateCareer(updated);
  };

  const handleSetFormation = (formation: NonNullable<CareerSave['formation']>) => {
    const updated: CareerSave = { ...career, formation };
    saveCareer(updated);
    onUpdateCareer(updated);
  };

  const handleSimLeagueMatch = () => {
    if (!nextFixture) return;
    const simRes = simulateQuickMatchResult(nextFixture.homeTeamId, nextFixture.awayTeamId, true);
    const updated = applyCareerMatchResult(career, nextFixture.id, {
      homeTeamId: nextFixture.homeTeamId,
      awayTeamId: nextFixture.awayTeamId,
      homeScore: simRes.homeScore,
      awayScore: simRes.awayScore,
      durationSeconds: career.matchMinutes * 60,
      endedByGoldenGoal: false,
      stats: { homePossessionTicks: 50, awayPossessionTicks: 50, homeShots: 4, awayShots: 4, homePasses: 10, awayPasses: 10, goals: [] },
    });
    const won =
      (userSide === 'home' && simRes.homeScore > simRes.awayScore) ||
      (userSide === 'away' && simRes.awayScore > simRes.homeScore);
    const draw = simRes.homeScore === simRes.awayScore;
    const prize = won ? DIVISION_META[career.division].matchWinPrize : draw ? DIVISION_META[career.division].matchDrawPrize : 0;
    setLastSimResult({
      label: `${divName} · Matchday ${nextFixture.matchday}`,
      competition: 'league',
      homeTeamId: nextFixture.homeTeamId,
      awayTeamId: nextFixture.awayTeamId,
      homeScore: simRes.homeScore,
      awayScore: simRes.awayScore,
      userSide,
      note: prize > 0 ? `+€${prize}M match bonus` : undefined,
    });
    onUpdateCareer(updated);
  };

  const handleLaunchLeagueMatch = () => {
    if (!nextFixture) return;
    const teamSize = getTeamSizeForStadium(career.stadiumId);
    const oppTeamObj = getTeamById(userSide === 'home' ? nextFixture.awayTeamId : nextFixture.homeTeamId);
    onPlayFixture({
      fixtureId: nextFixture.id,
      homeTeamId: nextFixture.homeTeamId,
      awayTeamId: nextFixture.awayTeamId,
      label: `${divName} · Matchday ${nextFixture.matchday}`,
      userSide,
      competition: 'league',
      homeLineup: userSide === 'home' ? activeLineupPlayers : oppTeamObj.squad.slice().sort((a, b) => b.rating - a.rating),
      awayLineup: userSide === 'away' ? activeLineupPlayers : oppTeamObj.squad.slice().sort((a, b) => b.rating - a.rating),
      settings: {
        stadiumId: career.stadiumId,
        themeId: 'night_stadium',
        teamSize,
        timeLimitSeconds: career.matchMinutes * 60,
        scoreLimit: 0,
        difficulty: career.difficulty,
        extraTimeGoldenGoal: false,
      },
    });
  };

  const handlePlayCupMatch = (cupType: 'champions_league' | 'world_cup', m: CupMatch) => {
    if (!m.homeTeamId || !m.awayTeamId) return;
    const userTeamId = cupType === 'world_cup' ? career.nationalTeamId : career.teamId;
    const side: 'home' | 'away' = m.homeTeamId === userTeamId ? 'home' : 'away';
    const teamSize = getTeamSizeForStadium(cupType === 'world_cup' ? 'world_cup' : career.stadiumId);
    onPlayFixture({
      fixtureId: m.id,
      cupMatchId: m.id,
      competition: cupType,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      label: `${cupType === 'world_cup' ? 'World Cup' : 'Champions League'} · ${m.label}`,
      userSide: side,
      homeLineup: cupType === 'champions_league' && side === 'home' ? activeLineupPlayers : undefined,
      awayLineup: cupType === 'champions_league' && side === 'away' ? activeLineupPlayers : undefined,
      settings: {
        stadiumId: cupType === 'world_cup' ? 'world_cup' : career.stadiumId,
        themeId: cupType === 'world_cup' ? 'world_cup_sun' : 'night_stadium',
        teamSize,
        timeLimitSeconds: career.matchMinutes * 60,
        scoreLimit: 0,
        difficulty: career.difficulty,
        extraTimeGoldenGoal: m.round >= 1,
        penaltiesAfterExtraTime: m.round >= 1,
      },
    });
  };

  const handleSimCupMatch = (cupType: 'champions_league' | 'world_cup', m: CupMatch) => {
    if (!m.homeTeamId || !m.awayTeamId) return;
    const sim = simulateQuickMatchResult(m.homeTeamId, m.awayTeamId, m.round === -1);
    let hs = sim.homeScore;
    let as = sim.awayScore;
    if (m.round >= 1 && hs === as) {
      if (Math.random() < 0.5) hs += 1;
      else as += 1;
    }
    const updated = applyCareerCupMatchResult(career, cupType, m.id, {
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeScore: hs,
      awayScore: as,
      durationSeconds: career.matchMinutes * 60,
      endedByGoldenGoal: false,
      stats: { homePossessionTicks: 50, awayPossessionTicks: 50, homeShots: 4, awayShots: 4, homePasses: 10, awayPasses: 10, goals: [] },
    });
    const cupUpdated = cupType === 'champions_league' ? updated.championsLeague : updated.worldCup;
    const applied = cupUpdated?.matches.find((x) => x.id === m.id);
    const userTeamId = cupType === 'world_cup' ? career.nationalTeamId : career.teamId;
    const side: 'home' | 'away' = m.homeTeamId === userTeamId ? 'home' : 'away';
    setLastSimResult({
      label: `${cupType === 'world_cup' ? 'World Cup' : 'Champions League'} · ${m.label}`,
      competition: cupType,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeScore: applied?.homeScore ?? hs,
      awayScore: applied?.awayScore ?? as,
      userSide: side,
      note:
        cupType === 'champions_league' && applied?.winnerId === career.teamId
          ? m.round === -1
            ? '+€4M UCL win bonus'
            : '+UCL knockout bonus'
          : undefined,
    });
    onUpdateCareer(updated);
  };

  const handleReset = () => {
    clearCareer();
    onUpdateCareer(null);
  };

  const academyList = myClubState?.academy ?? [];

  return (
    <div className="animate-view-in">
      {submodeSwitcher}
      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div className="flex items-center gap-4">
            <TeamCrest team={myTeam} size={56} />
            <div>
              <p className="text-xs font-medium text-slate-400">
                {divName} · {career.seasonLabel} · Day {career.worldDay} · Manager: {career.managerName}
                {isWorldCupSeason(career.seasonNumber) ? ' · 🌍 World Cup Year!' : ''}
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-white leading-none mt-1">
                {myTeam.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-5 text-sm tabular-nums">
            <div>
              <div className="text-[11px] text-slate-400">{divName}</div>
              <div className="font-display text-2xl font-bold text-white">{myPos > 0 ? `#${myPos}` : '—'}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Points</div>
              <div className="font-display text-2xl font-bold text-white">{myRow?.pts ?? 0}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Budget</div>
              <div className="font-display text-2xl font-bold text-[#1DB954]">€{career.budgetMillions}M</div>
            </div>
            <button
              onClick={handleReset}
              title="Start New Career"
              className="p-2 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 mt-5 pb-3 border-b border-white/5 overflow-x-auto">
          {([
            { id: 'overview', label: 'Hub', icon: Calendar },
            { id: 'leagues', label: 'Leagues (11)', icon: Trophy },
            { id: 'cups', label: career.worldCup ? 'UCL & World Cup' : 'Champions League', icon: Globe },
            { id: 'squad', label: 'Squad', icon: Users },
            { id: 'academy', label: `Academy (${academyList.length})`, icon: GraduationCap },
            { id: 'transfers', label: 'Transfers', icon: ShoppingBag },
            { id: 'news', label: 'News & Awards', icon: Newspaper },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === id ? 'bg-[#1DB954] text-[#052E16]' : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* TAB: HUB */}
        {tab === 'overview' && (() => {
          type UpcomingItem = {
            comp: 'league' | 'champions_league' | 'world_cup';
            tabLabel: string;
            label: string;
            homeTeamId: string;
            awayTeamId: string;
            stadium: string;
            accent: string;
            cupMatch?: CupMatch;
          };
          const upcoming: UpcomingItem[] = [];
          if (nextWcMatch && nextWcMatch.homeTeamId && nextWcMatch.awayTeamId) {
            upcoming.push({
              comp: 'world_cup',
              tabLabel: 'World Cup',
              label: `${career.worldCup?.name ?? 'World Cup'} · ${nextWcMatch.label}`,
              homeTeamId: nextWcMatch.homeTeamId,
              awayTeamId: nextWcMatch.awayTeamId,
              stadium: 'World Cup Stadium',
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
              stadium: getTeamById(nextUclMatch.homeTeamId).stadium,
              accent: 'text-amber-300',
              cupMatch: nextUclMatch,
            });
          }
          if (nextFixture) {
            upcoming.push({
              comp: 'league',
              tabLabel: divName,
              label: `${divName} · Matchday ${nextFixture.matchday} of ${career.totalMatchdays}`,
              homeTeamId: nextFixture.homeTeamId,
              awayTeamId: nextFixture.awayTeamId,
              stadium: getTeamById(nextFixture.homeTeamId).stadium,
              accent: 'text-[#1DB954]',
            });
          }

          // Natural default order: World Cup / UCL match if ready, otherwise League
          const activeMatch =
            upcoming.find((u) => u.comp === selectedComp) ?? upcoming[0] ?? null;

          const playActiveMatch = () => {
            if (!activeMatch) return;
            if (activeMatch.comp === 'league') {
              handleLaunchLeagueMatch();
            } else if (activeMatch.cupMatch) {
              handlePlayCupMatch(activeMatch.comp, activeMatch.cupMatch);
            }
          };

          const simActiveMatch = () => {
            if (!activeMatch) return;
            if (activeMatch.comp === 'league') {
              handleSimLeagueMatch();
            } else if (activeMatch.cupMatch) {
              handleSimCupMatch(activeMatch.comp, activeMatch.cupMatch);
            }
          };

          return (
            <div className="mt-6 space-y-5">
              {lastSimResult && (
                <SimulatedResultCard result={lastSimResult} onDismiss={() => setLastSimResult(null)} />
              )}

              <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6">
                {/* Unified Main Match Card (ALL competitions: League, UCL, World Cup) OR Transfer Window */}
                <div className="bg-[#141B23] border border-white/10 rounded-xl p-6 flex flex-col justify-between">
                  {activeMatch && (career.phase !== 'transfer_window' || activeMatch.comp !== 'league') ? (
                    <>
                      <div>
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
                              {upcoming.map((u) => {
                                const isSel = u.comp === activeMatch.comp;
                                return (
                                  <button
                                    key={u.comp}
                                    onClick={() => setSelectedComp(u.comp)}
                                    className={`px-2.5 py-1 rounded text-[10px] font-bold transition cursor-pointer ${
                                      isSel
                                        ? 'bg-[#1DB954] text-[#052E16]'
                                        : 'text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {u.tabLabel}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <div className="mt-6 flex items-center justify-around gap-4">
                          <div className="flex flex-col items-center gap-2">
                            <TeamCrest team={getTeamById(activeMatch.homeTeamId)} size={64} />
                            <span className="font-display text-xl font-bold text-white">
                              {getTeamById(activeMatch.homeTeamId).shortName}
                            </span>
                          </div>
                          <div className="font-display text-3xl font-bold text-slate-500">VS</div>
                          <div className="flex flex-col items-center gap-2">
                            <TeamCrest team={getTeamById(activeMatch.awayTeamId)} size={64} />
                            <span className="font-display text-xl font-bold text-white">
                              {getTeamById(activeMatch.awayTeamId).shortName}
                            </span>
                          </div>
                        </div>
                        <p className="text-center text-xs text-slate-400 mt-4">
                          {activeMatch.stadium} · {career.matchMinutes}m match
                          {activeMatch.comp === 'champions_league'
                            ? ' · Win for UCL prize money'
                            : activeMatch.comp === 'world_cup'
                              ? ' · International duty'
                              : ''}
                        </p>
                      </div>
                      <div className="mt-8 flex flex-col sm:flex-row gap-3">
                        <button
                          onClick={playActiveMatch}
                          className="flex-1 py-3 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-display font-bold text-xl tracking-wide rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          Play Match
                        </button>
                        <button
                          onClick={simActiveMatch}
                          className="py-3 px-5 bg-white/10 hover:bg-white/15 text-white font-medium text-sm rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <FastForward className="w-4 h-4" />
                          Simulate
                        </button>
                      </div>
                    </>
                  ) : career.phase === 'transfer_window' ? (
                    <div className="space-y-4">
                      <div className="text-center">
                        <Trophy className="w-11 h-11 text-amber-400 mx-auto" />
                        <h2 className="font-display text-3xl font-bold text-white mt-2">
                          {career.seasonLabel} Transfer Window Open
                        </h2>
                        <p className="text-xs text-slate-300 mt-1">
                          Finished #{myPos} in {divName} ({myRow?.pts ?? 0} pts). AI clubs have completed deals — make transfers before starting the next season!
                        </p>
                      </div>
                      {career.lastSeasonSummary && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-[#0E141B] rounded-lg p-3.5 border border-white/5">
                          <div className="flex items-center gap-1.5 text-emerald-300">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>
                              {divName}:{' '}
                              {career.lastSeasonSummary.leagueChampions?.[career.division]
                                ? getTeamById(career.lastSeasonSummary.leagueChampions[career.division]).shortName
                                : '—'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-sky-300">
                            <Globe className="w-3.5 h-3.5" />
                            <span>
                              World Cup:{' '}
                              {career.lastSeasonSummary.worldCupChampionId
                                ? getTeamById(career.lastSeasonSummary.worldCupChampionId).shortName
                                : 'Next in S' + Math.ceil(career.seasonNumber / 4) * 4}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-amber-300">
                            <Trophy className="w-3.5 h-3.5" />
                            <span>UCL: {career.lastSeasonSummary.uclChampionId ? getTeamById(career.lastSeasonSummary.uclChampionId).shortName : '—'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-amber-200">
                            <span className="font-bold">Ballon d'Or:</span>
                            <span>{career.lastSeasonSummary.ballonDorWinner?.playerName ?? '—'}</span>
                          </div>
                        </div>
                      )}
                      <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                        <button
                          onClick={() => {
                            setLastSimResult(null);
                            onUpdateCareer(startNextCareerSeason(career));
                          }}
                          className="px-6 py-2.5 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-bold text-sm rounded-lg cursor-pointer"
                        >
                          Start Next Season
                        </button>
                        <button
                          onClick={() => setTab('transfers')}
                          className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white font-semibold text-sm rounded-lg cursor-pointer"
                        >
                          Open Market
                        </button>
                        <button
                          onClick={() => setTab('academy')}
                          className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white font-semibold text-sm rounded-lg cursor-pointer"
                        >
                          Promote Youth
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Mini Standings + Latest Headlines */}
                <div className="space-y-4">
                  <div className="bg-[#141B23] border border-white/10 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display text-xl font-bold text-white">{divName} Table</h3>
                      <button onClick={() => setTab('leagues')} className="text-xs text-[#1DB954] hover:underline cursor-pointer">
                        All 11 Leagues
                      </button>
                    </div>
                    <div className="divide-y divide-white/5 text-xs">
                      {standings.map((row, i) => {
                        const t = getTeamById(row.teamId);
                        const isMe = row.teamId === career.teamId;
                        return (
                          <div key={row.teamId} className={`flex items-center justify-between py-2 px-2 rounded ${isMe ? 'bg-[#1DB954]/10' : ''}`}>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-slate-500 w-4">{i + 1}</span>
                              <TeamCrest team={t} size={18} />
                              <span className={`truncate ${isMe ? 'text-white font-semibold' : 'text-slate-300'}`}>{t.shortName}</span>
                            </div>
                            <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                              <span className="text-slate-500">{row.played}P</span>
                              <span className="text-white font-bold w-6 text-right">{row.pts}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-[#141B23] border border-white/10 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                        <Newspaper className="w-3.5 h-3.5 text-[#1DB954]" /> Latest Headlines
                      </span>
                      <button onClick={() => setTab('news')} className="text-[11px] text-[#1DB954] hover:underline cursor-pointer">
                        View Feed
                      </button>
                    </div>
                    {career.news.slice(0, 3).map((item) => (
                      <div key={item.id} className="text-xs text-slate-300 border-t border-white/5 pt-2 first:border-0 first:pt-0">
                        <span className="font-semibold text-white">{item.headline}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* TAB: 3 LEAGUES */}
        {tab === 'leagues' && (
          <div className="mt-6">
            <DivisionTableCard divisions={career.divisions} initialDivision={career.division} userClubId={career.teamId} />
          </div>
        )}

        {/* TAB: CUPS */}
        {tab === 'cups' && (
          <div className="mt-6 space-y-6">
            {lastSimResult && (
              <SimulatedResultCard result={lastSimResult} onDismiss={() => setLastSimResult(null)} />
            )}
            {career.championsLeague && (
              <CupBracketSection
                cup={career.championsLeague}
                onPlayCupMatch={(m) => handlePlayCupMatch('champions_league', m)}
                onSimCupMatch={(m) => handleSimCupMatch('champions_league', m)}
              />
            )}
            {career.worldCup ? (
              <CupBracketSection
                cup={career.worldCup}
                onPlayCupMatch={(m) => handlePlayCupMatch('world_cup', m)}
                onSimCupMatch={(m) => handleSimCupMatch('world_cup', m)}
              />
            ) : (
              <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 flex items-center gap-3 text-xs text-slate-400">
                <Globe className="w-5 h-5 text-sky-400/60 shrink-0" />
                <span>
                  The World Cup (all 20 top FIFA national teams, 4 groups of 5) takes place every 4 seasons — next edition in Season {Math.ceil(career.seasonNumber / 4) * 4}.
                </span>
              </div>
            )}
          </div>
        )}

        {/* TAB: SQUAD */}
        {tab === 'squad' && (
          <div className="mt-6 bg-[#141B23] border border-white/10 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
              <div>
                <h3 className="font-display text-2xl font-bold text-white">Squad Hub</h3>
                <p className="text-xs text-slate-400">Injured players recover automatically after matchdays. Select up to 5 fit starters.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['1-2-1', '2-1-1', '1-1-2', '2-2'] as const).map((fm) => (
                  <button
                    key={fm}
                    onClick={() => handleSetFormation(fm)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition cursor-pointer ${
                      (career.formation ?? '1-2-1') === fm
                        ? 'bg-[#1DB954]/20 border-[#1DB954] text-[#3BE477]'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {fm}
                  </button>
                ))}
                <span className="text-xs text-[#1DB954] font-medium tabular-nums ml-2">{activeLineupPlayers.length} / 5 Fit Starters</span>
              </div>
            </div>
            <div className="divide-y divide-white/5 mt-2">
              {career.customSquad
                .slice()
                .sort((a, b) => b.rating - a.rating)
                .map((pl) => {
                  const isInj = (pl.injuryWeeks ?? 0) > 0;
                  const isStarter = !isInj && career.lineupIds.includes(pl.id);
                  const st = career.playerStats[pl.id];
                  const saleValue = Math.max(4, Math.round(pl.valueMillions * 0.85));
                  return (
                    <div key={pl.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono tabular-nums text-xs text-slate-500 w-6">#{pl.number}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-white truncate">{pl.name}</span>
                            <InjuryBadge weeks={pl.injuryWeeks} name={pl.injuryName} />
                            {pl.growthDelta ? (
                              <span className={`text-[10px] font-bold ${pl.growthDelta > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {pl.growthDelta > 0 ? `+${pl.growthDelta}` : pl.growthDelta}
                              </span>
                            ) : null}
                          </div>
                          <div className="text-xs text-slate-400 tabular-nums">
                            {pl.position} · {pl.nationality} · {pl.age} yrs
                            {pl.potential ? ` · POT ${pl.potential}` : ''}
                            {st ? ` · ${st.apps}A ${st.goals}G ${st.assists}Ast` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <span className="font-display text-xl font-bold tabular-nums text-white w-8 text-right">{pl.rating}</span>
                        <button
                          onClick={() => toggleStarter(pl)}
                          disabled={isInj}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                            isInj
                              ? 'bg-rose-500/10 text-rose-300/60 cursor-not-allowed'
                              : isStarter
                                ? 'bg-[#1DB954] text-[#052E16] cursor-pointer'
                                : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer'
                          }`}
                        >
                          {isInj ? 'Out' : isStarter ? 'Starter' : 'Bench'}
                        </button>
                        <button
                          onClick={() => handleSellPlayer(pl.id)}
                          disabled={career.customSquad.length <= 5}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                            career.customSquad.length > 5
                              ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer'
                              : 'bg-white/5 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          Sell €{saleValue}M
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* TAB: YOUTH ACADEMY */}
        {tab === 'academy' && (
          <div className="mt-6 bg-[#141B23] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="pb-3 border-b border-white/10">
              <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-sky-400" />
                Youth Academy
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Promote rising academy prospects to your first team for free. New youth talents emerge every season!
              </p>
            </div>
            {academyList.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No prospects currently in the academy. New youth intake arrives next season!</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {academyList.map((ap) => (
                  <div key={ap.id} className="p-4 rounded-xl bg-[#0E141B] border border-white/10 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white truncate">{ap.name}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300">{ap.position}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                        Age {ap.age} · {ap.nationality} · OVR <strong className="text-white">{ap.rating}</strong> · POT{' '}
                        <strong className="text-[#3BE477]">{ap.potential}</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handlePromoteAcademy(ap.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Promote
                      </button>
                      <button
                        onClick={() => handleReleaseAcademy(ap.id)}
                        title="Release prospect"
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: TRANSFERS */}
        {tab === 'transfers' && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6">
            <div className="bg-[#141B23] border border-white/10 rounded-xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">Transfer Market</h3>
                  <p className="text-xs text-slate-400">
                    Budget: <span className="text-[#1DB954] font-semibold tabular-nums">€{career.budgetMillions}M</span>
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {(['ALL', 'FWD', 'MID', 'DEF', 'GK'] as const).map((pos) => (
                    <button
                      key={pos}
                      onClick={() => setPosFilter(pos)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        posFilter === pos ? 'bg-[#1DB954] text-[#052E16]' : 'bg-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              {transferFeedback && (
                <div className="mt-3 px-3.5 py-2 rounded-lg bg-[#1DB954]/15 border border-[#1DB954]/40 text-xs text-white">
                  {transferFeedback}
                </div>
              )}

              <div className="divide-y divide-white/5 mt-2 max-h-[500px] overflow-y-auto pr-1">
                {transferPool.map(({ player, sellerTeamId, sellerName, division }) => {
                  const canAfford = career.budgetMillions >= player.valueMillions;
                  return (
                    <div key={`${sellerTeamId}_${player.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <div className="font-medium text-white truncate">{player.name}</div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          {player.position} · {sellerName} ({DIVISION_META[division].shortName}) · {player.age} yrs
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-display text-xl font-bold text-white">{player.rating}</span>
                        <span className="font-mono text-xs text-slate-300 w-12 text-right">€{player.valueMillions}M</span>
                        <button
                          onClick={() => handleBuyPlayer(sellerTeamId, player.id)}
                          disabled={!canAfford}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                            canAfford
                              ? 'bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] cursor-pointer'
                              : 'bg-white/5 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Sign
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-3">
              <h4 className="font-display text-xl font-bold text-white">Recent World Transfers</h4>
              {career.transfers.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">AI clubs complete deals during every post-season transfer window.</p>
              ) : (
                <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                  {career.transfers.map((tr) => (
                    <div key={tr.id} className="p-3 rounded-lg bg-[#0E141B] border border-white/5 text-xs space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">{tr.playerName} ({tr.rating})</span>
                        <span className="font-mono text-[#3BE477] font-bold">€{tr.feeMillions}M</span>
                      </div>
                      <div className="text-slate-400">
                        {getTeamById(tr.fromTeamId).shortName} → {getTeamById(tr.toTeamId).shortName} · {tr.seasonLabel}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: NEWS & BALLON D'OR */}
        {tab === 'news' && (
          <div className="mt-6">
            <NewsAndAwardsSection
              news={career.news}
              ballonDorHistory={career.ballonDorHistory}
              trophies={(career.trophies ?? []).map((t) => ({ label: t.name, sub: t.season }))}
            />
          </div>
        )}
      </div>
    </div>
  );
};
