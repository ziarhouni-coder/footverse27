import {
  AcademyPlayer,
  BallonDorEntry,
  BallonDorResult,
  CareerPlayer,
  CareerSave,
  CupMatch,
  CupTournament,
  DivisionId,
  DivisionState,
  Fixture,
  NewsCategory,
  NewsItem,
  PlayerCareerSave,
  PlayerSeasonStats,
  Position,
  SeasonSummary,
  StandingRow,
  TransferOffer,
  TransferRecord,
  WorldClubState,
} from '../shared/types';
import { getClubTeams, getNationalTeams, getTeamById } from '../shared/teamsData';
import { simulateQuickMatchResult } from '../shared/pitchPhysics';

export const TOP5_LEAGUES: DivisionId[] = [
  'premier_league',
  'la_liga',
  'bundesliga',
  'serie_a',
  'ligue_1',
];

export const OTHER_LEAGUES: DivisionId[] = [
  'liga_portugal',
  'eredivisie',
  'super_lig',
  'pro_league',
  'scottish_prem',
  'greek_super',
];

export const DIVISION_ORDER: DivisionId[] = [...TOP5_LEAGUES, ...OTHER_LEAGUES];

export const DIVISION_META: Record<
  DivisionId,
  { name: string; shortName: string; country: string; tier: 'top5' | 'other'; desc: string; championPrize: number; matchWinPrize: number; matchDrawPrize: number; uclSpots: number }
> = {
  premier_league: {
    name: 'Premier League',
    shortName: 'ENG 1',
    country: 'England',
    tier: 'top5',
    desc: '8 English clubs · Top 2 qualify for Champions League',
    championPrize: 48,
    matchWinPrize: 6,
    matchDrawPrize: 2,
    uclSpots: 2,
  },
  la_liga: {
    name: 'La Liga',
    shortName: 'ESP 1',
    country: 'Spain',
    tier: 'top5',
    desc: '8 Spanish clubs · Top 2 qualify for Champions League',
    championPrize: 44,
    matchWinPrize: 5,
    matchDrawPrize: 2,
    uclSpots: 2,
  },
  bundesliga: {
    name: 'Bundesliga',
    shortName: 'GER 1',
    country: 'Germany',
    tier: 'top5',
    desc: '8 German clubs · Top 2 qualify for Champions League',
    championPrize: 42,
    matchWinPrize: 5,
    matchDrawPrize: 2,
    uclSpots: 2,
  },
  serie_a: {
    name: 'Serie A',
    shortName: 'ITA 1',
    country: 'Italy',
    tier: 'top5',
    desc: '8 Italian clubs · Top 2 qualify for Champions League',
    championPrize: 40,
    matchWinPrize: 5,
    matchDrawPrize: 2,
    uclSpots: 2,
  },
  ligue_1: {
    name: 'Ligue 1',
    shortName: 'FRA 1',
    country: 'France',
    tier: 'top5',
    desc: '8 French clubs · Top 2 qualify for Champions League',
    championPrize: 36,
    matchWinPrize: 4,
    matchDrawPrize: 1,
    uclSpots: 2,
  },
  liga_portugal: {
    name: 'Liga Portugal',
    shortName: 'POR 1',
    country: 'Portugal',
    tier: 'other',
    desc: '4 Portuguese clubs · Champion qualifies for Champions League',
    championPrize: 24,
    matchWinPrize: 3,
    matchDrawPrize: 1,
    uclSpots: 1,
  },
  eredivisie: {
    name: 'Eredivisie',
    shortName: 'NED 1',
    country: 'Netherlands',
    tier: 'other',
    desc: '4 Dutch clubs · Champion qualifies for Champions League',
    championPrize: 22,
    matchWinPrize: 3,
    matchDrawPrize: 1,
    uclSpots: 1,
  },
  super_lig: {
    name: 'Süper Lig',
    shortName: 'TUR 1',
    country: 'Turkey',
    tier: 'other',
    desc: '4 Turkish clubs · Champion qualifies for Champions League',
    championPrize: 20,
    matchWinPrize: 3,
    matchDrawPrize: 1,
    uclSpots: 1,
  },
  pro_league: {
    name: 'Belgian Pro League',
    shortName: 'BEL 1',
    country: 'Belgium',
    tier: 'other',
    desc: '4 Belgian clubs · Champion qualifies for Champions League',
    championPrize: 18,
    matchWinPrize: 2,
    matchDrawPrize: 1,
    uclSpots: 1,
  },
  scottish_prem: {
    name: 'Scottish Premiership',
    shortName: 'SCO 1',
    country: 'Scotland',
    tier: 'other',
    desc: '4 Scottish clubs · Champion qualifies for Champions League',
    championPrize: 18,
    matchWinPrize: 2,
    matchDrawPrize: 1,
    uclSpots: 1,
  },
  greek_super: {
    name: 'Greek Super League',
    shortName: 'GRE 1',
    country: 'Greece',
    tier: 'other',
    desc: '4 Greek clubs · Champion qualifies for Champions League',
    championPrize: 16,
    matchWinPrize: 2,
    matchDrawPrize: 1,
    uclSpots: 1,
  },
};

export function isTop5League(div: DivisionId): boolean {
  return DIVISION_META[div]?.tier === 'top5';
}

export const UCL_PRIZES = {
  groupWin: 4,
  groupDraw: 1,
  playInWin: 6,
  qfWin: 12,
  sfWin: 20,
  runnerUp: 28,
  champion: 55,
};

const INJURY_TYPES = [
  { name: 'Tight Hamstring', minWeeks: 1, maxWeeks: 2 },
  { name: 'Ankle Sprain', minWeeks: 2, maxWeeks: 3 },
  { name: 'Muscle Strain', minWeeks: 1, maxWeeks: 2 },
  { name: 'Knee Knock', minWeeks: 1, maxWeeks: 2 },
  { name: 'Calf Fatigue', minWeeks: 1, maxWeeks: 1 },
];

const ACADEMY_FIRST_NAMES = [
  'Lucas', 'Mateo', 'Hugo', 'Noah', 'Enzo', 'Leo', 'Liam', 'Gabriel', 'Diego', 'Kai',
  'Sami', 'Rayan', 'Kieran', 'Marco', 'Tomas', 'Rafael', 'Julian', 'Axel', 'Yanis', 'Ren',
  'Adam', 'Milo', 'Thiago', 'Nico', 'Bruno', 'Oliver', 'Elias', 'Ivan', 'Victor', 'Adrian',
];

const ACADEMY_LAST_NAMES = [
  'Santos', 'Silva', 'Moreno', 'Laurent', 'Keller', 'Rossi', 'Navarro', 'Bauer', 'Costa', 'Mendes',
  'Benali', 'Sato', 'Kovac', 'Jansen', 'Lind', 'Perez', 'Delgado', 'Ricci', 'Mercier', 'Haddad',
  'Vargas', 'Novak', 'Martins', 'Dupont', 'Meyer', 'Ferreira', 'Bianchi', 'Cruz', 'Reyes', 'Okafor',
];

const NATIONALITIES_LIST = [
  'Spain', 'France', 'Argentina', 'England', 'Brazil', 'Portugal',
  'Germany', 'Netherlands', 'Italy', 'Morocco', 'Croatia', 'Japan',
];

