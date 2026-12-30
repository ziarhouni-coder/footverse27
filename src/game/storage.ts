import {
  BotDifficulty,
  BracketMatch,
  CareerSave,
  CupGroup,
  DivisionId,
  DivisionState,
  LeagueId,
  MatchResult,
  NewsItem,
  StadiumId,
  StandingRow,
  TournamentFormat,
  TournamentSave,
  TournamentType,
} from '../shared/types';
import { getClubTeams, getNationalTeams, getTeamById } from '../shared/teamsData';
import { simulateQuickMatchResult } from '../shared/pitchPhysics';

const CAREER_KEY = 'footverse27_career_v1';
const LEGACY_CAREER_KEY = 'touchline27_career_v1';
const TOURNAMENT_KEY = 'footverse27_tournament_v1';
const LEGACY_TOURNAMENT_KEY = 'touchline27_tournament_v1';
const PLAYER_CAREER_KEY = 'footverse27_player_career_v1';
const SETTINGS_KEY = 'footverse27_settings_v1';
const PROFILE_KEY = 'footverse27_profile_v1';

let persistenceEnabled = false;

export function setPersistenceEnabled(enabled: boolean): void {
  persistenceEnabled = enabled;
}

export function isPersistenceEnabled(): boolean {
  return persistenceEnabled;
}

import type { LifetimeProfile, MatchResult as MR, PlayerCareerSave, UserSettings } from '../shared/types';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  language: 'en',
  masterVolume: 85,
  musicVolume: 40,
  sfxVolume: 90,
  muted: false,
  defaultMatchMinutes: 3,
  sensitivity: 1.0,
  visualEffects: true,
  graphicsQuality: 'high',
  reducedEffects: false,
  showMobileControls: 'auto',
  uiScale: 1.0,
  highContrastIndicators: false,
  colorFriendlyMarkers: false,
};

export const DEFAULT_PROFILE: LifetimeProfile = {
  displayName: 'Player',
  avatarColor: '#1DB954',
  avatarEmoji: '⚽',
  preferredTeamId: 'real_madrid',
  badge: 'starter',
  matchesPlayed: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goals: 0,
  assists: 0,
  penaltiesWon: 0,
  trophies: [],
};

export function loadUserSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_USER_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return { ...DEFAULT_USER_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_USER_SETTINGS };
  }
}