let uidCounter = 1;
function makeId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now()}_${uidCounter}_${Math.floor(Math.random() * 999)}`;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    return b.gf - a.gf;
  });
}

export function buildDoubleRoundRobinFixtures(teamIds: string[], prefix = 'md'): Fixture[] {
  const teams = [...teamIds];
  if (teams.length % 2 === 1) teams.push('__BYE__');
  const n = teams.length;
  const rounds = n - 1;
  const firstLeg: Fixture[] = [];

  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < n / 2; i++) {
      const a = teams[i];
      const b = teams[n - 1 - i];
      if (a === '__BYE__' || b === '__BYE__') continue;
      firstLeg.push({
        id: `${prefix}_r${round + 1}_${i}`,
        matchday: round + 1,
        homeTeamId: round % 2 === 0 ? a : b,
        awayTeamId: round % 2 === 0 ? b : a,
        played: false,
      });
    }
    const last = teams.pop()!;
    teams.splice(1, 0, last);
  }

  const returnLeg: Fixture[] = firstLeg.map((f) => ({
    id: `${prefix}_r${f.matchday + rounds}_${f.homeTeamId}_${f.awayTeamId}`,
    matchday: f.matchday + rounds,
    homeTeamId: f.awayTeamId,
    awayTeamId: f.homeTeamId,
    played: false,
  }));

  return [...firstLeg, ...returnLeg];
}

export function emptyStandings(teamIds: string[]): StandingRow[] {
  return teamIds.map((teamId) => ({
    teamId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    pts: 0,
  }));
}

export function createNewsItem(
  seasonLabel: string,
  day: number,
  category: NewsCategory,
  headline: string,
  body: string,
  teamId?: string
): NewsItem {
  return {
    id: makeId('news'),
    day,
    seasonLabel,
    category,
    headline,
    body,
    teamId,
  };
}

export function prependNews(existing: NewsItem[], items: NewsItem[]): NewsItem[] {
  return [...items, ...existing].slice(0, 60);
}

export function getDivisionName(div: DivisionId): string {
  return DIVISION_META[div]?.name ?? 'Premier League';
}

export function getSeasonLabel(seasonNumber: number): string {
  const start = 2026 + (seasonNumber - 1);
  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`;
}

export function isWorldCupSeason(seasonNumber: number): boolean {
  return seasonNumber > 0 && seasonNumber % 4 === 0;
}

export function matchNationalTeamIdForCountry(country: string): string {
  const nations = getNationalTeams();
  const exact = nations.find((n) => n.country.toLowerCase() === country.toLowerCase() || n.name.toLowerCase() === country.toLowerCase());
  return exact?.id ?? nations[0]?.id ?? 'spain';
}

function calcPlayerValue(rating: number, age: number): number {
  const base = Math.max(4, Math.pow(Math.max(1, rating - 58), 1.48) * 1.4);
  const ageFactor = age <= 22 ? 1.25 : age <= 27 ? 1.05 : age <= 31 ? 0.72 : 0.4;
  return Math.max(2, Math.round(base * ageFactor));
}

export function generateAcademyPlayer(
  teamId: string,
  division: DivisionId,
  seasonLabel: string
): AcademyPlayer {
  const club = getTeamById(teamId);
  const positions: Position[] = ['GK', 'DEF', 'MID', 'FWD'];
  const position = positions[randInt(0, 3)];
  const first = ACADEMY_FIRST_NAMES[randInt(0, ACADEMY_FIRST_NAMES.length - 1)];
  const last = ACADEMY_LAST_NAMES[randInt(0, ACADEMY_LAST_NAMES.length - 1)];
  const age = randInt(16, 19);
  const divBoost = isTop5League(division) ? 4 : 1;
  const rating = randInt(61, 70) + divBoost;
  const potential = Math.min(93, rating + randInt(9, 19));
  const useClubNation = Math.random() < 0.65 && club.country;
  const nationality = useClubNation ? club.country : NATIONALITIES_LIST[randInt(0, NATIONALITIES_LIST.length - 1)];

  const pace = Math.min(92, rating + (position === 'FWD' ? 6 : position === 'GK' ? -20 : 2));
  const shooting = Math.min(90, rating + (position === 'FWD' ? 5 : position === 'DEF' ? -18 : position === 'GK' ? -22 : 0));
  const passing = Math.min(90, rating + (position === 'MID' ? 5 : position === 'GK' ? -8 : 0));
  const defending = Math.min(90, rating + (position === 'DEF' || position === 'GK' ? 6 : -18));

  return {
    id: makeId(`acad_${teamId}`),
    name: `${first} ${last}`,
    shortName: last,
    number: randInt(32, 99),
    position,
    rating,
    pace: Math.max(38, pace),
    shooting: Math.max(32, shooting),
    passing: Math.max(40, passing),
    defending: Math.max(32, defending),
    nationality,
    valueMillions: calcPlayerValue(rating, age),
    age,
    potential,
    joinedSeason: seasonLabel,
  };
}

export function buildInitialDivisionsAndWorld(): {
  divisions: Record<DivisionId, DivisionState>;
  worldClubs: Record<string, WorldClubState>;
  news: NewsItem[];
} {
  // Place every club into its authentic country mini-league (11 European leagues, 64 clubs total)
  const allClubs = [...getClubTeams()];
  const worldClubs: Record<string, WorldClubState> = {};
  const divisions = {} as Record<DivisionId, DivisionState>;
  const news: NewsItem[] = [];

  for (const divId of DIVISION_ORDER) {
    const teams = allClubs
      .filter((c) => c.leagueId === divId)
      .sort((a, b) => b.rating - a.rating || b.budgetMillions - a.budgetMillions);
    const teamIds = teams.map((t) => t.id);
    divisions[divId] = {
      id: divId,
      name: DIVISION_META[divId].name,
      fixtures: buildDoubleRoundRobinFixtures(teamIds, divId),
      standings: emptyStandings(teamIds),
    };
    for (const tm of teams) {
      const academy: AcademyPlayer[] = [
        generateAcademyPlayer(tm.id, divId, '2026/27'),
        generateAcademyPlayer(tm.id, divId, '2026/27'),
        generateAcademyPlayer(tm.id, divId, '2026/27'),
      ];
      worldClubs[tm.id] = {
        teamId: tm.id,
        division: divId,
        budgetMillions: tm.budgetMillions,
        squad: tm.squad.map((pl) => ({ ...pl, injuryWeeks: 0 })),
        academy,
      };
    }
  }

  news.push(
    createNewsItem(
      '2026/27',
      1,
      'league',
      '11 European Country Leagues Kick Off!',
      '64 European clubs compete inside their own domestic leagues: Top 5 leagues (8 clubs each, Top 2 → Champions League) plus 6 classic European leagues (4 clubs each, Champion → Champions League).'
    ),
    createNewsItem(
      '2026/27',
      1,
      'cup',
      '16-Club Champions League Draw Complete',
      '4 groups of 4 kick off Europe’s elite competition. Top 2 from each group advance to the Quarter-Finals for huge transfer budget prizes.'
    )
  );

  return { divisions, worldClubs, news };
}

export function buildSingleRoundRobinMatchesForIds(
  idPrefix: string,
  labelPrefix: string,
  groupId: string | undefined,
  teamIds: string[],
  maxRounds?: number
): CupMatch[] {
  // General circle-method single round-robin supporting any team count (4, 5, 8, 12, 16, 20, 64, 84...)
  const list = [...teamIds];
  if (list.length % 2 === 1) list.push('__BYE__');
  const n = list.length;
  const totalRounds = n - 1;
  const rounds = maxRounds ? Math.min(totalRounds, maxRounds) : totalRounds;
  const out: CupMatch[] = [];
  let idx = 0;

  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a === '__BYE__' || b === '__BYE__') continue;
      out.push({
        id: `${idPrefix}_m${idx}`,
        round: -1,
        slot: idx,
        label: `${labelPrefix} · MD ${r + 1}`,
        groupId,
        matchday: r + 1,
        homeTeamId: r % 2 === 0 ? a : b,
        awayTeamId: r % 2 === 0 ? b : a,
        played: false,
      });
      idx += 1;
    }
    const last = list.pop()!;
    list.splice(1, 0, last);
  }
  return out;
}

function buildSingleRoundRobinGroupMatches(
  cupType: 'champions_league' | 'world_cup',
  groupId: string,
  teamIds: string[]
): CupMatch[] {
  return buildSingleRoundRobinMatchesForIds(`${cupType}_g${groupId}`, `Group ${groupId}`, groupId, teamIds);
}

export function computeThirdPlaceRanking(
  groups: NonNullable<CupTournament['groups']>
): NonNullable<CupTournament['thirdPlaceRanking']> {
  if (groups.length === 4) return []; // 4 groups -> exact top 2 qualify (8 QF teams)
  const thirds = groups
    .map((g) => {
      const sorted = sortStandings(g.standings);
      const row = sorted[2];
      return row ? { teamId: row.teamId, groupId: g.id, row, qualified: false } : null;
    })
    .filter((x): x is { teamId: string; groupId: string; row: StandingRow; qualified: boolean } => Boolean(x));

  thirds.sort((a, b) => {
    if (b.row.pts !== a.row.pts) return b.row.pts - a.row.pts;
    const gdA = a.row.gf - a.row.ga;
    const gdB = b.row.gf - b.row.ga;
    if (gdB !== gdA) return gdB - gdA;
    return b.row.gf - a.row.gf;
  });

  return thirds.map((entry, idx) => ({ ...entry, qualified: idx < 2 }));
}

function advanceGroupsToQuarterFinals(cup: CupTournament): CupTournament {
  if (!cup.groups) return cup;

  // 4-group format (16-club UCL 4x4 or 20-nation World Cup 4x5): Top 2 from each group = 8 QF teams!
  if (cup.groups.length === 4) {
    const gA = sortStandings(cup.groups[0].standings);
    const gB = sortStandings(cup.groups[1].standings);
    const gC = sortStandings(cup.groups[2].standings);
    const gD = sortStandings(cup.groups[3].standings);
    const nextMatches = cup.matches.map((m) => {
      if (m.round !== 1) return m;
      if (m.slot === 0) return { ...m, homeTeamId: gA[0]?.teamId ?? null, awayTeamId: gB[1]?.teamId ?? null };
      if (m.slot === 1) return { ...m, homeTeamId: gC[0]?.teamId ?? null, awayTeamId: gD[1]?.teamId ?? null };
      if (m.slot === 2) return { ...m, homeTeamId: gB[0]?.teamId ?? null, awayTeamId: gA[1]?.teamId ?? null };
      if (m.slot === 3) return { ...m, homeTeamId: gD[0]?.teamId ?? null, awayTeamId: gC[1]?.teamId ?? null };
      return m;
    });
    return { ...cup, stage: 'knockout', thirdPlaceRanking: [], matches: nextMatches };
  }

  // Legacy 3-group format fallback
  if (cup.groups.length !== 3) return cup;
  const gA = sortStandings(cup.groups[0].standings);
  const gB = sortStandings(cup.groups[1].standings);
  const gC = sortStandings(cup.groups[2].standings);
  const thirds = computeThirdPlaceRanking(cup.groups);
  const bestThirds = thirds.filter((t) => t.qualified);

  let oppA = bestThirds[0]?.teamId ?? null;
  let oppB = bestThirds[1]?.teamId ?? null;
  if (bestThirds[0]?.groupId === 'A' && bestThirds[1]?.groupId !== 'A') {
    oppA = bestThirds[1]?.teamId ?? null;
    oppB = bestThirds[0]?.teamId ?? null;
  } else if (bestThirds[1]?.groupId === 'B' && bestThirds[0]?.groupId !== 'B') {
    oppA = bestThirds[1]?.teamId ?? null;
    oppB = bestThirds[0]?.teamId ?? null;
  }

  const nextMatches = cup.matches.map((m) => {
    if (m.round !== 1) return m;
    if (m.slot === 0) return { ...m, homeTeamId: gA[0]?.teamId ?? null, awayTeamId: oppA };
    if (m.slot === 1) return { ...m, homeTeamId: gB[0]?.teamId ?? null, awayTeamId: oppB };
    if (m.slot === 2) return { ...m, homeTeamId: gC[0]?.teamId ?? null, awayTeamId: gA[1]?.teamId ?? null };
    if (m.slot === 3) return { ...m, homeTeamId: gB[1]?.teamId ?? null, awayTeamId: gC[1]?.teamId ?? null };
    return m;
  });

  return { ...cup, stage: 'knockout', thirdPlaceRanking: thirds, matches: nextMatches };
}

/** Build a 4-group tournament: 16 teams (4x4) or 20 teams (4x5) -> Top 2 per group -> QF -> SF -> Final! */
export function createFourGroupCup(
  type: 'champions_league' | 'world_cup',
  seasonLabel: string,
  seededTeamIds: string[],
  userTeamId?: string
): CupTournament {
  const maxTeams = type === 'world_cup' ? 20 : 16;
  const uniqueIds = Array.from(new Set(seededTeamIds)).slice(0, maxTeams);
  const groupIds = ['A', 'B', 'C', 'D'];
  const buckets: string[][] = [[], [], [], []];

  // Snake/pot seeding across 4 balanced groups
  for (let potStart = 0; potStart < uniqueIds.length; potStart += 4) {
    const pot = shuffle(uniqueIds.slice(potStart, potStart + 4));
    pot.forEach((tid, idx) => {
      if (tid) buckets[idx].push(tid);
    });
  }

  const groups = groupIds.map((gid, i) => ({
    id: gid,
    name: `Group ${gid}`,
    teamIds: buckets[i],
    standings: emptyStandings(buckets[i]),
  }));

  const groupMatches: CupMatch[] = groups.flatMap((g) =>
    buildSingleRoundRobinGroupMatches(type, g.id, g.teamIds)
  );

  const knockoutMatches: CupMatch[] = [];
  for (let i = 0; i < 4; i++) {
    knockoutMatches.push({
      id: `${type}_r1_${i}`,
      round: 1,
      slot: i,
      label: 'Quarter-Final',
      homeTeamId: null,
      awayTeamId: null,
      played: false,
    });
  }
  for (let i = 0; i < 2; i++) {
    knockoutMatches.push({
      id: `${type}_r2_${i}`,
      round: 2,
      slot: i,
      label: 'Semi-Final',
      homeTeamId: null,
      awayTeamId: null,
      played: false,
    });
  }
  knockoutMatches.push({
    id: `${type}_r3_0`,
    round: 3,
    slot: 0,
    label: type === 'world_cup' ? 'World Cup Final' : 'Champions League Final',
    homeTeamId: null,
    awayTeamId: null,
    played: false,
  });

  const year = 2026 + Math.max(0, parseInt(seasonLabel.slice(0, 4), 10) - 2026);
  return {
    id: makeId(type),
    type,
    name: type === 'world_cup' ? `World Cup ${year}` : 'Champions League',
    seasonLabel,
    teamIds: uniqueIds,
    stage: 'groups',
    groups,
    thirdPlaceRanking: [],
    matches: [...groupMatches, ...knockoutMatches],
    completed: false,
    userTeamId,
  };
}