export function saveUserSettings(settings: UserSettings): void {
  if (!persistenceEnabled) return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function resetUserSettingsOnly(): UserSettings {
  const fresh = { ...DEFAULT_USER_SETTINGS };
  saveUserSettings(fresh);
  return fresh;
}

export function loadProfile(): LifetimeProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<LifetimeProfile>;
    return { ...DEFAULT_PROFILE, ...parsed, trophies: Array.isArray(parsed.trophies) ? parsed.trophies : [] };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile: LifetimeProfile): void {
  if (!persistenceEnabled) return;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function recordMatchIntoProfile(
  profile: LifetimeProfile,
  result: MR,
  userSide: 'home' | 'away',
  trophyName?: string
): LifetimeProfile {
  const userScore = userSide === 'home' ? result.homeScore : result.awayScore;
  const oppScore = userSide === 'home' ? result.awayScore : result.homeScore;
  const wonByPen = result.penaltyWinner === userSide;
  const won = userScore > oppScore || wonByPen;
  const drawn = userScore === oppScore && !result.penaltyWinner;
  const lost = !won && !drawn;
  const userGoals = result.stats.goals.filter((g) => g.side === userSide && !g.ownGoal).length;
  const userAssists = result.stats.goals.filter((g) => g.side === userSide && !g.ownGoal && Boolean(g.assistName)).length;
  const trophies = trophyName && !profile.trophies.includes(trophyName) ? [...profile.trophies, trophyName] : profile.trophies;

  const next: LifetimeProfile = {
    ...profile,
    matchesPlayed: profile.matchesPlayed + 1,
    wins: profile.wins + (won ? 1 : 0),
    draws: profile.draws + (drawn ? 1 : 0),
    losses: profile.losses + (lost ? 1 : 0),
    goals: profile.goals + userGoals,
    assists: profile.assists + userAssists,
    penaltiesWon: profile.penaltiesWon + (wonByPen ? 1 : 0),
    trophies,
  };
  saveProfile(next);
  return next;
}

export function loadPlayerCareer(): PlayerCareerSave | null {
  try {
    const raw = localStorage.getItem(PLAYER_CAREER_KEY);
    return raw ? ensurePlayerCareerWorld(JSON.parse(raw) as PlayerCareerSave) : null;
  } catch {
    return null;
  }
}

export function savePlayerCareer(save: PlayerCareerSave): void {
  save.updatedAt = Date.now();
  if (!persistenceEnabled) return;
  try {
    localStorage.setItem(PLAYER_CAREER_KEY, JSON.stringify(save));
  } catch {
    // ignore
  }
}

export function clearPlayerCareer(): void {
  if (!persistenceEnabled) return;
  localStorage.removeItem(PLAYER_CAREER_KEY);
}

export function loadCareer(): CareerSave | null {
  try {
    const raw = localStorage.getItem(CAREER_KEY) ?? localStorage.getItem(LEGACY_CAREER_KEY);
    if (!raw) return null;
    const parsed = ensureCareerWorld(JSON.parse(raw) as CareerSave);
    if (!localStorage.getItem(CAREER_KEY)) {
      localStorage.setItem(CAREER_KEY, raw);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveCareer(save: CareerSave): void {
  save.updatedAt = Date.now();
  if (!persistenceEnabled) return;
  try {
    localStorage.setItem(CAREER_KEY, JSON.stringify(save));
  } catch {
    // ignore storage errors
  }
}

export function clearCareer(): void {
  if (!persistenceEnabled) return;
  localStorage.removeItem(CAREER_KEY);
  localStorage.removeItem(LEGACY_CAREER_KEY);
}

export function loadTournament(): TournamentSave | null {
  try {
    const raw = localStorage.getItem(TOURNAMENT_KEY) ?? localStorage.getItem(LEGACY_TOURNAMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TournamentSave;
    if (!localStorage.getItem(TOURNAMENT_KEY)) {
      localStorage.setItem(TOURNAMENT_KEY, raw);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveTournament(save: TournamentSave): void {
  if (!persistenceEnabled) return;
  try {
    localStorage.setItem(TOURNAMENT_KEY, JSON.stringify(save));
  } catch {
    // ignore
  }
}

export function clearTournament(): void {
  if (!persistenceEnabled) return;
  localStorage.removeItem(TOURNAMENT_KEY);
  localStorage.removeItem(LEGACY_TOURNAMENT_KEY);
}

/* ==================== CAREER WORLD IMPORTS ==================== */
import {
  applyCupMatchResult,
  awardUclPrizeForMatch,
  buildInitialDivisionsAndWorld,
  buildPromotedDivisions,
  buildSingleRoundRobinMatchesForIds,
  computeBallonDor,
  createChampionsLeagueFromStandings,
  createNewsItem,
  createWorldCupTournament,
  DIVISION_META,
  DIVISION_ORDER,
  emptyStandings,
  generateRealisticPlayerOffers,
  getDivisionName,
  getSeasonLabel,
  isTop5League,
  isWorldCupSeason,
  matchNationalTeamIdForCountry,
  prependNews,
  progressWorldForNewSeason,
  promoteAcademyPlayerInSave,
  releaseAcademyPlayerInSave,
  runAiTransfers,
  simulateOtherCupMatches,
  simulateWorldRound,
  sortStandings,
} from './careerWorld';

function cloneDivisions(divisions: Record<DivisionId, DivisionState>): Record<DivisionId, DivisionState> {
  const next = {} as Record<DivisionId, DivisionState>;
  for (const d of DIVISION_ORDER) {
    if (!divisions[d]) continue;
    next[d] = {
      ...divisions[d],
      fixtures: divisions[d].fixtures.map((f) => ({ ...f })),
      standings: divisions[d].standings.map((r) => ({ ...r })),
    };
  }
  return next;
}

export {
  DIVISION_META,
  DIVISION_ORDER,
  ensureCareerWorld,
  ensurePlayerCareerWorld,
  getDivisionName,
  isWorldCupSeason,
  promoteAcademyPlayerInSave,
  releaseAcademyPlayerInSave,
  sortStandings,
};

function ensureCareerWorld(save: CareerSave): CareerSave {
  if (
    save.divisions &&
    save.worldClubs &&
    save.divisions.premier_league &&
    save.divisions.greek_super &&
    Object.keys(save.worldClubs).length >= 64 &&
    save.worldClubs[save.teamId]
  ) {
    return {
      ...save,
      seasonNumber: save.seasonNumber ?? 1,
      worldDay: save.worldDay ?? 1,
      phase: save.phase ?? (save.completed ? 'transfer_window' : 'season'),
      transfers: Array.isArray(save.transfers) ? save.transfers : [],
      news: Array.isArray(save.news) ? save.news : [],
      ballonDorHistory: Array.isArray(save.ballonDorHistory) ? save.ballonDorHistory : [],
      championsLeague: save.championsLeague ?? null,
      worldCup: save.worldCup ?? null,
      customSquad: save.worldClubs[save.teamId].squad,
    };
  }

  const init = buildInitialDivisionsAndWorld();
  const division = init.worldClubs[save.teamId]?.division ?? 'premier_league';
  const divState = init.divisions[division];
  const ucl = createChampionsLeagueFromStandings(init.divisions, save.seasonLabel || '2026/27', save.teamId, true);
  const myClub = init.worldClubs[save.teamId] ?? Object.values(init.worldClubs)[0];
  const lineup = myClub.squad
    .slice()
    .sort((a, b) => b.rating - a.rating)
    .filter((p) => p.position !== 'GK')
    .slice(0, 4)
    .map((p) => p.id);

  return {
    ...save,
    division,
    seasonNumber: save.seasonNumber ?? 1,
    worldDay: save.worldDay ?? 1,
    phase: save.completed ? 'transfer_window' : 'season',
    divisions: init.divisions,
    worldClubs: init.worldClubs,
    fixtures: divState.fixtures,
    standings: divState.standings,
    totalMatchdays: Math.max(...divState.fixtures.map((f) => f.matchday)),
    currentMatchday: save.currentMatchday ?? 1,
    championsLeague: ucl,
    worldCup: null,
    nationalTeamId: save.nationalTeamId ?? matchNationalTeamIdForCountry(getTeamById(save.teamId).country),
    budgetMillions: myClub.budgetMillions,
    customSquad: myClub.squad,
    lineupIds: save.lineupIds?.length ? save.lineupIds : lineup,
    transfers: [],
    news: init.news,
    ballonDorHistory: [],
  };
}

function ensurePlayerCareerWorld(save: PlayerCareerSave): PlayerCareerSave {
  if (
    save.divisions &&
    save.worldClubs &&
    save.divisions.premier_league &&
    save.divisions.greek_super &&
    Object.keys(save.worldClubs).length >= 64 &&
    save.worldClubs[save.clubId]
  ) {
    return {
      ...save,
      seasonNumber: save.seasonNumber ?? 1,
      worldDay: save.worldDay ?? 1,
      seasonGoals: save.seasonGoals ?? save.goals ?? 0,
      seasonAssists: save.seasonAssists ?? save.assists ?? 0,
      seasonApps: save.seasonApps ?? save.appearances ?? 0,
      injuryWeeks: save.injuryWeeks ?? 0,
      phase: save.phase ?? (save.completed ? 'transfer_window' : 'season'),
      playerStats: save.playerStats ?? {},
      transferOffers: Array.isArray(save.transferOffers) ? save.transferOffers : [],
      transfers: Array.isArray(save.transfers) ? save.transfers : [],
      news: Array.isArray(save.news) ? save.news : [],
      ballonDorHistory: Array.isArray(save.ballonDorHistory) ? save.ballonDorHistory : [],
      championsLeague: save.championsLeague ?? null,
      worldCup: save.worldCup ?? null,
      nationalTeamId: save.nationalTeamId ?? matchNationalTeamIdForCountry(save.nationality),
    };
  }

  const init = buildInitialDivisionsAndWorld();
  const division = init.worldClubs[save.clubId]?.division ?? 'premier_league';
  const divState = init.divisions[division];
  const ucl = createChampionsLeagueFromStandings(init.divisions, save.seasonLabel || '2026/27', save.clubId, true);

  return {
    ...save,
    division,
    seasonNumber: save.seasonNumber ?? 1,
    worldDay: save.worldDay ?? 1,
    seasonGoals: save.goals ?? 0,
    seasonAssists: save.assists ?? 0,
    seasonApps: save.appearances ?? 0,
    injuryWeeks: 0,
    phase: save.completed ? 'transfer_window' : 'season',
    divisions: init.divisions,
    worldClubs: init.worldClubs,
    fixtures: divState.fixtures,
    standings: divState.standings,
    totalMatchdays: Math.max(...divState.fixtures.map((f) => f.matchday)),
    currentMatchday: 1,
    championsLeague: ucl,
    worldCup: null,
    nationalTeamId: save.nationalTeamId ?? matchNationalTeamIdForCountry(save.nationality),
    playerStats: {},
    transferOffers: [],
    transfers: [],
    news: init.news,
    ballonDorHistory: [],
  };
}

function applyFixtureToStandings(standings: StandingRow[], homeId: string, awayId: string, hs: number, as: number): void {
  const home = standings.find((r) => r.teamId === homeId);
  const away = standings.find((r) => r.teamId === awayId);
  if (!home || !away) return;
  home.played++;
  away.played++;
  home.gf += hs;
  home.ga += as;
  away.gf += as;
  away.ga += hs;
  if (hs > as) {
    home.won++;
    home.pts += 3;
    away.lost++;
  } else if (as > hs) {
    away.won++;
    away.pts += 3;
    home.lost++;
  } else {
    home.drawn++;
    away.drawn++;
    home.pts += 1;
    away.pts += 1;
  }
}

export function createCareerSave(opts: {
  teamId: string;
  leagueId: LeagueId;
  managerName: string;
  nationalTeamId?: string;
  difficulty: BotDifficulty;
  stadiumId: StadiumId;
  matchMinutes: number;
}): CareerSave {
  const team = getTeamById(opts.teamId);
  const { divisions, worldClubs, news } = buildInitialDivisionsAndWorld();
  const division = worldClubs[team.id]?.division ?? 'premier_league';
  const divState = divisions[division];
  const totalMatchdays = Math.max(...divState.fixtures.map((f) => f.matchday));
  const clubState = worldClubs[team.id];
  const sortedSquad = [...clubState.squad].sort((a, b) => b.rating - a.rating);
  const lineupIds = sortedSquad.filter((p) => p.position !== 'GK').slice(0, 4).map((p) => p.id);
  const ucl = createChampionsLeagueFromStandings(divisions, '2026/27', team.id, true);
  const nationalTeamId = opts.nationalTeamId ?? matchNationalTeamIdForCountry(team.country);

  const save: CareerSave = {
    id: `career_${Date.now()}`,
    leagueId: opts.leagueId,
    division,
    teamId: team.id,
    nationalTeamId,
    managerName: opts.managerName.trim() || 'Manager',
    seasonLabel: '2026/27',
    seasonNumber: 1,
    worldDay: 1,
    budgetMillions: clubState.budgetMillions,
    currentMatchday: 1,
    totalMatchdays,
    phase: 'season',
    fixtures: divState.fixtures,
    standings: divState.standings,
    divisions,
    worldClubs,
    championsLeague: ucl,
    worldCup: null,
    lineupIds,
    customSquad: clubState.squad,
    playerStats: {},
    transfers: [],
    news,
    ballonDorHistory: [],
    trophies: [],
    formation: '1-2-1',
    completed: false,
    difficulty: opts.difficulty,
    matchMinutes: opts.matchMinutes,
    stadiumId: opts.stadiumId,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  saveCareer(save);
  return save;
}

function finalizeCareerSeasonIfNeeded(save: CareerSave): CareerSave {
  const next = { ...save };
  const userDiv = next.divisions[next.division];
  const myChampId = sortStandings(userDiv.standings)[0]?.teamId;
  next.completed = true;
  next.championTeamId = myChampId;

  const extraNews: NewsItem[] = [];
  const divMeta = DIVISION_META[next.division];

  // Award Division Champion prize & trophy
  if (myChampId === next.teamId) {
    const trophies = [...(next.trophies ?? [])];
    const title = `${divMeta.name} Champion`;
    if (!trophies.some((tr) => tr.season === next.seasonLabel && tr.name === title)) {
      trophies.push({ name: title, season: next.seasonLabel, teamId: next.teamId });
    }
    next.trophies = trophies;
    const wc = next.worldClubs[next.teamId];
    if (wc) {
      wc.budgetMillions += divMeta.championPrize;
      next.budgetMillions = wc.budgetMillions;
    }
    extraNews.push(
      createNewsItem(
        next.seasonLabel,
        next.worldDay,
        'league',
        `${getTeamById(next.teamId).name} lift ${divMeta.name}!`,
        `Your club wins ${divMeta.name} and receives €${divMeta.championPrize}M in prize money!`,
        next.teamId
      )
    );
  }

  // Simulate any remaining Champions League matches so bracket finishes cleanly
  if (next.championsLeague && !next.championsLeague.completed) {
    const simUcl = simulateOtherCupMatches(next.championsLeague);
    next.championsLeague = simUcl.cup;
    extraNews.push(...simUcl.news.map((n) => ({ ...n, day: next.worldDay })));
  }

  // Quadrennial World Cup: spawn on season 4, 8, 12...
  if (isWorldCupSeason(next.seasonNumber) && !next.worldCup) {
    const wcCup = createWorldCupTournament(next.seasonLabel, next.nationalTeamId);
    next.worldCup = wcCup;
    extraNews.push(
      createNewsItem(
        next.seasonLabel,
        next.worldDay,
        'cup',
        `${wcCup.name} Begins!`,
        `All 20 top FIFA national teams enter the ${wcCup.name} (4 groups of 5). Lead ${getTeamById(next.nationalTeamId ?? 'spain').name} to global glory!`,
        next.nationalTeamId
      )
    );
  } else if (next.worldCup && !next.worldCup.completed) {
    const simWc = simulateOtherCupMatches(next.worldCup);
    next.worldCup = simWc.cup;
    extraNews.push(...simWc.news.map((n) => ({ ...n, day: next.worldDay })));
  }

  // Compute Ballon d'Or across ALL 3 leagues + UCL + World Cup
  const ballon = computeBallonDor({
    seasonLabel: next.seasonLabel,
    divisions: next.divisions,
    worldClubs: next.worldClubs,
    playerStats: next.playerStats,
    championsLeague: next.championsLeague,
    worldCup: next.worldCup,
  });
  next.ballonDorHistory = [ballon, ...(next.ballonDorHistory ?? [])];
  if (ballon.winner) {
    extraNews.push(
      createNewsItem(
        next.seasonLabel,
        next.worldDay,
        'award',
        `Ballon d'Or Winner: ${ballon.winner.playerName}!`,
        `${ballon.winner.playerName} (${getTeamById(ballon.winner.teamId).shortName}) claims the ${next.seasonLabel} Ballon d'Or with ${ballon.winner.goals}G / ${ballon.winner.assists}A${ballon.winner.trophies.length ? ` & ${ballon.winner.trophies.join(', ')}` : ''}.`,
        ballon.winner.teamId
      )
    );
  }

  // Run AI-to-AI transfers inside the transfer window
  const aiDeals = runAiTransfers(next.worldClubs, next.seasonLabel, next.worldDay, next.teamId);
  next.worldClubs = aiDeals.worldClubs;
  next.transfers = [...aiDeals.transfers, ...(next.transfers ?? [])].slice(0, 60);
  extraNews.push(...aiDeals.news);

  const leagueChampions: Record<string, string> = {};
  for (const d of DIVISION_ORDER) {
    const ch = next.divisions[d] ? sortStandings(next.divisions[d].standings)[0]?.teamId : undefined;
    if (ch) leagueChampions[d] = ch;
  }
  next.lastSeasonSummary = {
    seasonLabel: next.seasonLabel,
    promotedToA: [],
    relegatedToB: [],
    promotedToB: [],
    relegatedToC: [],
    leagueChampions,
    uclChampionId: next.championsLeague?.championTeamId,
    worldCupChampionId: next.worldCup?.championTeamId,
    ballonDorWinner: ballon.winner,
    retiredPlayers: [],
    budgetEarned: myChampId === next.teamId ? divMeta.championPrize : 0,
  };

  next.phase = 'transfer_window';
  next.news = prependNews(next.news, extraNews);
  return next;
}

export function applyCareerMatchResult(rawSave: CareerSave, fixtureId: string, result: MatchResult): CareerSave {
  const save = ensureCareerWorld(rawSave);
  const divId = save.division;
  const targetOrig = save.divisions[divId].fixtures.find((f) => f.id === fixtureId);
  if (!targetOrig || targetOrig.played) return save;

  const divisions = cloneDivisions(save.divisions);
  const worldClubs = Object.fromEntries(
    Object.entries(save.worldClubs).map(([id, wc]) => [id, { ...wc, squad: wc.squad.map((p) => ({ ...p })), academy: wc.academy.map((a) => ({ ...a })) }])
  );
  const playerStats = { ...save.playerStats };

  const target = divisions[divId].fixtures.find((f) => f.id === fixtureId)!;
  target.played = true;
  target.homeScore = result.homeScore;
  target.awayScore = result.awayScore;
  applyFixtureToStandings(divisions[divId].standings, target.homeTeamId, target.awayTeamId, result.homeScore, result.awayScore);

  const myClub = worldClubs[save.teamId];
  const userLineupIds = save.lineupIds ?? [];
  for (const pid of userLineupIds) {
    const p = myClub.squad.find((sp) => sp.id === pid);
    if (!p) continue;
    const existing = playerStats[p.id] ?? { playerId: p.id, name: p.name, teamId: save.teamId, goals: 0, assists: 0, apps: 0 };
    playerStats[p.id] = { ...existing, apps: existing.apps + 1 };
  }

  for (const goal of result.stats.goals) {
    if (goal.ownGoal) continue;
    const isUserGoal =
      (goal.side === 'home' && target.homeTeamId === save.teamId) ||
      (goal.side === 'away' && target.awayTeamId === save.teamId);
    if (!isUserGoal) continue;
    const player = myClub.squad.find((p) => p.name === goal.scorerName || p.shortName === goal.scorerShortName);
    if (player) {
      const existing = playerStats[player.id] ?? { playerId: player.id, name: player.name, teamId: save.teamId, goals: 0, assists: 0, apps: 0 };
      playerStats[player.id] = { ...existing, goals: existing.goals + 1 };
    }
    if (goal.assistName) {
      const assister = myClub.squad.find((p) => p.name === goal.assistName || p.shortName === goal.assistName);
      if (assister) {
        const existingA = playerStats[assister.id] ?? { playerId: assister.id, name: assister.name, teamId: save.teamId, goals: 0, assists: 0, apps: 0 };
        playerStats[assister.id] = { ...existingA, assists: existingA.assists + 1 };
      }
    }
  }

  const userWon =
    (target.homeTeamId === save.teamId && result.homeScore > result.awayScore) ||
    (target.awayTeamId === save.teamId && result.awayScore > result.homeScore);
  const draw = result.homeScore === result.awayScore;
  const meta = DIVISION_META[divId];
  myClub.budgetMillions += userWon ? meta.matchWinPrize : draw ? meta.matchDrawPrize : 0;

  const nextDay = (save.worldDay ?? 1) + 7;
  const roundSim = simulateWorldRound({
    divisions,
    worldClubs,
    playerStats,
    matchday: target.matchday,
    seasonLabel: save.seasonLabel,
    worldDay: nextDay,
    userTeamId: save.teamId,
    skipFixtureId: fixtureId,
  });

  const userDiv = roundSim.divisions[divId];
  const nextClub = roundSim.worldClubs[save.teamId];
  const nextUnplayed = userDiv.fixtures.find((f) => !f.played && (f.homeTeamId === save.teamId || f.awayTeamId === save.teamId));

  // Auto-clean injured players from active starters
  const healthyLineup = save.lineupIds.filter((id) => {
    const pl = nextClub.squad.find((p) => p.id === id);
    return pl && (pl.injuryWeeks ?? 0) === 0;
  });

  let next: CareerSave = {
    ...save,
    worldDay: nextDay,
    divisions: roundSim.divisions,
    worldClubs: roundSim.worldClubs,
    fixtures: userDiv.fixtures,
    standings: userDiv.standings,
    playerStats: roundSim.playerStats,
    budgetMillions: nextClub.budgetMillions,
    customSquad: nextClub.squad,
    lineupIds: healthyLineup.length >= 2 ? healthyLineup : nextClub.squad.filter((p) => (p.injuryWeeks ?? 0) === 0).slice(0, 4).map((p) => p.id),
    news: prependNews(save.news, roundSim.news),
    currentMatchday: nextUnplayed ? nextUnplayed.matchday : save.totalMatchdays,
    updatedAt: Date.now(),
  };

  if (!nextUnplayed) {
    next = finalizeCareerSeasonIfNeeded(next);
  }

  saveCareer(next);
  return next;
}

export function applyCareerCupMatchResult(
  rawSave: CareerSave,
  cupType: 'champions_league' | 'world_cup',
  matchId: string,
  result: MatchResult,
  penalties?: { homePenScore: number; awayPenScore: number }
): CareerSave {
  const save = ensureCareerWorld(rawSave);
  const cup = cupType === 'champions_league' ? save.championsLeague : save.worldCup;
  if (!cup) return save;
  const match = cup.matches.find((m) => m.id === matchId);
  if (!match || match.played) return save;

  const isGroupStage = match.round === -1;
  const updatedCup0 = applyCupMatchResult(cup, matchId, result.homeScore, result.awayScore, penalties);
  const appliedMatch = updatedCup0.matches.find((m) => m.id === matchId)!;
  let nextClubs = save.worldClubs;
  const extraNews: NewsItem[] = [];

  if (cupType === 'champions_league') {
    nextClubs = awardUclPrizeForMatch(nextClubs, updatedCup0, appliedMatch, appliedMatch.winnerId);
    if (isGroupStage && appliedMatch.winnerId === save.teamId) {
      extraNews.push(
        createNewsItem(
          save.seasonLabel,
          save.worldDay,
          'cup',
          `${getTeamById(save.teamId).shortName} win in ${appliedMatch.label}!`,
          `Group stage victory earns €4M for your transfer budget.`,
          save.teamId
        )
      );
    } else if (!isGroupStage && appliedMatch.winnerId === save.teamId) {
      const prizeLabel =
        appliedMatch.round === 3 ? '€55M Champion Bonus' : appliedMatch.round === 2 ? '€20M SF Bonus' : '€12M QF Bonus';
      extraNews.push(
        createNewsItem(
          save.seasonLabel,
          save.worldDay,
          'cup',
          `${getTeamById(save.teamId).shortName} advance in Champions League!`,
          `Huge knockout victory earns ${prizeLabel} for your transfer budget.`,
          save.teamId
        )
      );
    }
  }

  let finalCup = updatedCup0;
  if (isGroupStage) {
    // Sim all other AI group matches on the same matchday across Groups A, B, and C
    for (const m of [...finalCup.matches]) {
      if (
        m.round === -1 &&
        m.matchday === match.matchday &&
        !m.played &&
        m.homeTeamId &&
        m.awayTeamId &&
        m.homeTeamId !== cup.userTeamId &&
        m.awayTeamId !== cup.userTeamId
      ) {
        const res = simulateQuickMatchResult(m.homeTeamId, m.awayTeamId, true);
        finalCup = applyCupMatchResult(finalCup, m.id, res.homeScore, res.awayScore);
        const am = finalCup.matches.find((x) => x.id === m.id)!;
        if (cupType === 'champions_league') {
          nextClubs = awardUclPrizeForMatch(nextClubs, finalCup, am, am.winnerId);
        }
      }
    }
    if (finalCup.stage === 'knockout' && cup.stage === 'groups') {
      const isFour = (finalCup.groups?.length ?? 0) === 4;
      const best = (finalCup.thirdPlaceRanking ?? []).filter((t) => t.qualified).map((t) => getTeamById(t.teamId).shortName);
      extraNews.push(
        createNewsItem(
          save.seasonLabel,
          save.worldDay,
          'cup',
          `${finalCup.name} Quarter-Finals Set!`,
          isFour
            ? `Top 2 from Groups A, B, C & D advance to the Quarter-Finals!`
            : `Top 2 from Groups A, B & C plus best 3rd-place teams ${best.join(' & ')} advance to the knockouts!`
        )
      );
    }
  } else {
    const userAlive = appliedMatch.winnerId === cup.userTeamId;
    if (!userAlive) {
      const simRest = simulateOtherCupMatches(updatedCup0);
      finalCup = simRest.cup;
      extraNews.push(...simRest.news.map((n) => ({ ...n, day: save.worldDay })));
    } else {
      for (const m of [...finalCup.matches]) {
        if (m.round === appliedMatch.round && !m.played && m.homeTeamId && m.awayTeamId && m.homeTeamId !== cup.userTeamId && m.awayTeamId !== cup.userTeamId) {
          const res = simulateQuickMatchResult(m.homeTeamId, m.awayTeamId, false);
          finalCup = applyCupMatchResult(finalCup, m.id, res.homeScore, res.awayScore);
          const am = finalCup.matches.find((x) => x.id === m.id)!;
          if (cupType === 'champions_league' && am.winnerId) {
            nextClubs = awardUclPrizeForMatch(nextClubs, finalCup, am, am.winnerId);
          }
        }
      }
    }
  }

  const trophies = [...(save.trophies ?? [])];
  if (finalCup.completed && finalCup.championTeamId === cup.userTeamId) {
    const tName = cupType === 'world_cup' ? finalCup.name : 'Champions League';
    if (!trophies.some((t) => t.name === tName && t.season === save.seasonLabel)) {
      trophies.push({ name: tName, season: save.seasonLabel, teamId: cup.userTeamId! });
    }
    extraNews.push(
      createNewsItem(
        save.seasonLabel,
        save.worldDay,
        'cup',
        `CHAMPIONS! ${getTeamById(cup.userTeamId!).name} win ${tName}!`,
        cupType === 'world_cup'
          ? `Incredible triumph on the biggest international stage!`
          : `European glory and €55M champion prize money secured!`,
        cup.userTeamId
      )
    );
  }

  const next: CareerSave = {
    ...save,
    worldClubs: nextClubs,
    budgetMillions: nextClubs[save.teamId]?.budgetMillions ?? save.budgetMillions,
    championsLeague: cupType === 'champions_league' ? finalCup : save.championsLeague,
    worldCup: cupType === 'world_cup' ? finalCup : save.worldCup,
    trophies,
    news: prependNews(save.news, extraNews),
    updatedAt: Date.now(),
  };

  saveCareer(next);
  return next;
}

export function buyPlayerInCareer(rawSave: CareerSave, sellerTeamId: string, playerId: string): { save: CareerSave; message: string } {
  const save = ensureCareerWorld(rawSave);
  const seller = save.worldClubs[sellerTeamId];
  const buyer = save.worldClubs[save.teamId];
  if (!seller || !buyer) return { save, message: 'Club not found.' };
  if (seller.squad.length <= 5) return { save, message: `${getTeamById(sellerTeamId).shortName} cannot sell below 5 players.` };
  const player = seller.squad.find((p) => p.id === playerId);
  if (!player) return { save, message: 'Player is no longer available.' };
  if (buyer.budgetMillions < player.valueMillions) {
    return { save, message: `Insufficient budget for ${player.shortName} (€${player.valueMillions}M needed).` };
  }

  const fee = player.valueMillions;
  const nextWorld = {
    ...save.worldClubs,
    [sellerTeamId]: {
      ...seller,
      budgetMillions: seller.budgetMillions + fee,
      squad: seller.squad.filter((p) => p.id !== playerId),
    },
    [save.teamId]: {
      ...buyer,
      budgetMillions: buyer.budgetMillions - fee,
      squad: [{ ...player, injuryWeeks: 0, injuryName: undefined }, ...buyer.squad],
    },
  };
  const transferRec = {
    id: `tr_${Date.now()}_${player.id}`,
    seasonLabel: save.seasonLabel,
    playerName: player.name,
    position: player.position,
    rating: player.rating,
    fromTeamId: sellerTeamId,
    toTeamId: save.teamId,
    feeMillions: fee,
    isUser: true,
  };
  const newsItem = createNewsItem(
    save.seasonLabel,
    save.worldDay,
    'transfer',
    `SIGNED: ${player.shortName} joins ${getTeamById(save.teamId).shortName} (€${fee}M)`,
    `${getTeamById(save.teamId).name} buy ${player.name} (${player.rating} OVR) from ${getTeamById(sellerTeamId).name}.`,
    save.teamId
  );

  const next: CareerSave = {
    ...save,
    worldClubs: nextWorld,
    budgetMillions: nextWorld[save.teamId].budgetMillions,
    customSquad: nextWorld[save.teamId].squad,
    lineupIds: [player.id, ...save.lineupIds].slice(0, 4),
    transfers: [transferRec, ...save.transfers].slice(0, 60),
    news: prependNews(save.news, [newsItem]),
    updatedAt: Date.now(),
  };
  saveCareer(next);
  return { save: next, message: `Signed ${player.name} from ${getTeamById(sellerTeamId).shortName} for €${fee}M!` };
}

export function sellPlayerInCareer(rawSave: CareerSave, playerId: string): { save: CareerSave; message: string } {
  const save = ensureCareerWorld(rawSave);
  const myClub = save.worldClubs[save.teamId];
  if (!myClub || myClub.squad.length <= 5) {
    return { save, message: 'You must keep at least 5 players in your squad.' };
  }
  const player = myClub.squad.find((p) => p.id === playerId);
  if (!player) return { save, message: 'Player not found.' };
  const saleValue = Math.max(4, Math.round(player.valueMillions * 0.85));

  // Pick a realistic AI buyer with enough budget (or highest budget club)
  const buyers = Object.values(save.worldClubs)
    .filter((wc) => wc.teamId !== save.teamId && wc.squad.length < 14)
    .sort((a, b) => b.budgetMillions - a.budgetMillions);
  const buyer = buyers.find((b) => b.budgetMillions >= saleValue) ?? buyers[0];

  const remaining = myClub.squad.filter((p) => p.id !== playerId);
  const nextLineup = save.lineupIds.filter((id) => id !== playerId);
  if (nextLineup.length < 4) {
    const repl = remaining.find((p) => !nextLineup.includes(p.id) && (p.injuryWeeks ?? 0) === 0);
    if (repl) nextLineup.push(repl.id);
  }

  const nextWorld = { ...save.worldClubs };
  nextWorld[save.teamId] = { ...myClub, budgetMillions: myClub.budgetMillions + saleValue, squad: remaining };
  if (buyer) {
    nextWorld[buyer.teamId] = {
      ...buyer,
      budgetMillions: Math.max(5, buyer.budgetMillions - saleValue),
      squad: [{ ...player, injuryWeeks: 0 }, ...buyer.squad],
    };
  }

  const next: CareerSave = {
    ...save,
    worldClubs: nextWorld,
    budgetMillions: nextWorld[save.teamId].budgetMillions,
    customSquad: remaining,
    lineupIds: nextLineup,
    transfers: [
      {
        id: `tr_sell_${Date.now()}`,
        seasonLabel: save.seasonLabel,
        playerName: player.name,
        position: player.position,
        rating: player.rating,
        fromTeamId: save.teamId,
        toTeamId: buyer?.teamId ?? save.teamId,
        feeMillions: saleValue,
        isUser: true,
      },
      ...save.transfers,
    ].slice(0, 60),
    news: prependNews(save.news, [
      createNewsItem(
        save.seasonLabel,
        save.worldDay,
        'transfer',
        `SOLD: ${player.shortName} departs for ${buyer ? getTeamById(buyer.teamId).shortName : 'abroad'} (€${saleValue}M)`,
        `${getTeamById(save.teamId).shortName} cash in €${saleValue}M on ${player.name}.`,
        save.teamId
      ),
    ]),
    updatedAt: Date.now(),
  };
  saveCareer(next);
  return { save: next, message: `Sold ${player.name} for €${saleValue}M.` };
}

export function startNextCareerSeason(rawSave: CareerSave): CareerSave {
  const save = ensureCareerWorld(rawSave);
  const nextNum = (save.seasonNumber ?? 1) + 1;
  const seasonLabel = getSeasonLabel(nextNum);

  // 1. Age players, grow youth, retire veterans, emerge new academy wonderkids
  const aged = progressWorldForNewSeason(save.worldClubs, seasonLabel, save.worldDay + 1);
  // 2. Promotion & relegation across League A/B/C
  const promoted = buildPromotedDivisions(save.divisions, aged.worldClubs, seasonLabel);
  // 3. New Champions League from final top-4 of each division
  const nextUcl = createChampionsLeagueFromStandings(save.divisions, seasonLabel, save.teamId, false);
  // 4. World Cup every 4 seasons (also allow pre-spawning during season 4)
  const nextWc = isWorldCupSeason(nextNum) ? createWorldCupTournament(seasonLabel, save.nationalTeamId) : null;

  const myClub = promoted.worldClubs[save.teamId];
  // Small annual sponsor/TV revenue scaled by league tier
  const tvRevenue = isTop5League(myClub.division) ? 30 : 14;
  myClub.budgetMillions += tvRevenue;

  const survivingIds = new Set(myClub.squad.map((p) => p.id));
  const keptLineup = save.lineupIds.filter((id) => survivingIds.has(id));
  if (keptLineup.length < 4) {
    for (const pl of myClub.squad.slice().sort((a, b) => b.rating - a.rating)) {
      if (!keptLineup.includes(pl.id)) keptLineup.push(pl.id);
      if (keptLineup.length >= 4) break;
    }
  }

  const divState = promoted.divisions[myClub.division];
  const next: CareerSave = {
    ...save,
    seasonNumber: nextNum,
    seasonLabel,
    worldDay: save.worldDay + 1,
    division: myClub.division,
    divisions: promoted.divisions,
    worldClubs: promoted.worldClubs,
    championsLeague: nextUcl,
    worldCup: nextWc,
    fixtures: divState.fixtures,
    standings: divState.standings,
    totalMatchdays: Math.max(...divState.fixtures.map((f) => f.matchday)),
    currentMatchday: 1,
    phase: 'season',
    completed: false,
    championTeamId: undefined,
    budgetMillions: myClub.budgetMillions,
    customSquad: myClub.squad,
    lineupIds: keptLineup.slice(0, 4),
    playerStats: {},
    lastSeasonSummary: save.lastSeasonSummary
      ? { ...save.lastSeasonSummary, retiredPlayers: aged.retiredPlayers }
      : undefined,
    news: prependNews(save.news, [
      ...promoted.news,
      ...aged.news,
      createNewsItem(
        seasonLabel,
        save.worldDay + 1,
        'league',
        `${seasonLabel} Season Starts!`,
        `Your club competes in ${getDivisionName(myClub.division)} and received €${tvRevenue}M in TV revenue.`,
        save.teamId
      ),
    ]),
    updatedAt: Date.now(),
  };

  saveCareer(next);
  return next;
}

/* ==================== PLAYER CAREER BUILDER ==================== */

export function createPlayerCareerSave(opts: {
  playerName: string;
  nationality: string;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  clubId: string;
  difficulty: BotDifficulty;
  stadiumId: StadiumId;
  matchMinutes: number;
}): PlayerCareerSave {
  const club = getTeamById(opts.clubId);
  const { divisions, worldClubs, news } = buildInitialDivisionsAndWorld();
  const division = worldClubs[club.id]?.division ?? 'premier_league';
  const divState = divisions[division];
  const totalMatchdays = Math.max(...divState.fixtures.map((f) => f.matchday));
  const nationalTeamId = matchNationalTeamIdForCountry(opts.nationality);
  const ucl = createChampionsLeagueFromStandings(divisions, '2026/27', club.id, true);

  const base =
    opts.position === 'FWD'
      ? { pace: 78, shooting: 79, passing: 70, defending: 48 }
      : opts.position === 'MID'
        ? { pace: 74, shooting: 70, passing: 80, defending: 64 }
        : opts.position === 'DEF'
          ? { pace: 70, shooting: 52, passing: 68, defending: 80 }
          : { pace: 62, shooting: 45, passing: 66, defending: 81 };

  const rating = Math.round((base.pace + base.shooting + base.passing + base.defending) / 4);

  const save: PlayerCareerSave = {
    id: `pcareer_${Date.now()}`,
    playerName: opts.playerName.trim() || 'Rising Star',
    nationality: opts.nationality.trim() || 'Spain',
    nationalTeamId,
    position: opts.position,
    clubId: club.id,
    leagueId: club.leagueId,
    division,
    seasonLabel: '2026/27',
    seasonNumber: 1,
    worldDay: 1,
    age: 19,
    rating,
    ...base,
    skillPoints: 2,
    appearances: 0,
    goals: 0,
    assists: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonApps: 0,
    matchesWon: 0,
    injuryWeeks: 0,
    phase: 'season',
    currentMatchday: 1,
    totalMatchdays,
    fixtures: divState.fixtures,
    standings: divState.standings,
    divisions,
    worldClubs,
    championsLeague: ucl,
    worldCup: null,
    playerStats: {},
    transferOffers: [],
    transfers: [],
    news,
    ballonDorHistory: [],
    awards: [],
    history: [],
    difficulty: opts.difficulty,
    matchMinutes: opts.matchMinutes,
    stadiumId: opts.stadiumId,
    completed: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  savePlayerCareer(save);
  return save;
}

function finalizePlayerCareerSeason(save: PlayerCareerSave): PlayerCareerSave {
  const next = { ...save, awards: [...save.awards], history: [...save.history] };
  const extraNews: NewsItem[] = [];
  next.completed = true;

  const wonLeague = sortStandings(next.divisions[next.division].standings)[0]?.teamId === next.clubId;
  const divName = getDivisionName(next.division);
  if (wonLeague && !next.awards.includes(`${divName} Champion (${next.seasonLabel})`)) {
    next.awards.push(`${divName} Champion (${next.seasonLabel})`);
  }
  if (next.seasonGoals >= 6 && !next.awards.includes(`Golden Boot (${next.seasonLabel})`)) {
    next.awards.push(`Golden Boot (${next.seasonLabel})`);
  }

  if (next.championsLeague && !next.championsLeague.completed) {
    const simUcl = simulateOtherCupMatches(next.championsLeague);
    next.championsLeague = simUcl.cup;
    extraNews.push(...simUcl.news.map((n) => ({ ...n, day: next.worldDay })));
  }

  if (isWorldCupSeason(next.seasonNumber) && !next.worldCup) {
    const wc = createWorldCupTournament(next.seasonLabel, next.nationalTeamId);
    next.worldCup = wc;
    extraNews.push(
      createNewsItem(
        next.seasonLabel,
        next.worldDay,
        'cup',
        `${wc.name} Call-Up!`,
        `${next.playerName} has been called up to represent ${getTeamById(next.nationalTeamId ?? 'spain').name} at the ${wc.name}!`,
        next.nationalTeamId
      )
    );
  }

  const ballon = computeBallonDor({
    seasonLabel: next.seasonLabel,
    divisions: next.divisions,
    worldClubs: next.worldClubs,
    playerStats: next.playerStats,
    championsLeague: next.championsLeague,
    worldCup: next.worldCup,
    userPro: {
      id: `pro_${next.id}`,
      name: next.playerName,
      clubId: next.clubId,
      nationalTeamId: next.nationalTeamId,
      rating: next.rating,
      goals: next.seasonGoals,
      assists: next.seasonAssists,
    },
  });
  next.ballonDorHistory = [ballon, ...(next.ballonDorHistory ?? [])];
  if (ballon.winner?.isUserPro) {
    next.awards.push(`Ballon d'Or (${next.seasonLabel})`);
    extraNews.push(
      createNewsItem(
        next.seasonLabel,
        next.worldDay,
        'award',
        `YOU WIN THE BALLON D'OR!`,
        `${next.playerName} lifts the ${next.seasonLabel} Ballon d'Or after ${next.seasonGoals}G & ${next.seasonAssists}A!`,
        next.clubId
      )
    );
  } else if (ballon.winner) {
    extraNews.push(
      createNewsItem(
        next.seasonLabel,
        next.worldDay,
        'award',
        `Ballon d'Or: ${ballon.winner.playerName}`,
        `${ballon.winner.playerName} wins the ${next.seasonLabel} Ballon d'Or (${ballon.winner.goals}G / ${ballon.winner.assists}A).`,
        ballon.winner.teamId
      )
    );
  }

  // AI-to-AI transfers across the league pyramid
  const aiDeals = runAiTransfers(next.worldClubs, next.seasonLabel, next.worldDay);
  next.worldClubs = aiDeals.worldClubs;
  next.transfers = [...aiDeals.transfers, ...next.transfers].slice(0, 60);
  extraNews.push(...aiDeals.news);

  // Strictly realistic incoming transfer offers for your player!
  next.transferOffers = generateRealisticPlayerOffers(next);
  extraNews.push(
    createNewsItem(
      next.seasonLabel,
      next.worldDay,
      'transfer',
      `${next.transferOffers.length} Clubs Submit Offers for ${next.playerName}`,
      `Transfer window is open! Review your incoming offers or stay with ${getTeamById(next.clubId).shortName}.`,
      next.clubId
    )
  );

  next.history.push({
    season: next.seasonLabel,
    clubId: next.clubId,
    division: next.division,
    apps: next.seasonApps,
    goals: next.seasonGoals,
    assists: next.seasonAssists,
    rating: next.rating,
    wonLeague,
  });

  const leagueChampions: Record<string, string> = {};
  for (const d of DIVISION_ORDER) {
    const ch = next.divisions[d] ? sortStandings(next.divisions[d].standings)[0]?.teamId : undefined;
    if (ch) leagueChampions[d] = ch;
  }
  next.lastSeasonSummary = {
    seasonLabel: next.seasonLabel,
    promotedToA: [],
    relegatedToB: [],
    promotedToB: [],
    relegatedToC: [],
    leagueChampions,
    uclChampionId: next.championsLeague?.championTeamId,
    worldCupChampionId: next.worldCup?.championTeamId,
    ballonDorWinner: ballon.winner,
    retiredPlayers: [],
    budgetEarned: 0,
  };

  next.phase = 'transfer_window';
  next.news = prependNews(next.news, extraNews);
  return next;
}

export function applyPlayerCareerMatchResult(rawSave: PlayerCareerSave, fixtureId: string, result: MatchResult): PlayerCareerSave {
  const save = ensurePlayerCareerWorld(rawSave);
  const divId = save.division;
  const targetOrig = save.divisions[divId].fixtures.find((f) => f.id === fixtureId);
  if (!targetOrig || targetOrig.played) return save;

  const divisions = cloneDivisions(save.divisions);
  const worldClubs = Object.fromEntries(
    Object.entries(save.worldClubs).map(([id, wc]) => [id, { ...wc, squad: wc.squad.map((p) => ({ ...p })), academy: wc.academy.map((a) => ({ ...a })) }])
  );
  const target = divisions[divId].fixtures.find((f) => f.id === fixtureId)!;
  target.played = true;
  target.homeScore = result.homeScore;
  target.awayScore = result.awayScore;
  applyFixtureToStandings(divisions[divId].standings, target.homeTeamId, target.awayTeamId, result.homeScore, result.awayScore);

  const userSide = target.homeTeamId === save.clubId ? 'home' : 'away';
  const wasInjured = save.injuryWeeks > 0;
  let awardedGoals = 0;
  let myAssists = 0;
  let nextInjWeeks = Math.max(0, save.injuryWeeks - 1);
  let nextInjName = nextInjWeeks > 0 ? save.injuryName : undefined;
  const extraNews: NewsItem[] = [];

  if (!wasInjured) {
    const firstWord = save.playerName.toLowerCase().split(' ')[0];
    const myGoals = result.stats.goals.filter((g) => !g.ownGoal && g.side === userSide && g.scorerName.toLowerCase().includes(firstWord)).length;
    const fallbackTeamGoals = result.stats.goals.filter((g) => !g.ownGoal && g.side === userSide).length;
    awardedGoals = myGoals > 0 ? myGoals : Math.min(1, fallbackTeamGoals);
    myAssists = result.stats.goals.filter((g) => !g.ownGoal && g.side === userSide && g.assistName && g.assistName.toLowerCase().includes(firstWord)).length;

    // Small chance of a short injury knock for realism
    if (Math.random() < 0.08) {
      nextInjWeeks = Math.random() < 0.65 ? 1 : 2;
      nextInjName = nextInjWeeks === 1 ? 'Calf Strain' : 'Ankle Knock';
      extraNews.push(
        createNewsItem(
          save.seasonLabel,
          save.worldDay + 7,
          'injury',
          `${save.playerName} out for ${nextInjWeeks} ${nextInjWeeks === 1 ? 'matchday' : 'matchdays'}`,
          `Medical staff confirm a minor ${nextInjName.toLowerCase()}. Rest to recover cleanly.`,
          save.clubId
        )
      );
    }
  } else if (nextInjWeeks === 0) {
    extraNews.push(
      createNewsItem(
        save.seasonLabel,
        save.worldDay + 7,
        'injury',
        `${save.playerName} Cleared to Return!`,
        `You are fully fit and ready to play again for ${getTeamById(save.clubId).shortName}.`,
        save.clubId
      )
    );
  }

  const won =
    (userSide === 'home' && result.homeScore > result.awayScore) ||
    (userSide === 'away' && result.awayScore > result.homeScore);

  const nextDay = save.worldDay + 7;
  const roundSim = simulateWorldRound({
    divisions,
    worldClubs,
    playerStats: save.playerStats,
    matchday: target.matchday,
    seasonLabel: save.seasonLabel,
    worldDay: nextDay,
    userTeamId: save.clubId,
    skipFixtureId: fixtureId,
  });

  const userDiv = roundSim.divisions[divId];
  const nextUnplayed = userDiv.fixtures.find((f) => !f.played && (f.homeTeamId === save.clubId || f.awayTeamId === save.clubId));

  let next: PlayerCareerSave = {
    ...save,
    worldDay: nextDay,
    divisions: roundSim.divisions,
    worldClubs: roundSim.worldClubs,
    fixtures: userDiv.fixtures,
    standings: userDiv.standings,
    playerStats: roundSim.playerStats,
    appearances: save.appearances + (wasInjured ? 0 : 1),
    goals: save.goals + awardedGoals,
    assists: save.assists + myAssists,
    seasonApps: save.seasonApps + (wasInjured ? 0 : 1),
    seasonGoals: save.seasonGoals + awardedGoals,
    seasonAssists: save.seasonAssists + myAssists,
    matchesWon: save.matchesWon + (won ? 1 : 0),
    skillPoints: save.skillPoints + (wasInjured ? 0 : won ? 2 : 1),
    injuryWeeks: nextInjWeeks,
    injuryName: nextInjName,
    news: prependNews(save.news, [...extraNews, ...roundSim.news]),
    currentMatchday: nextUnplayed ? nextUnplayed.matchday : save.totalMatchdays,
    updatedAt: Date.now(),
  };

  if (!nextUnplayed) {
    next = finalizePlayerCareerSeason(next);
  }

  savePlayerCareer(next);
  return next;
}

export function applyPlayerCareerCupMatchResult(
  rawSave: PlayerCareerSave,
  cupType: 'champions_league' | 'world_cup',
  matchId: string,
  result: MatchResult,
  penalties?: { homePenScore: number; awayPenScore: number }
): PlayerCareerSave {
  const save = ensurePlayerCareerWorld(rawSave);
  const cup = cupType === 'champions_league' ? save.championsLeague : save.worldCup;
  if (!cup) return save;
  const match = cup.matches.find((m) => m.id === matchId);
  if (!match || match.played) return save;

  const isGroupStage = match.round === -1;
  let finalCup = applyCupMatchResult(cup, matchId, result.homeScore, result.awayScore, penalties);
  const applied = finalCup.matches.find((m) => m.id === matchId)!;
  const extraNews: NewsItem[] = [];
  const awards = [...save.awards];

  if (isGroupStage) {
    for (const m of [...finalCup.matches]) {
      if (
        m.round === -1 &&
        m.matchday === match.matchday &&
        !m.played &&
        m.homeTeamId &&
        m.awayTeamId &&
        m.homeTeamId !== cup.userTeamId &&
        m.awayTeamId !== cup.userTeamId
      ) {
        const res = simulateQuickMatchResult(m.homeTeamId, m.awayTeamId, true);
        finalCup = applyCupMatchResult(finalCup, m.id, res.homeScore, res.awayScore);
      }
    }
    if (finalCup.stage === 'knockout' && cup.stage === 'groups') {
      const isFour = (finalCup.groups?.length ?? 0) === 4;
      const best = (finalCup.thirdPlaceRanking ?? []).filter((t) => t.qualified).map((t) => getTeamById(t.teamId).shortName);
      extraNews.push(
        createNewsItem(
          save.seasonLabel,
          save.worldDay,
          'cup',
          `${finalCup.name} Quarter-Finals Set!`,
          isFour
            ? `Top 2 from Groups A, B, C & D advance to the Quarter-Finals!`
            : `Top 2 from Groups A, B & C plus best 3rd-place teams ${best.join(' & ')} reach the knockouts!`
        )
      );
    }
  } else {
    const userAlive = applied.winnerId === cup.userTeamId;
    if (!userAlive) {
      const sim = simulateOtherCupMatches(finalCup);
      finalCup = sim.cup;
      extraNews.push(...sim.news.map((n) => ({ ...n, day: save.worldDay })));
    } else {
      for (const m of [...finalCup.matches]) {
        if (m.round === applied.round && !m.played && m.homeTeamId && m.awayTeamId && m.homeTeamId !== cup.userTeamId && m.awayTeamId !== cup.userTeamId) {
          const res = simulateQuickMatchResult(m.homeTeamId, m.awayTeamId, false);
          finalCup = applyCupMatchResult(finalCup, m.id, res.homeScore, res.awayScore);
        }
      }
    }
  }

  if (finalCup.completed && finalCup.championTeamId === cup.userTeamId) {
    const title = cupType === 'world_cup' ? `${finalCup.name} Winner` : `Champions League (${save.seasonLabel})`;
    if (!awards.includes(title)) awards.push(title);
    extraNews.push(
      createNewsItem(
        save.seasonLabel,
        save.worldDay,
        'cup',
        `${save.playerName} wins ${title}!`,
        `A legendary career milestone lifted with ${getTeamById(cup.userTeamId!).name}!`,
        cup.userTeamId
      )
    );
  }

  const next: PlayerCareerSave = {
    ...save,
    championsLeague: cupType === 'champions_league' ? finalCup : save.championsLeague,
    worldCup: cupType === 'world_cup' ? finalCup : save.worldCup,
    awards,
    news: prependNews(save.news, extraNews),
    updatedAt: Date.now(),
  };
  savePlayerCareer(next);
  return next;
}

export function upgradePlayerCareerStat(
  save: PlayerCareerSave,
  stat: 'pace' | 'shooting' | 'passing' | 'defending'
): PlayerCareerSave {
  if (save.skillPoints <= 0 || save[stat] >= 99) return save;
  const next: PlayerCareerSave = {
    ...save,
    [stat]: Math.min(99, save[stat] + 2),
    skillPoints: save.skillPoints - 1,
  };
  next.rating = Math.min(99, Math.round((next.pace + next.shooting + next.passing + next.defending) / 4));
  savePlayerCareer(next);
  return next;
}

function advancePlayerCareerToNewSeason(rawSave: PlayerCareerSave, targetClubId: string, offerNote?: string): PlayerCareerSave {
  const save = ensurePlayerCareerWorld(rawSave);
  const nextNum = save.seasonNumber + 1;
  const seasonLabel = getSeasonLabel(nextNum);
  const aged = progressWorldForNewSeason(save.worldClubs, seasonLabel, save.worldDay + 1);
  const promoted = buildPromotedDivisions(save.divisions, aged.worldClubs, seasonLabel);

  const chosenClub = promoted.worldClubs[targetClubId] ?? promoted.worldClubs[save.clubId];
  const nextDiv = chosenClub.division;
  const divState = promoted.divisions[nextDiv];
  const nextUcl = createChampionsLeagueFromStandings(save.divisions, seasonLabel, chosenClub.teamId, false);
  const nextWc = isWorldCupSeason(nextNum) ? createWorldCupTournament(seasonLabel, save.nationalTeamId) : null;

  const extraNews = [...promoted.news, ...aged.news];
  if (offerNote) {
    extraNews.unshift(
      createNewsItem(
        seasonLabel,
        save.worldDay + 1,
        'transfer',
        `${save.playerName} Signs for ${getTeamById(chosenClub.teamId).name}!`,
        offerNote,
        chosenClub.teamId
      )
    );
  }

  const next: PlayerCareerSave = {
    ...save,
    clubId: chosenClub.teamId,
    leagueId: getTeamById(chosenClub.teamId).leagueId,
    division: nextDiv,
    divisions: promoted.divisions,
    worldClubs: promoted.worldClubs,
    championsLeague: nextUcl,
    worldCup: nextWc,
    fixtures: divState.fixtures,
    standings: divState.standings,
    totalMatchdays: Math.max(...divState.fixtures.map((f) => f.matchday)),
    currentMatchday: 1,
    phase: 'season',
    completed: false,
    seasonNumber: nextNum,
    seasonLabel,
    worldDay: save.worldDay + 1,
    age: save.age + 1,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonApps: 0,
    injuryWeeks: 0,
    injuryName: undefined,
    playerStats: {},
    transferOffers: [],
    lastSeasonSummary: save.lastSeasonSummary
      ? { ...save.lastSeasonSummary, retiredPlayers: aged.retiredPlayers }
      : undefined,
    news: prependNews(save.news, extraNews),
    updatedAt: Date.now(),
  };
  savePlayerCareer(next);
  return next;
}

/** Accept ONLY a real incoming transfer offer generated during the post-season Transfer Window. */
export function acceptPlayerCareerOffer(rawSave: PlayerCareerSave, offerId: string): PlayerCareerSave {
  const save = ensurePlayerCareerWorld(rawSave);
  if (save.phase !== 'transfer_window') return save;
  const offer = save.transferOffers.find((o) => o.id === offerId);
  if (!offer) return save;
  return advancePlayerCareerToNewSeason(
    {
      ...save,
      transfers: [
        {
          id: `tr_pro_${Date.now()}`,
          seasonLabel: save.seasonLabel,
          playerName: save.playerName,
          position: save.position,
          rating: save.rating,
          fromTeamId: save.clubId,
          toTeamId: offer.clubId,
          feeMillions: offer.feeMillions,
          isUser: true,
        },
        ...save.transfers,
      ].slice(0, 60),
    },
    offer.clubId,
    `Completed a €${offer.feeMillions}M move as ${offer.role} (€${offer.salaryK}K/wk).`
  );
}

export function startNextPlayerCareerSeason(save: PlayerCareerSave): PlayerCareerSave {
  return advancePlayerCareerToNewSeason(save, save.clubId);
}

/* ==================== TOURNAMENT BUILDER ==================== */

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function nextPowerOfTwo(n: number): number {
  let p = 2;
  while (p < n) p *= 2;
  return p;
}

function getGroupLabel(index: number): string {
  if (index < 26) return String.fromCharCode(65 + index);
  return `G${index + 1}`;
}

function getKnockoutRoundLabel(roundIndex: number, totalRounds: number): string {
  if (roundIndex === totalRounds - 1) return 'Final';
  if (roundIndex === totalRounds - 2) return 'Semi-Finals';
  if (roundIndex === totalRounds - 3) return 'Quarter-Finals';
  return `Round of ${Math.pow(2, totalRounds - roundIndex)}`;
}

function advanceAutoByesFromRound0(matches: BracketMatch[], totalRounds: number): void {
  if (totalRounds <= 1) return;
  const r0 = matches.filter((m) => m.round === 0);
  for (const m of r0) {
    if (m.played) continue;
    const hasHome = Boolean(m.homeTeamId);
    const hasAway = Boolean(m.awayTeamId);
    if (hasHome === hasAway) continue; // Either both present (real match) or both empty (TBD)
    const winner = m.homeTeamId ?? m.awayTeamId!;
    m.played = true;
    m.winnerId = winner;
    const nextSlot = Math.floor(m.slot / 2);
    const nextMatch = matches.find((x) => x.round === 1 && x.slot === nextSlot);
    if (nextMatch) {
      if (m.slot % 2 === 0) nextMatch.homeTeamId = winner;
      else nextMatch.awayTeamId = winner;
    }
  }
}

function buildBalancedFirstRoundPairs(participants: string[], bracketSize: number): Array<[string | null, string | null]> {
  const pairCount = bracketSize / 2;
  const pairs: Array<[string | null, string | null]> = Array.from({ length: pairCount }, () => [null, null]);
  // Fill slot 0 of every match first, then slot 1 — guarantees no two byes ever face each other.
  let idx = 0;
  for (let s = 0; s < pairCount && idx < participants.length; s++) {
    pairs[s][0] = participants[idx++];
  }
  for (let s = 0; s < pairCount && idx < participants.length; s++) {
    pairs[s][1] = participants[idx++];
  }
  return pairs;
}

function buildKnockoutBracketShell(
  participants: string[],
  bracketSize: number,
  prefillRound0: boolean
): { matches: BracketMatch[]; totalRounds: number } {
  const size = nextPowerOfTwo(Math.max(2, bracketSize));
  const totalRounds = Math.log2(size);
  const matches: BracketMatch[] = [];
  const pairs = prefillRound0 ? buildBalancedFirstRoundPairs(participants, size) : [];

  for (let r = 0; r < totalRounds; r++) {
    const matchCount = size / Math.pow(2, r + 1);
    const label = getKnockoutRoundLabel(r, totalRounds);
    for (let s = 0; s < matchCount; s++) {
      matches.push({
        id: `r${r}_s${s}`,
        round: r,
        slot: s,
        homeTeamId: r === 0 && prefillRound0 ? pairs[s]?.[0] ?? null : null,
        awayTeamId: r === 0 && prefillRound0 ? pairs[s]?.[1] ?? null : null,
        played: false,
        label,
      });
    }
  }

  if (prefillRound0 && participants.length < size) {
    advanceAutoByesFromRound0(matches, totalRounds);
  }
  return { matches, totalRounds };
}

export function createTournamentSave(opts: {
  type: TournamentType;
  format?: TournamentFormat;
  userTeamId: string;
  size: number;
  difficulty: BotDifficulty;
  stadiumId: StadiumId;
  timeLimitSeconds: number;
  scoreLimit: number;
  customTeamIds?: string[];
  doubleRoundRobin?: boolean;
  name?: string;
  seasonLabel?: string;
}): TournamentSave {
  const format: TournamentFormat = opts.format ?? (opts.type === 'league' ? 'league' : 'bracket');
  let pool: string[] = [];
  let name = opts.name?.trim() || 'Custom Tournament 2026/27';

  if (opts.type === 'champions_league') {
    name = opts.name?.trim() || 'UEFA Champions League';
    pool = [...getClubTeams()].sort((a, b) => b.rating - a.rating).map((t) => t.id);
  } else if (opts.type === 'world_cup') {
    name = opts.name?.trim() || 'FIFA World Cup 2026';
    pool = [...getNationalTeams()].sort((a, b) => b.rating - a.rating).map((t) => t.id);
  } else if (opts.type === 'league' || opts.type === 'super_cup') {
    name = opts.name?.trim() || 'League Season';
    if (opts.customTeamIds && opts.customTeamIds.length >= 2) {
      pool = Array.from(new Set(opts.customTeamIds));
    } else {
      pool = [...getClubTeams()].sort((a, b) => b.rating - a.rating).slice(0, 8).map((t) => t.id);
    }
  } else if (opts.customTeamIds && opts.customTeamIds.length >= 2) {
    pool = Array.from(new Set(opts.customTeamIds));
  } else {
    pool = [...getClubTeams(), ...getNationalTeams()].map((t) => t.id);
  }

  let actualSize: number = Math.max(2, Math.floor(opts.size));
  if (opts.type !== 'custom_cup' && opts.type !== 'league' && format === 'bracket' && actualSize === 20) actualSize = 16;
  if (actualSize > pool.length) {
    actualSize = pool.length;
  }

  const filtered = pool.filter((id) => id !== opts.userTeamId);
  const participants = shuffle([opts.userTeamId, ...shuffle(filtered).slice(0, actualSize - 1)]);

  let matches: BracketMatch[] = [];
  let totalRounds = 1;
  let stage: TournamentSave['stage'] = 'knockout';
  let groups: CupGroup[] | undefined;
  let leagueStandings: StandingRow[] | undefined;
  let qualifiersCount: number | undefined;
  let doubleRoundRobinUsed: boolean | undefined;

  if (format === 'league') {
    stage = 'league';
    qualifiersCount = 1;
    leagueStandings = emptyStandings(participants);
    totalRounds = 0;

    // Play the full round-robin for leagues up to 24 teams; cap only giant custom leagues so they stay snappy
    const maxRounds = actualSize > 24 ? 14 : undefined;
    const firstLeg = buildSingleRoundRobinMatchesForIds(
      'lg',
      'League',
      undefined,
      participants,
      maxRounds
    );
    const leagueMatches: BracketMatch[] = firstLeg.map((cm) => ({
      id: cm.id,
      round: -1,
      slot: cm.slot,
      matchday: cm.matchday,
      isGroupOrLeague: true,
      homeTeamId: cm.homeTeamId,
      awayTeamId: cm.awayTeamId,
      played: false,
      label: cm.label,
    }));

    if (opts.doubleRoundRobin && actualSize <= 20) {
      doubleRoundRobinUsed = true;
      const mdOffset = firstLeg.reduce((max, cm) => Math.max(max, cm.matchday ?? 0), 0);
      const baseSlot = leagueMatches.length;
      firstLeg.forEach((cm, i) => {
        const md = (cm.matchday ?? 1) + mdOffset;
        leagueMatches.push({
          id: `lg_r_${i}`,
          round: -1,
          slot: baseSlot + i,
          matchday: md,
          isGroupOrLeague: true,
          homeTeamId: cm.awayTeamId,
          awayTeamId: cm.homeTeamId,
          played: false,
          label: `League · MD ${md}`,
        });
      });
    }

    matches = leagueMatches;
  } else if (format === 'groups_knockout' && actualSize >= 4) {
    stage = 'groups';
    const numGroups = actualSize === 20 ? 4 : actualSize <= 7 ? 2 : Math.max(2, Math.ceil(actualSize / 4));
    const rawQualifiers = numGroups * 2;
    const koSize = nextPowerOfTwo(rawQualifiers);
    qualifiersCount = rawQualifiers;
    const buckets: string[][] = Array.from({ length: numGroups }, () => []);
    participants.forEach((tid, i) => buckets[i % numGroups].push(tid));

    groups = buckets.map((teamIds, i) => {
      const gid = getGroupLabel(i);
      return {
        id: gid,
        name: `Group ${gid}`,
        teamIds,
        standings: emptyStandings(teamIds),
      };
    });

    const groupMatches: BracketMatch[] = groups.flatMap((g) =>
      buildSingleRoundRobinMatchesForIds(`grp_${g.id}`, `Group ${g.id}`, g.id, g.teamIds).map((cm) => ({
        id: cm.id,
        round: -1,
        slot: cm.slot,
        groupId: g.id,
        matchday: cm.matchday,
        isGroupOrLeague: true,
        homeTeamId: cm.homeTeamId,
        awayTeamId: cm.awayTeamId,
        played: false,
        label: cm.label,
      }))
    );

    const ko = buildKnockoutBracketShell([], koSize, false);
    matches = [...groupMatches, ...ko.matches];
    totalRounds = ko.totalRounds;
  } else if (format === 'league_knockout' && actualSize >= 4) {
    stage = 'league';
    const koSize =
      actualSize >= 48 ? 32 : actualSize >= 24 ? 16 : actualSize >= 12 ? 8 : actualSize >= 6 ? 4 : 2;
    qualifiersCount = koSize;
    leagueStandings = emptyStandings(participants);

    // Keep very large custom leagues snappy by capping league phase to 10 balanced matchdays
    const maxRounds = actualSize > 20 ? 10 : undefined;
    const leagueMatches: BracketMatch[] = buildSingleRoundRobinMatchesForIds(
      'lg',
      'League',
      undefined,
      participants,
      maxRounds
    ).map((cm) => ({
      id: cm.id,
      round: -1,
      slot: cm.slot,
      matchday: cm.matchday,
      isGroupOrLeague: true,
      homeTeamId: cm.homeTeamId,
      awayTeamId: cm.awayTeamId,
      played: false,
      label: cm.label,
    }));

    const ko = buildKnockoutBracketShell([], koSize, false);
    matches = [...leagueMatches, ...ko.matches];
    totalRounds = ko.totalRounds;
  } else {
    const ko = buildKnockoutBracketShell(participants, nextPowerOfTwo(actualSize), true);
    matches = ko.matches;
    totalRounds = ko.totalRounds;
  }

  const save: TournamentSave = {
    id: `cup_${Date.now()}`,
    type: opts.type,
    format,
    stage,
    groups,
    leagueStandings,
    qualifiersCount,
    doubleRoundRobin: doubleRoundRobinUsed,
    name,
    seasonLabel: opts.seasonLabel?.trim() || '2026/27',
    userTeamId: opts.userTeamId,
    teamIds: participants,
    matches,
    totalRounds,
    completed: false,
    difficulty: opts.difficulty,
    stadiumId: opts.stadiumId,
    timeLimitSeconds: opts.timeLimitSeconds,
    scoreLimit: opts.scoreLimit,
    createdAt: Date.now(),
  };

  saveTournament(save);
  return save;
}

function seedKnockoutFromTournamentStage(save: TournamentSave): TournamentSave {
  if (save.stage === 'groups' && save.groups) {
    const next = { ...save, matches: save.matches.map((m) => ({ ...m })) };
    const sorted = save.groups.map((g) => sortStandings(g.standings));
    const r0Matches = next.matches.filter((x) => x.round === 0).sort((a, b) => a.slot - b.slot);
    const bracketSize = r0Matches.length * 2;

    // Interleave group winners (seeded highest) and cross-paired runners-up
    const winners: string[] = [];
    const runnersUp: string[] = [];
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i][0]?.teamId) winners.push(sorted[i][0].teamId);
      if (sorted[i][1]?.teamId) runnersUp.push(sorted[i][1].teamId);
    }

    if (sorted.length === 4 && bracketSize === 8) {
      const seeds: Array<[string | null, string | null]> = [
        [sorted[0][0]?.teamId ?? null, sorted[1][1]?.teamId ?? null],
        [sorted[2][0]?.teamId ?? null, sorted[3][1]?.teamId ?? null],
        [sorted[1][0]?.teamId ?? null, sorted[0][1]?.teamId ?? null],
        [sorted[3][0]?.teamId ?? null, sorted[2][1]?.teamId ?? null],
      ];
      seeds.forEach(([h, a], slot) => {
        const m = r0Matches[slot];
        if (m) {
          m.homeTeamId = h;
          m.awayTeamId = a;
        }
      });
    } else if (sorted.length === 2 && bracketSize === 4) {
      const seeds: Array<[string | null, string | null]> = [
        [sorted[0][0]?.teamId ?? null, sorted[1][1]?.teamId ?? null],
        [sorted[1][0]?.teamId ?? null, sorted[0][1]?.teamId ?? null],
      ];
      seeds.forEach(([h, a], slot) => {
        const m = r0Matches[slot];
        if (m) {
          m.homeTeamId = h;
          m.awayTeamId = a;
        }
      });
    } else {
      // General seeding for any number of groups: place winners first, runners-up in reverse so same-group teams split halves
      const ordered = [...winners, ...runnersUp.reverse()];
      const pairs = buildBalancedFirstRoundPairs(ordered, bracketSize);
      pairs.forEach(([h, a], slot) => {
        const m = r0Matches[slot];
        if (m) {
          m.homeTeamId = h;
          m.awayTeamId = a;
        }
      });
      if (ordered.length < bracketSize) {
        advanceAutoByesFromRound0(next.matches, next.totalRounds);
      }
    }

    next.stage = 'knockout';
    return next;
  }

  if (save.stage === 'league' && save.leagueStandings) {
    const next = { ...save, matches: save.matches.map((m) => ({ ...m })) };
    const ranked = sortStandings(save.leagueStandings);
    const k = save.qualifiersCount ?? (ranked.length >= 8 ? 8 : 4);
    const top = ranked.slice(0, k);
    for (let slot = 0; slot < Math.floor(k / 2); slot++) {
      const m = next.matches.find((x) => x.round === 0 && x.slot === slot);
      if (m) {
        m.homeTeamId = top[slot]?.teamId ?? null;
        m.awayTeamId = top[k - 1 - slot]?.teamId ?? null;
      }
    }
    next.stage = 'knockout';
    return next;
  }
  return save;
}

export function applyTournamentMatchResult(
  save: TournamentSave,
  matchId: string,
  homeScore: number,
  awayScore: number,
  penalties?: { homePenScore: number; awayPenScore: number }
): TournamentSave {
  let next: TournamentSave = {
    ...save,
    matches: save.matches.map((m) => ({ ...m })),
    groups: save.groups?.map((g) => ({ ...g, standings: g.standings.map((r) => ({ ...r })) })),
    leagueStandings: save.leagueStandings?.map((r) => ({ ...r })),
  };
  const m = next.matches.find((x) => x.id === matchId);
  if (!m || !m.homeTeamId || !m.awayTeamId || m.played) return next;

  // Group or League stage match: draws allowed, update standings, auto-advance to knockout (or crown #1 champion for pure league)!
  if (m.round === -1) {
    m.homeScore = homeScore;
    m.awayScore = awayScore;
    m.winnerId = homeScore > awayScore ? m.homeTeamId : awayScore > homeScore ? m.awayTeamId : null;
    m.played = true;

    if (m.groupId && next.groups) {
      const grp = next.groups.find((g) => g.id === m.groupId);
      if (grp) {
        applyFixtureToStandings(grp.standings, m.homeTeamId, m.awayTeamId, homeScore, awayScore);
        grp.standings = sortStandings(grp.standings);
      }
    } else if (next.leagueStandings) {
      applyFixtureToStandings(next.leagueStandings, m.homeTeamId, m.awayTeamId, homeScore, awayScore);
      next.leagueStandings = sortStandings(next.leagueStandings);
    }

    const stageDone = next.matches.filter((x) => x.round === -1).every((x) => x.played);
    if (stageDone) {
      if (next.format === 'league') {
        next.completed = true;
        next.championTeamId = next.leagueStandings ? sortStandings(next.leagueStandings)[0]?.teamId : undefined;
      } else if (next.stage !== 'knockout') {
        next = seedKnockoutFromTournamentStage(next);
      }
    }
    saveTournament(next);
    return next;
  }

  let hs = homeScore;
  let as = awayScore;
  if (penalties) {
    m.homePenScore = penalties.homePenScore;
    m.awayPenScore = penalties.awayPenScore;
    m.homeScore = hs;
    m.awayScore = as;
    m.winnerId = penalties.homePenScore >= penalties.awayPenScore ? m.homeTeamId : m.awayTeamId;
  } else {
    if (hs === as) {
      if (Math.random() < 0.5) hs++;
      else as++;
    }
    m.homeScore = hs;
    m.awayScore = as;
    m.winnerId = hs > as ? m.homeTeamId : m.awayTeamId;
  }
  m.played = true;

  if (m.round + 1 < next.totalRounds) {
    const nextSlot = Math.floor(m.slot / 2);
    const nextMatch = next.matches.find((x) => x.round === m.round + 1 && x.slot === nextSlot);
    if (nextMatch) {
      if (m.slot % 2 === 0) nextMatch.homeTeamId = m.winnerId;
      else nextMatch.awayTeamId = m.winnerId;
    }
  } else {
    next.completed = true;
    next.championTeamId = m.winnerId;
  }

  saveTournament(next);
  return next;
}

export function simulateOtherBracketMatchesInRound(save: TournamentSave, round: number, matchday?: number): TournamentSave {
  let current = save;
  const allowDraw = round === -1;
  const pending = current.matches.filter(
    (m) =>
      m.round === round &&
      (round !== -1 || matchday === undefined || m.matchday === matchday) &&
      !m.played &&
      m.homeTeamId &&
      m.awayTeamId &&
      m.homeTeamId !== current.userTeamId &&
      m.awayTeamId !== current.userTeamId
  );
  for (const m of pending) {
    const res = simulateQuickMatchResult(m.homeTeamId!, m.awayTeamId!, allowDraw);
    current = applyTournamentMatchResult(current, m.id, res.homeScore, res.awayScore);
  }
  return current;
}

export function simulateEntireTournamentStage(save: TournamentSave): TournamentSave {
  let current = save;
  if (current.stage === 'groups' || current.stage === 'league') {
    const pending = current.matches.filter((m) => m.round === -1 && !m.played && m.homeTeamId && m.awayTeamId);
    for (const m of pending) {
      const res = simulateQuickMatchResult(m.homeTeamId!, m.awayTeamId!, true);
      current = applyTournamentMatchResult(current, m.id, res.homeScore, res.awayScore);
    }
  }
  return current;
}