export function createChampionsLeagueFromStandings(
  divisions: Record<DivisionId, DivisionState>,
  seasonLabel: string,
  userTeamId?: string,
  isInitialSeason = false
): CupTournament {
  // Exact 16-club realistic qualification: Top 2 from each Top 5 league (10) + Champion from each of the 6 other leagues (6)
  const picks: string[] = [];
  for (const d of DIVISION_ORDER) {
    const spots = DIVISION_META[d].uclSpots;
    const divState = divisions[d];
    if (!divState) continue;
    if (isInitialSeason) {
      const top = [...divState.standings]
        .map((r) => getTeamById(r.teamId))
        .sort((a, b) => b.rating - a.rating)
        .slice(0, spots)
        .map((t) => t.id);
      picks.push(...top);
    } else {
      const top = sortStandings(divState.standings).slice(0, spots).map((r) => r.teamId);
      picks.push(...top);
    }
  }
  return createFourGroupCup('champions_league', seasonLabel, picks, userTeamId);
}

export function createWorldCupTournament(seasonLabel: string, userNationalTeamId?: string): CupTournament {
  // All 20 FIFA Top-20 national teams in 4 groups of 5 -> Top 2 per group -> QF -> SF -> Final!
  const nations = [...getNationalTeams()].sort((a, b) => b.rating - a.rating).map((n) => n.id);
  return createFourGroupCup('world_cup', seasonLabel, nations, userNationalTeamId);
}

export function applyCupMatchResult(
  cup: CupTournament,
  matchId: string,
  homeScore: number,
  awayScore: number,
  penalties?: { homePenScore: number; awayPenScore: number }
): CupTournament {
  let next: CupTournament = {
    ...cup,
    matches: cup.matches.map((m) => ({ ...m })),
    groups: cup.groups?.map((g) => ({ ...g, standings: g.standings.map((r) => ({ ...r })) })),
  };
  const m = next.matches.find((x) => x.id === matchId);
  if (!m || !m.homeTeamId || !m.awayTeamId || m.played) return next;

  // Group stage match: draws allowed, update group standings & check for knockout seeding
  if (m.round === -1 && m.groupId && next.groups) {
    m.homeScore = homeScore;
    m.awayScore = awayScore;
    m.winnerId = homeScore > awayScore ? m.homeTeamId : awayScore > homeScore ? m.awayTeamId : null;
    m.played = true;

    const grp = next.groups.find((g) => g.id === m.groupId);
    if (grp) {
      applyResultToStandings(grp.standings, m.homeTeamId, m.awayTeamId, homeScore, awayScore);
      grp.standings = sortStandings(grp.standings);
    }
    next.thirdPlaceRanking = computeThirdPlaceRanking(next.groups);

    const allGroupsDone = next.matches.filter((x) => x.round === -1).every((x) => x.played);
    if (allGroupsDone && next.stage !== 'knockout') {
      next = advanceGroupsToQuarterFinals(next);
    }
    return next;
  }

  // Knockout match
  let hs = homeScore;
  let as = awayScore;
  if (penalties) {
    m.homePenScore = penalties.homePenScore;
    m.awayPenScore = penalties.awayPenScore;
    m.winnerId = penalties.homePenScore >= penalties.awayPenScore ? m.homeTeamId : m.awayTeamId;
  } else {
    if (hs === as) {
      if (Math.random() < 0.5) hs += 1;
      else as += 1;
    }
    m.winnerId = hs > as ? m.homeTeamId : m.awayTeamId;
  }
  m.homeScore = hs;
  m.awayScore = as;
  m.played = true;

  // Advance winner
  if (m.round === 0) {
    const qf = next.matches.find((x) => x.round === 1 && x.slot === m.slot);
    if (qf) qf.awayTeamId = m.winnerId;
  } else if (m.round === 1) {
    const sf = next.matches.find((x) => x.round === 2 && x.slot === Math.floor(m.slot / 2));
    if (sf) {
      if (m.slot % 2 === 0) sf.homeTeamId = m.winnerId;
      else sf.awayTeamId = m.winnerId;
    }
  } else if (m.round === 2) {
    const fin = next.matches.find((x) => x.round === 3 && x.slot === 0);
    if (fin) {
      if (m.slot === 0) fin.homeTeamId = m.winnerId;
      else fin.awayTeamId = m.winnerId;
    }
  } else if (m.round === 3) {
    next.completed = true;
    next.championTeamId = m.winnerId;
    next.runnerUpTeamId = m.winnerId === m.homeTeamId ? m.awayTeamId : m.homeTeamId;
  }

  return next;
}

export function simulateOtherCupMatches(
  cup: CupTournament,
  skipMatchId?: string
): { cup: CupTournament; news: NewsItem[] } {
  let curr = cup;
  const news: NewsItem[] = [];
  for (const round of [-1, 0, 1, 2, 3]) {
    const ready = curr.matches.filter(
      (m) =>
        m.round === round &&
        !m.played &&
        m.id !== skipMatchId &&
        m.homeTeamId &&
        m.awayTeamId &&
        m.homeTeamId !== curr.userTeamId &&
        m.awayTeamId !== curr.userTeamId
    );
    for (const m of ready) {
      const res = simulateQuickMatchResult(m.homeTeamId!, m.awayTeamId!, round === -1);
      curr = applyCupMatchResult(curr, m.id, res.homeScore, res.awayScore);
    }
  }
  if (curr.stage === 'knockout' && cup.stage === 'groups') {
    const isFour = (curr.groups?.length ?? 0) === 4;
    const best = (curr.thirdPlaceRanking ?? []).filter((t) => t.qualified).map((t) => getTeamById(t.teamId).shortName);
    news.push(
      createNewsItem(
        curr.seasonLabel,
        0,
        'cup',
        `${curr.name} Group Stage Complete!`,
        isFour
          ? `The top 2 teams from Groups A, B, C & D advance to the Quarter-Finals!`
          : `Top 2 from Groups A, B & C plus best 3rd-place finishers ${best.join(' & ')} reach the Quarter-Finals!`
      )
    );
  }
  if (curr.completed && curr.championTeamId && !cup.completed) {
    const champ = getTeamById(curr.championTeamId);
    news.push(
      createNewsItem(
        curr.seasonLabel,
        0,
        'cup',
        `${champ.name} win the ${curr.name}!`,
        curr.type === 'world_cup'
          ? `${champ.name} conquer all 20 nations to lift the prestigious World Cup trophy!`
          : `${champ.name} take home the Champions League crown and a €${UCL_PRIZES.champion}M prize bonus!`,
        curr.championTeamId
      )
    );
  }
  return { cup: curr, news };
}

export function findNextUserCupMatch(cup: CupTournament | null): CupMatch | null {
  if (!cup || cup.completed || !cup.userTeamId) return null;
  const userMatches = cup.matches.filter(
    (m) =>
      !m.played &&
      m.homeTeamId &&
      m.awayTeamId &&
      (m.homeTeamId === cup.userTeamId || m.awayTeamId === cup.userTeamId)
  );
  // Prioritize group matches in matchday order first
  userMatches.sort((a, b) => a.round - b.round || (a.matchday ?? 0) - (b.matchday ?? 0));
  return userMatches[0] ?? null;
}

export function isTeamAliveInCup(cup: CupTournament | null, teamId?: string): boolean {
  if (!cup || !teamId || !cup.teamIds.includes(teamId)) return false;
  if (cup.completed) return false;
  if (cup.stage === 'groups') {
    return cup.matches.some((m) => m.round === -1 && !m.played && (m.homeTeamId === teamId || m.awayTeamId === teamId));
  }
  const reachedKo = cup.matches.some((m) => m.round >= 1 && (m.homeTeamId === teamId || m.awayTeamId === teamId));
  if (cup.groups && !reachedKo) return false;
  const lostKo = cup.matches.some(
    (m) => m.round >= 1 && m.played && (m.homeTeamId === teamId || m.awayTeamId === teamId) && m.winnerId !== teamId
  );
  return !lostKo;
}

export function awardUclPrizeForMatch(
  worldClubs: Record<string, WorldClubState>,
  cup: CupTournament,
  match: CupMatch,
  winnerId: string | null | undefined
): Record<string, WorldClubState> {
  if (cup.type !== 'champions_league') return worldClubs;
  const next = { ...worldClubs };
  const addPrize = (tid: string | null | undefined, amt: number) => {
    if (!tid || !next[tid]) return;
    next[tid] = { ...next[tid], budgetMillions: next[tid].budgetMillions + amt };
  };
  if (match.round === -1) {
    if (winnerId) addPrize(winnerId, UCL_PRIZES.groupWin);
    else {
      addPrize(match.homeTeamId, UCL_PRIZES.groupDraw);
      addPrize(match.awayTeamId, UCL_PRIZES.groupDraw);
    }
    return next;
  }
  if (!winnerId) return next;
  if (match.round === 0) addPrize(winnerId, UCL_PRIZES.playInWin);
  else if (match.round === 1) addPrize(winnerId, UCL_PRIZES.qfWin);
  else if (match.round === 2) addPrize(winnerId, UCL_PRIZES.sfWin);
  else if (match.round === 3) {
    const runner = winnerId === match.homeTeamId ? match.awayTeamId : match.homeTeamId;
    addPrize(winnerId, UCL_PRIZES.champion);
    addPrize(runner, UCL_PRIZES.runnerUp);
  }
  return next;
}

function applyResultToStandings(standings: StandingRow[], homeId: string, awayId: string, hs: number, as: number): void {
  const home = standings.find((r) => r.teamId === homeId);
  const away = standings.find((r) => r.teamId === awayId);
  if (!home || !away) return;
  home.played += 1;
  away.played += 1;
  home.gf += hs;
  home.ga += as;
  away.gf += as;
  away.ga += hs;
  if (hs > as) {
    home.won += 1;
    home.pts += 3;
    away.lost += 1;
  } else if (as > hs) {
    away.won += 1;
    away.pts += 3;
    home.lost += 1;
  } else {
    home.drawn += 1;
    away.drawn += 1;
    home.pts += 1;
    away.pts += 1;
  }
}

function creditSimGoalsToStats(
  worldClubs: Record<string, WorldClubState>,
  stats: Record<string, PlayerSeasonStats>,
  teamId: string,
  goalsScored: number
): void {
  const club = worldClubs[teamId];
  if (!club) return;
  const available = club.squad.filter((pl) => !pl.retired && (pl.injuryWeeks ?? 0) === 0);
  const pool = available.length > 0 ? available : club.squad;
  if (pool.length === 0) return;

  for (const pl of pool.slice(0, 4)) {
    const entry = stats[pl.id] ?? { playerId: pl.id, name: pl.name, teamId, goals: 0, assists: 0, apps: 0 };
    entry.apps += 1;
    stats[pl.id] = entry;
  }
  const attackers = [...pool].sort((a, b) => b.shooting - a.shooting);
  const creators = [...pool].sort((a, b) => b.passing - a.passing);
  for (let i = 0; i < goalsScored; i++) {
    const scorer = attackers[Math.random() < 0.65 ? 0 : Math.min(attackers.length - 1, randInt(0, 3))];
    const sEntry = stats[scorer.id] ?? { playerId: scorer.id, name: scorer.name, teamId, goals: 0, assists: 0, apps: 1 };
    sEntry.goals += 1;
    stats[scorer.id] = sEntry;
    if (Math.random() < 0.68 && creators.length > 1) {
      const assister = creators.find((c) => c.id !== scorer.id) ?? creators[0];
      const aEntry = stats[assister.id] ?? { playerId: assister.id, name: assister.name, teamId, goals: 0, assists: 0, apps: 1 };
      aEntry.assists += 1;
      stats[assister.id] = aEntry;
    }
  }
}

/** Tick injuries down, occasionally trigger a new realistic injury, and generate lively matchday news/rumours. */
export function simulateWorldRound(opts: {
  divisions: Record<DivisionId, DivisionState>;
  worldClubs: Record<string, WorldClubState>;
  playerStats: Record<string, PlayerSeasonStats>;
  matchday: number;
  seasonLabel: string;
  worldDay: number;
  userTeamId: string;
  skipFixtureId?: string;
}): {
  divisions: Record<DivisionId, DivisionState>;
  worldClubs: Record<string, WorldClubState>;
  playerStats: Record<string, PlayerSeasonStats>;
  news: NewsItem[];
} {
  const nextDivs = {} as Record<DivisionId, DivisionState>;
  for (const d of DIVISION_ORDER) {
    if (!opts.divisions[d]) continue;
    nextDivs[d] = {
      ...opts.divisions[d],
      fixtures: opts.divisions[d].fixtures.map((f) => ({ ...f })),
      standings: opts.divisions[d].standings.map((r) => ({ ...r })),
    };
  }
  const nextClubs: Record<string, WorldClubState> = {};
  for (const [id, wc] of Object.entries(opts.worldClubs)) {
    nextClubs[id] = {
      ...wc,
      squad: wc.squad.map((p) => ({ ...p })),
      academy: wc.academy.map((a) => ({ ...a })),
    };
  }
  const nextStats: Record<string, PlayerSeasonStats> = {};
  for (const [k, v] of Object.entries(opts.playerStats)) nextStats[k] = { ...v };
  const news: NewsItem[] = [];

  // 1. Tick existing injuries down by 1 matchday
  for (const wc of Object.values(nextClubs)) {
    for (const pl of wc.squad) {
      if ((pl.injuryWeeks ?? 0) > 0) {
        pl.injuryWeeks = Math.max(0, (pl.injuryWeeks ?? 0) - 1);
        if (pl.injuryWeeks === 0) {
          if (wc.teamId === opts.userTeamId) {
            news.push(
              createNewsItem(
                opts.seasonLabel,
                opts.worldDay,
                'injury',
                `${pl.shortName} returns to full training`,
                `${pl.name} has recovered from ${pl.injuryName ?? 'injury'} and is available for selection again.`,
                wc.teamId
              )
            );
          }
          pl.injuryName = undefined;
        }
      }
    }
  }

  // 2. Simulate all remaining fixtures across ALL 11 European leagues for this matchday
  let bigUpset: { home: string; away: string; hs: number; as: number; div: string } | null = null;
  for (const divId of DIVISION_ORDER) {
    const div = nextDivs[divId];
    if (!div) continue;
    for (const f of div.fixtures) {
      if (f.matchday !== opts.matchday || f.played || f.id === opts.skipFixtureId) continue;
      const sim = simulateQuickMatchResult(f.homeTeamId, f.awayTeamId, true);
      f.played = true;
      f.homeScore = sim.homeScore;
      f.awayScore = sim.awayScore;
      applyResultToStandings(div.standings, f.homeTeamId, f.awayTeamId, sim.homeScore, sim.awayScore);
      creditSimGoalsToStats(nextClubs, nextStats, f.homeTeamId, sim.homeScore);
      creditSimGoalsToStats(nextClubs, nextStats, f.awayTeamId, sim.awayScore);

      // Track notable headline result
      const hTeam = getTeamById(f.homeTeamId);
      const aTeam = getTeamById(f.awayTeamId);
      if (Math.abs(sim.homeScore - sim.awayScore) >= 3 || (aTeam.rating + 2 < hTeam.rating && sim.awayScore > sim.homeScore)) {
        bigUpset = { home: hTeam.shortName, away: aTeam.shortName, hs: sim.homeScore, as: sim.awayScore, div: div.name };
      }
    }
    div.standings = sortStandings(div.standings);
  }

  if (bigUpset) {
    news.push(
      createNewsItem(
        opts.seasonLabel,
        opts.worldDay,
        'match',
        `${bigUpset.home} ${bigUpset.hs}–${bigUpset.as} ${bigUpset.away} stuns ${bigUpset.div}`,
        `A dramatic Matchday ${opts.matchday} result shook up the ${bigUpset.div} table.`
      )
    );
  }

  // 3. Occasional injury (keeps squads realistic without being frustrating)
  if (Math.random() < 0.35) {
    const userClub = nextClubs[opts.userTeamId];
    const targetClub = Math.random() < 0.45 && userClub ? userClub : Object.values(nextClubs)[randInt(0, Object.keys(nextClubs).length - 1)];
    const healthy = targetClub.squad.filter((pl) => (pl.injuryWeeks ?? 0) === 0);
    if (healthy.length > 5) {
      const victim = healthy[randInt(0, healthy.length - 1)];
      const inj = INJURY_TYPES[randInt(0, INJURY_TYPES.length - 1)];
      const weeks = randInt(inj.minWeeks, inj.maxWeeks);
      victim.injuryWeeks = weeks;
      victim.injuryName = inj.name;
      news.push(
        createNewsItem(
          opts.seasonLabel,
          opts.worldDay,
          'injury',
          `${victim.shortName} ruled out for ${weeks} ${weeks === 1 ? 'matchday' : 'matchdays'}`,
          `${getTeamById(targetClub.teamId).shortName} confirm ${victim.name} picked up a ${inj.name.toLowerCase()}.`,
          targetClub.teamId
        )
      );
    }
  }

  // 4. Daily transfer rumour
  if (Math.random() < 0.55) {
    const clubList = Object.values(nextClubs);
    const seller = clubList[randInt(0, clubList.length - 1)];
    const buyer = clubList.find((c) => c.teamId !== seller.teamId && c.budgetMillions >= 30);
    const star = seller.squad.find((p) => p.rating >= 80);
    if (buyer && star) {
      news.push(
        createNewsItem(
          opts.seasonLabel,
          opts.worldDay,
          'rumour',
          `Rumour: ${getTeamById(buyer.teamId).shortName} monitoring ${star.shortName}`,
          `Reports link ${getTeamById(buyer.teamId).name} with a €${star.valueMillions}M move for ${getTeamById(seller.teamId).shortName}'s ${star.position} ahead of the transfer window.`,
          buyer.teamId
        )
      );
    }
  }

  return { divisions: nextDivs, worldClubs: nextClubs, playerStats: nextStats, news };
}

/** Calculate Ballon d'Or across ALL 11 domestic leagues + Champions League + World Cup! */
export function computeBallonDor(opts: {
  seasonLabel: string;
  divisions: Record<DivisionId, DivisionState>;
  worldClubs: Record<string, WorldClubState>;
  playerStats: Record<string, PlayerSeasonStats>;
  championsLeague: CupTournament | null;
  worldCup: CupTournament | null;
  userPro?: {
    id: string;
    name: string;
    clubId: string;
    nationalTeamId?: string;
    rating: number;
    goals: number;
    assists: number;
  };
}): BallonDorResult {
  const candidates: BallonDorEntry[] = [];

  const divWinners: Partial<Record<DivisionId, string>> = {};
  for (const d of DIVISION_ORDER) {
    if (opts.divisions[d]) {
      divWinners[d] = sortStandings(opts.divisions[d].standings)[0]?.teamId;
    }
  }
  const uclChamp = opts.championsLeague?.championTeamId;
  const wcChamp = opts.worldCup?.championTeamId;

  const evalTeamTrophies = (clubId: string, natId?: string): { trophies: string[]; bonus: number } => {
    const trophies: string[] = [];
    let bonus = 0;
    for (const d of DIVISION_ORDER) {
      if (divWinners[d] === clubId) {
        trophies.push(DIVISION_META[d].name);
        bonus += isTop5League(d) ? 24 : 12;
      }
    }
    if (uclChamp === clubId) { trophies.push('Champions League'); bonus += 34; }
    if (wcChamp && natId && wcChamp === natId) {
      trophies.push('World Cup');
      bonus += 46;
    }
    return { trophies, bonus };
  };

  for (const wc of Object.values(opts.worldClubs)) {
    const divMult = isTop5League(wc.division) ? 1.15 : 0.95;
    for (const pl of wc.squad) {
      const st = opts.playerStats[pl.id];
      const goals = st?.goals ?? 0;
      const assists = st?.assists ?? 0;
      const natId = matchNationalTeamIdForCountry(pl.nationality);
      const { trophies, bonus } = evalTeamTrophies(wc.teamId, getNationalTeams().some((n) => n.id === natId && n.country === pl.nationality) ? natId : undefined);
      const perfScore = (goals * 6.5 + assists * 4.2) * divMult;
      const ratingScore = Math.max(0, pl.rating - 74) * 2.1;
      const score = Math.round(perfScore + ratingScore + bonus);
      candidates.push({
        playerId: pl.id,
        playerName: pl.name,
        teamId: wc.teamId,
        rating: pl.rating,
        goals,
        assists,
        trophies,
        score,
      });
    }
  }

  if (opts.userPro) {
    const clubDiv = opts.worldClubs[opts.userPro.clubId]?.division ?? 'premier_league';
    const divMult = isTop5League(clubDiv) ? 1.15 : 0.95;
    const { trophies, bonus } = evalTeamTrophies(opts.userPro.clubId, opts.userPro.nationalTeamId);
    const score = Math.round(
      (opts.userPro.goals * 6.5 + opts.userPro.assists * 4.2) * divMult +
        Math.max(0, opts.userPro.rating - 74) * 2.1 +
        bonus
    );
    candidates.push({
      playerId: opts.userPro.id,
      playerName: opts.userPro.name,
      teamId: opts.userPro.clubId,
      rating: opts.userPro.rating,
      goals: opts.userPro.goals,
      assists: opts.userPro.assists,
      trophies,
      score,
      isUserPro: true,
    });
  }

  const top5 = candidates.sort((a, b) => b.score - a.score || b.goals - a.goals).slice(0, 5);
  return {
    seasonLabel: opts.seasonLabel,
    winner: top5[0],
    top5,
  };
}

/** Run realistic AI-to-AI transfers between clubs respecting each club's live budget! */
export function runAiTransfers(
  worldClubs: Record<string, WorldClubState>,
  seasonLabel: string,
  worldDay: number,
  excludeClubId?: string
): { worldClubs: Record<string, WorldClubState>; transfers: TransferRecord[]; news: NewsItem[] } {
  const next: Record<string, WorldClubState> = {};
  for (const [id, wc] of Object.entries(worldClubs)) {
    next[id] = {
      ...wc,
      squad: wc.squad.map((p) => ({ ...p })),
      academy: wc.academy.map((a) => ({ ...a })),
    };
  }
  const transfers: TransferRecord[] = [];
  const news: NewsItem[] = [];
  const clubIds = Object.keys(next).filter((id) => id !== excludeClubId);
  const attempts = randInt(5, 9);

  for (let i = 0; i < attempts; i++) {
    const buyerId = clubIds[randInt(0, clubIds.length - 1)];
    const sellerId = clubIds[randInt(0, clubIds.length - 1)];
    if (!buyerId || !sellerId || buyerId === sellerId) continue;

    const buyer = next[buyerId];
    const seller = next[sellerId];
    if (seller.squad.length <= 6 || buyer.squad.length >= 13) continue;

    const maxBudget = buyer.budgetMillions * 0.72;
    const targets = seller.squad.filter((p) => p.valueMillions <= maxBudget && p.rating >= 77 && p.age <= 31);
    if (targets.length === 0) continue;

    const target = targets[randInt(0, targets.length - 1)];
    const fee = Math.max(4, Math.round(target.valueMillions * (0.92 + Math.random() * 0.2)));
    if (buyer.budgetMillions < fee) continue;

    // Move player!
    seller.squad = seller.squad.filter((p) => p.id !== target.id);
    buyer.squad = [{ ...target, injuryWeeks: 0, injuryName: undefined }, ...buyer.squad];
    buyer.budgetMillions -= fee;
    seller.budgetMillions += fee;

    transfers.push({
      id: makeId('tr'),
      seasonLabel,
      playerName: target.name,
      position: target.position,
      rating: target.rating,
      fromTeamId: sellerId,
      toTeamId: buyerId,
      feeMillions: fee,
    });
    news.push(
      createNewsItem(
        seasonLabel,
        worldDay,
        'transfer',
        `DONE DEAL: ${target.shortName} joins ${getTeamById(buyerId).shortName} (€${fee}M)`,
        `${getTeamById(buyerId).name} complete the signing of ${target.position} ${target.name} (${target.rating} OVR) from ${getTeamById(sellerId).name}.`,
        buyerId
      )
    );
  }

  return { worldClubs: next, transfers, news };
}

/** Age every player by +1, grow youth, decline veterans, retire 35+ stars, and emerge new academy prospects! */
export function progressWorldForNewSeason(
  worldClubs: Record<string, WorldClubState>,
  nextSeasonLabel: string,
  worldDay: number
): {
  worldClubs: Record<string, WorldClubState>;
  retiredPlayers: Array<{ name: string; teamId: string; age: number }>;
  news: NewsItem[];
} {
  const next: Record<string, WorldClubState> = {};
  const retiredPlayers: Array<{ name: string; teamId: string; age: number }> = [];
  const news: NewsItem[] = [];

  for (const [id, wc] of Object.entries(worldClubs)) {
    const surviving: CareerPlayer[] = [];
    for (const pl of wc.squad) {
      const newAge = pl.age + 1;
      const retireChance = newAge >= 41 ? 1 : newAge >= 38 ? 0.55 : newAge >= 36 ? 0.25 : newAge === 35 ? 0.08 : 0;
      if (surviving.length >= 5 && Math.random() < retireChance) {
        retiredPlayers.push({ name: pl.name, teamId: id, age: newAge });
        news.push(
          createNewsItem(
            nextSeasonLabel,
            worldDay,
            'retirement',
            `${pl.name} announces retirement at ${newAge}`,
            `After a storied career, ${getTeamById(id).shortName} bid farewell to club veteran ${pl.shortName}.`,
            id
          )
        );
        continue;
      }

      // Growth / decline curve
      let delta = 0;
      if (newAge <= 21) delta = randInt(1, 3);
      else if (newAge <= 24) delta = randInt(0, 2);
      else if (newAge <= 29) delta = Math.random() < 0.25 ? 1 : 0;
      else if (newAge <= 32) delta = Math.random() < 0.45 ? -1 : 0;
      else delta = -randInt(1, 2);

      const newRating = Math.max(60, Math.min(96, pl.rating + delta));
      surviving.push({
        ...pl,
        age: newAge,
        rating: newRating,
        pace: Math.max(38, Math.min(98, pl.pace + (newAge >= 30 ? Math.min(0, delta - (Math.random() < 0.5 ? 1 : 0)) : delta))),
        shooting: Math.max(35, Math.min(98, pl.shooting + delta)),
        passing: Math.max(40, Math.min(98, pl.passing + (newAge >= 30 ? Math.max(-1, delta) : delta))),
        defending: Math.max(32, Math.min(98, pl.defending + delta)),
        valueMillions: calcPlayerValue(newRating, newAge),
        injuryWeeks: 0,
        injuryName: undefined,
        growthDelta: delta,
      });
    }

    // Add 1–2 fresh academy prospects per club each season (cap at 5 in academy)
    const nextAcademy: AcademyPlayer[] = wc.academy.map((a) => ({ ...a, age: a.age + 1 }));
    while (nextAcademy.length < 4) {
      const wonderkid = generateAcademyPlayer(id, wc.division, nextSeasonLabel);
      nextAcademy.push(wonderkid);
      if (wonderkid.potential >= 88) {
        news.push(
          createNewsItem(
            nextSeasonLabel,
            worldDay,
            'academy',
            `Wonderkid Alert: ${wonderkid.shortName} joins ${getTeamById(id).shortName} Academy`,
            `Scouts rate ${wonderkid.age}-year-old ${wonderkid.position} ${wonderkid.name} (${wonderkid.rating} OVR / ${wonderkid.potential} POT) as a generational talent.`,
            id
          )
        );
      }
    }

    // Guarantee minimum 6 senior players by auto-promoting academy if needed
    while (surviving.length < 6 && nextAcademy.length > 0) {
      const prom = nextAcademy.shift()!;
      surviving.push({ ...prom, injuryWeeks: 0 });
    }

    next[id] = {
      ...wc,
      squad: surviving,
      academy: nextAcademy.slice(0, 5),
    };
  }

  return { worldClubs: next, retiredPlayers, news };
}

/** Start a fresh season inside each of the 11 authentic country mini-leagues (no cross-country swaps). */
export function buildPromotedDivisions(
  prevDivisions: Record<DivisionId, DivisionState>,
  worldClubs: Record<string, WorldClubState>,
  nextSeasonLabel: string
): {
  divisions: Record<DivisionId, DivisionState>;
  worldClubs: Record<string, WorldClubState>;
  leagueChampions: Record<string, string>;
  promotedToA: string[];
  relegatedToB: string[];
  promotedToB: string[];
  relegatedToC: string[];
  news: NewsItem[];
} {
  const divisions = {} as Record<DivisionId, DivisionState>;
  const leagueChampions: Record<string, string> = {};

  for (const divId of DIVISION_ORDER) {
    const prev = prevDivisions[divId];
    const teamIds = prev
      ? sortStandings(prev.standings).map((r) => r.teamId)
      : Object.values(worldClubs).filter((wc) => wc.division === divId).map((wc) => wc.teamId);
    if (prev && teamIds[0]) leagueChampions[divId] = teamIds[0];
    divisions[divId] = {
      id: divId,
      name: DIVISION_META[divId].name,
      fixtures: buildDoubleRoundRobinFixtures(teamIds, divId),
      standings: emptyStandings(teamIds),
    };
  }

  const nextClubs: Record<string, WorldClubState> = {};
  for (const [id, wc] of Object.entries(worldClubs)) {
    nextClubs[id] = { ...wc };
  }

  const topChamps = TOP5_LEAGUES.map((d) => leagueChampions[d]).filter(Boolean).map((id) => getTeamById(id).shortName);
  const news: NewsItem[] = [
    createNewsItem(
      nextSeasonLabel,
      1,
      'league',
      `${nextSeasonLabel} European Leagues Underway`,
      topChamps.length
        ? `Defending Top-5 champions: ${topChamps.join(', ')}. All 11 domestic leagues reset for the new campaign!`
        : 'All 11 European domestic leagues begin the new season.'
    ),
  ];

  return {
    divisions,
    worldClubs: nextClubs,
    leagueChampions,
    promotedToA: [],
    relegatedToB: [],
    promotedToB: [],
    relegatedToC: [],
    news,
  };
}

/** Generate realistic incoming club offers for Player Career during the Transfer Window! */
export function generateRealisticPlayerOffers(save: PlayerCareerSave): TransferOffer[] {
  const currDiv = save.division;
  const formBoost = Math.min(8, Math.floor((save.seasonGoals + save.seasonAssists * 0.7) / 2));
  const prestige = save.rating + formBoost + (save.awards.length > 0 ? 2 : 0);

  const eligible = Object.values(save.worldClubs)
    .filter((wc) => wc.teamId !== save.clubId)
    .map((wc) => ({ wc, team: getTeamById(wc.teamId) }))
    .filter(({ team }) => {
      // Only clubs near or reasonably above/below player level will bid realistically!
      const diff = team.rating - prestige;
      return diff >= -10 && diff <= 4;
    });

  const pool = eligible.length > 0
    ? shuffle(eligible).slice(0, randInt(2, 4))
    : shuffle(
        Object.values(save.worldClubs)
          .filter((wc) => wc.teamId !== save.clubId)
          .map((wc) => ({ wc, team: getTeamById(wc.teamId) }))
          .sort((a, b) => Math.abs(a.team.rating - save.rating) - Math.abs(b.team.rating - save.rating))
      ).slice(0, 2);

  return pool.map(({ wc, team }) => {
    const gap = save.rating - team.rating;
    const role: TransferOffer['role'] =
      gap >= 2 ? 'Star Player' : gap >= -2 ? 'Key Player' : gap >= -5 ? 'Rotation' : 'Prospect';
    const fee = Math.max(5, Math.round(calcPlayerValue(save.rating, save.age) * (0.9 + Math.random() * 0.25)));
    const reason =
      isTop5League(wc.division) && !isTop5League(currDiv)
        ? `Ready for a step up to ${getDivisionName(wc.division)}`
        : save.seasonGoals >= 5
          ? `Impressed by your ${save.seasonGoals} goals this season`
          : `Looking to strengthen their ${save.position} depth`;
    const salaryK = Math.max(15, Math.round((save.rating - 60) * 6 + (isTop5League(wc.division) ? 45 : 18)));

    return {
      id: makeId('offer'),
      clubId: team.id,
      division: wc.division,
      role,
      feeMillions: fee,
      reason,
      salaryK,
    };
  });
}

export function promoteAcademyPlayerInSave(save: CareerSave, academyPlayerId: string): CareerSave {
  const club = save.worldClubs[save.teamId];
  if (!club) return save;
  const prospect = club.academy.find((a) => a.id === academyPlayerId);
  if (!prospect) return save;

  const promoted: CareerPlayer = {
    ...prospect,
    injuryWeeks: 0,
  };
  const nextClub: WorldClubState = {
    ...club,
    academy: club.academy.filter((a) => a.id !== academyPlayerId),
    squad: [promoted, ...club.squad],
  };
  const nextWorld = { ...save.worldClubs, [save.teamId]: nextClub };
  const newsItem = createNewsItem(
    save.seasonLabel,
    save.worldDay,
    'academy',
    `${getTeamById(save.teamId).shortName} promote ${promoted.name}`,
    `Academy graduate ${promoted.shortName} (${promoted.age} yrs, ${promoted.rating} OVR / ${promoted.potential ?? promoted.rating} POT) signs first-team contract!`,
    save.teamId
  );

  return {
    ...save,
    worldClubs: nextWorld,
    customSquad: nextClub.squad,
    news: prependNews(save.news, [newsItem]),
    updatedAt: Date.now(),
  };
}

export function releaseAcademyPlayerInSave(save: CareerSave, academyPlayerId: string): CareerSave {
  const club = save.worldClubs[save.teamId];
  if (!club) return save;
  const nextClub: WorldClubState = {
    ...club,
    academy: club.academy.filter((a) => a.id !== academyPlayerId),
  };
  return {
    ...save,
    worldClubs: { ...save.worldClubs, [save.teamId]: nextClub },
    updatedAt: Date.now(),
  };
}
