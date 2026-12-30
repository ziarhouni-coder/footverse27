export type LeagueId =
  | 'premier_league'
  | 'la_liga'
  | 'bundesliga'
  | 'serie_a'
  | 'ligue_1'
  | 'eredivisie'
  | 'liga_portugal'
  | 'national'
  | (string & {});

export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';

export type KitPattern = 'solid' | 'stripes' | 'hoops' | 'sash' | 'halves' | 'cross';

export interface KitColors {
  primary: string;
  secondary: string;
  text: string;
  border: string;
  pattern: KitPattern;
}

export interface CrestConfig {
  shape: 'shield' | 'circle' | 'diamond' | 'banner' | 'hexagon';
  primary: string;
  secondary: string;
  accent: string;
  monogram: string;
  pattern: 'solid' | 'stripes' | 'sash' | 'halves' | 'quarters' | 'band';
  imageUrl?: string; // optional custom uploaded PNG/JPG/WebP data URL or https URL
}

export interface PlayerProfile {
  id: string;
  name: string;
  shortName: string;
  number: number;
  position: Position;
  rating: number;
  pace: number;
  shooting: number;
  passing: number;
  defending: number;
  nationality: string;
  valueMillions: number;
  age: number;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  code: string;
  leagueId: LeagueId;
  country: string;
  stadium: string;
  manager: string;
  isNational: boolean;
  rating: number;
  attack: number;
  midfield: number;
  defense: number;
  budgetMillions: number;
  homeKit: KitColors;
  awayKit: KitColors;
  crest: CrestConfig;
  squad: PlayerProfile[];
}

export interface League {
  id: LeagueId;
  name: string;
  shortName: string;
  country: string;
  season: string;
  accent: string;
  description: string;
}

export type StadiumId = 'classic' | 'big' | 'grand' | 'rounded' | 'futsal' | 'world_cup';

export type PitchThemeId = 'classic_turf' | 'night_stadium' | 'world_cup_sun' | 'futsal_wood' | 'winter_frost';

export type BotDifficulty = 'amateur' | 'pro' | 'world_class' | 'legendary';

export type TeamSide = 'home' | 'away' | 'spectator';

export interface StadiumSpec {
  id: StadiumId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  fieldWidth: number;
  fieldHeight: number;
  goalHalfHeight: number;
  goalDepth: number;
  postRadius: number;
  cornerRadius: number;
  playerRadius: number;
  ballRadius: number;
  ballMass: number;
  ballDamping: number;
  playerMass: number;
  playerDamping: number;
  playerAccel: number;
  kickAccel: number;
  kickStrength: number;
  powerKickStrength: number;
  kickOffRadius: number;
  recommendedSize: number;
}

export interface PitchTheme {
  id: PitchThemeId;
  name: string;
  outerBg: string;
  stripeA: string;
  stripeB: string;
  lineColor: string;
  netColor: string;
  netFrame: string;
  postColor: string;
  wallColor: string;
  ambientGlow?: string;
}

export interface MatchSettings {
  stadiumId: StadiumId;
  themeId: PitchThemeId;
  teamSize: number; // 1 to 5 players per side
  timeLimitSeconds: number; // 0 = unlimited
  scoreLimit: number; // 0 = unlimited
  difficulty: BotDifficulty;
  extraTimeGoldenGoal: boolean;
  penaltiesAfterExtraTime?: boolean;
}

export interface PlayerInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  kick: boolean;
  kickPressed?: boolean; // edge trigger for instant snap kick
  chargeLevel?: number; // 0..1 optional charge boost
}

export interface DiscPlayer {
  id: string;
  playerId: string; // PlayerProfile id
  name: string;
  shortName: string;
  number: number;
  position: Position;
  side: 'home' | 'away';
  slotIndex: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  kicking: boolean;
  kickCooldown: number;
  kickFlash: number; // 0..1 visual white ring pulse
  chargeTime: number; // seconds holding kick
  statSpeed: number; // derived from pace/rating
  statPower: number; // derived from shooting/rating
  statControl: number; // derived from passing/rating
  isBot: boolean;
  controllerId: string; // 'local1' | 'local2' | 'bot' | ws clientId
  ownerName?: string;
  touchCount: number;
  goals: number;
  assists: number;
  shots: number;
}

export interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  spinAngle: number;
  lastTouchSide: 'home' | 'away' | null;
  lastTouchId: string | null;
  prevTouchId: string | null;
  lastKickPower: number; // 0..1 for trail VFX
}

export type MatchPhase =
  | 'kickoff' // waiting for kickoff touch (center circle barrier active)
  | 'playing'
  | 'goal_celebration'
  | 'golden_goal'
  | 'paused'
  | 'fulltime';

export type GoalCelebrationType =
  | 'knee_slide'
  | 'siuuu'
  | 'corner_flag'
  | 'arms_wide'
  | 'spin_dance'
  | 'shush';

export interface SimEvent {
  type: 'kick' | 'post' | 'wall' | 'goal' | 'kickoff' | 'whistle_start' | 'whistle_end';
  side?: 'home' | 'away';
  power?: number;
  x?: number;
  y?: number;
  scorerId?: string;
  scorerName?: string;
  scorerShortName?: string;
  assistName?: string;
  ownGoal?: boolean;
}

export interface GoalRecord {
  minute: number;
  seconds: number;
  side: 'home' | 'away';
  scorerName: string;
  scorerShortName: string;
  assistName?: string;
  ownGoal: boolean;
}

export interface MatchStats {
  homePossessionTicks: number;
  awayPossessionTicks: number;
  homeShots: number;
  awayShots: number;
  homePasses: number;
  awayPasses: number;
  goals: GoalRecord[];
}

export interface SimulationState {
  stadiumId: StadiumId;
  homeTeamId: string;
  awayTeamId: string;
  homeKit: KitColors;
  awayKit: KitColors;
  homeScore: number;
  awayScore: number;
  clockSeconds: number;
  timeLimitSeconds: number;
  scoreLimit: number;
  extraTimeGoldenGoal: boolean;
  isGoldenGoal: boolean;
  phase: MatchPhase;
  phaseTimer: number;
  kickOffTeam: 'home' | 'away';
  lastGoalSide: 'home' | 'away' | null;
  lastGoalText: string;
  lastGoalSubtext: string;
  lastScorerId?: string | null;
  lastCelebration?: GoalCelebrationType | null;
  lastCelebrationLine?: string | null;
  lastCelebrationTarget?: { x: number; y: number } | null;
  celebrationElapsed?: number;
  ball: BallState;
  players: DiscPlayer[];
  stats: MatchStats;
  tickCount: number;
  events: SimEvent[];
}

export interface MatchResult {
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  stats: MatchStats;
  durationSeconds: number;
  endedByGoldenGoal: boolean;
  penaltyWinner?: 'home' | 'away';
}

/* ---------------- Career Mode Types ---------------- */

export type DivisionId =
  | 'premier_league'
  | 'la_liga'
  | 'bundesliga'
  | 'serie_a'
  | 'ligue_1'
  | 'liga_portugal'
  | 'eredivisie'
  | 'super_lig'
  | 'pro_league'
  | 'scottish_prem'
  | 'greek_super';

export type NewsCategory =
  | 'match'
  | 'transfer'
  | 'rumour'
  | 'injury'
  | 'academy'
  | 'retirement'
  | 'award'
  | 'cup'
  | 'league';

export interface NewsItem {
  id: string;
  day: number;
  seasonLabel: string;
  category: NewsCategory;
  headline: string;
  body: string;
  teamId?: string;
}

export interface AcademyPlayer extends PlayerProfile {
  potential: number;
  joinedSeason: string;
}

export interface CareerPlayer extends PlayerProfile {
  injuryWeeks?: number;
  injuryName?: string;
  potential?: number;
  retired?: boolean;
  growthDelta?: number;
}

export interface WorldClubState {
  teamId: string;
  division: DivisionId;
  budgetMillions: number;
  squad: CareerPlayer[];
  academy: AcademyPlayer[];
}

export interface TransferRecord {
  id: string;
  seasonLabel: string;
  playerName: string;
  position: Position;
  rating: number;
  fromTeamId: string;
  toTeamId: string;
  feeMillions: number;
  isUser?: boolean;
}

export interface BallonDorEntry {
  playerId: string;
  playerName: string;
  teamId: string;
  rating: number;
  goals: number;
  assists: number;
  trophies: string[];
  score: number;
  isUserPro?: boolean;
}

export interface BallonDorResult {
  seasonLabel: string;
  winner: BallonDorEntry;
  top5: BallonDorEntry[];
}

export interface CupMatch {
  id: string;
  round: number; // -1 = Group Stage, 0 = Play-In / R16, 1 = Quarter-Finals, 2 = Semi-Finals, 3 = Final
  slot: number;
  label: string;
  groupId?: string;
  matchday?: number;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore?: number;
  awayScore?: number;
  homePenScore?: number;
  awayPenScore?: number;
  winnerId?: string | null;
  played: boolean;
}

export interface CupGroup {
  id: string;
  name: string;
  teamIds: string[];
  standings: StandingRow[];
}

export interface CupTournament {
  id: string;
  type: 'champions_league' | 'world_cup';
  name: string;
  seasonLabel: string;
  teamIds: string[];
  stage?: 'groups' | 'knockout';
  groups?: CupGroup[];
  thirdPlaceRanking?: Array<{ teamId: string; groupId: string; row: StandingRow; qualified: boolean }>;
  matches: CupMatch[];
  completed: boolean;
  championTeamId?: string;
  runnerUpTeamId?: string;
  userTeamId?: string;
}

export interface TransferOffer {
  id: string;
  clubId: string;
  division: DivisionId;
  role: 'Prospect' | 'Rotation' | 'Key Player' | 'Star Player';
  feeMillions: number;
  reason: string;
  salaryK: number;
}

export interface DivisionState {
  id: DivisionId;
  name: string;
  fixtures: Fixture[];
  standings: StandingRow[];
}

export interface StandingRow {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface Fixture {
  id: string;
  matchday: number;
  homeTeamId: string;
  awayTeamId: string;
  played: boolean;
  homeScore?: number;
  awayScore?: number;
}

export interface PlayerSeasonStats {
  playerId: string;
  name: string;
  teamId: string;
  goals: number;
  assists: number;
  apps: number;
}

export interface SeasonSummary {
  seasonLabel: string;
  promotedToA: string[];
  relegatedToB: string[];
  promotedToB: string[];
  relegatedToC: string[];
  leagueChampions?: Record<string, string>;
  uclChampionId?: string;
  worldCupChampionId?: string;
  ballonDorWinner?: BallonDorEntry;
  retiredPlayers: Array<{ name: string; teamId: string; age: number }>;
  budgetEarned: number;
}

export interface CareerSave {
  id: string;
  leagueId: LeagueId;
  division: DivisionId;
  teamId: string;
  nationalTeamId?: string;
  managerName: string;
  seasonLabel: string;
  seasonNumber: number;
  worldDay: number;
  budgetMillions: number;
  currentMatchday: number;
  totalMatchdays: number;
  phase: 'season' | 'transfer_window';
  fixtures: Fixture[];
  standings: StandingRow[];
  divisions: Record<DivisionId, DivisionState>;
  worldClubs: Record<string, WorldClubState>;
  championsLeague: CupTournament | null;
  worldCup: CupTournament | null;
  lineupIds: string[]; // ordered starter IDs for matchday pitch (up to 4)
  customSquad: CareerPlayer[]; // synced mirror of worldClubs[teamId].squad
  playerStats: Record<string, PlayerSeasonStats>;
  transfers: TransferRecord[];
  news: NewsItem[];
  ballonDorHistory: BallonDorResult[];
  lastSeasonSummary?: SeasonSummary;
  completed: boolean;
  championTeamId?: string;
  trophies?: Array<{ name: string; season: string; teamId: string }>;
  formation?: '1-2-1' | '2-1-1' | '1-1-2' | '2-2';
  difficulty: BotDifficulty;
  matchMinutes: number;
  stadiumId: StadiumId;
  createdAt: number;
  updatedAt: number;
}

export interface PlayerCareerSave {
  id: string;
  playerName: string;
  nationality: string;
  nationalTeamId?: string;
  position: Position;
  clubId: string;
  leagueId: LeagueId;
  division: DivisionId;
  seasonLabel: string;
  seasonNumber: number;
  worldDay: number;
  age: number;
  rating: number;
  pace: number;
  shooting: number;
  passing: number;
  defending: number;
  skillPoints: number;
  appearances: number;
  goals: number;
  assists: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonApps: number;
  matchesWon: number;
  injuryWeeks: number;
  injuryName?: string;
  phase: 'season' | 'transfer_window';
  currentMatchday: number;
  totalMatchdays: number;
  fixtures: Fixture[];
  standings: StandingRow[];
  divisions: Record<DivisionId, DivisionState>;
  worldClubs: Record<string, WorldClubState>;
  championsLeague: CupTournament | null;
  worldCup: CupTournament | null;
  playerStats: Record<string, PlayerSeasonStats>;
  transferOffers: TransferOffer[];
  transfers: TransferRecord[];
  news: NewsItem[];
  ballonDorHistory: BallonDorResult[];
  lastSeasonSummary?: SeasonSummary;
  awards: string[];
  history: Array<{ season: string; clubId: string; division?: DivisionId; apps: number; goals: number; assists: number; rating: number; wonLeague: boolean }>;
  difficulty: BotDifficulty;
  matchMinutes: number;
  stadiumId: StadiumId;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

/* ---------------- Settings, i18n, Profile & Datapacks ---------------- */

export type LanguageCode = 'en' | 'fr' | 'es';
export type GraphicsQuality = 'high' | 'balanced' | 'performance';

export interface UserSettings {
  language: LanguageCode;
  masterVolume: number; // 0..100
  musicVolume: number; // 0..100
  sfxVolume: number; // 0..100
  muted: boolean;
  defaultMatchMinutes: number;
  sensitivity: number; // 0.8..1.2
  visualEffects: boolean;
  graphicsQuality: GraphicsQuality;
  reducedEffects: boolean;
  showMobileControls: 'auto' | 'always' | 'off';
  uiScale: number; // 0.9..1.1
  highContrastIndicators: boolean;
  colorFriendlyMarkers: boolean;
}

export interface LifetimeProfile {
  displayName: string;
  avatarColor: string;
  avatarEmoji: string;
  preferredTeamId: string;
  badge: 'starter' | 'striker' | 'playmaker' | 'champion' | 'founder';
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goals: number;
  assists: number;
  penaltiesWon: number;
  trophies: string[];
}

export interface TeamDataPack {
  id: string;
  name: string;
  version: string;
  leagues?: League[];
  teams: Team[];
}

export interface CustomTournamentDef {
  id: string;
  /** If set, overrides one of the 4 built-in tournament presets instead of adding a new card. */
  overridesType?: TournamentType;
  title: string;
  subtitle: string;
  seasonLabel: string;
  format: TournamentFormat;
  poolMode: 'custom' | 'clubs' | 'national' | 'all';
  teamIds: string[];
  defaultTeamId: string;
  defaultSize?: number; // undefined = use all teams in pool
  difficulty: BotDifficulty;
  stadiumId: StadiumId;
  timeLimitSeconds: number;
  scoreLimit: number;
  imageUrl?: string;
}

export interface DataPackRecord {
  id: string;
  name: string;
  author: string;
  version: string;
  description: string;
  enabled: boolean;
  leagues: League[]; // newly created or overridden leagues
  teams: Team[]; // newly created or full modified replacement of a base team (same id overrides)
  deletedTeamIds?: string[]; // optional hidden base team ids
  tournaments: CustomTournamentDef[]; // newly created or preset-overriding tournaments
  createdAt: number;
  updatedAt: number;
}

/* ---------------- Tournament Mode Types ---------------- */

export type TournamentType = 'champions_league' | 'world_cup' | 'league' | 'custom_cup' | 'super_cup';
export type TournamentFormat = 'bracket' | 'groups_knockout' | 'league_knockout' | 'league';

export interface BracketMatch {
  id: string;
  round: number; // -1 = group/league stage, 0+ = knockout rounds ascending to final
  slot: number;
  groupId?: string;
  matchday?: number;
  isGroupOrLeague?: boolean;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore?: number;
  awayScore?: number;
  homePenScore?: number;
  awayPenScore?: number;
  winnerId?: string | null;
  played: boolean;
  label?: string;
}

export interface TournamentSave {
  id: string;
  type: TournamentType;
  format?: TournamentFormat;
  stage?: 'groups' | 'league' | 'knockout';
  groups?: CupGroup[];
  leagueStandings?: StandingRow[];
  qualifiersCount?: number;
  doubleRoundRobin?: boolean;
  name: string;
  seasonLabel: string;
  userTeamId: string;
  teamIds: string[];
  matches: BracketMatch[];
  totalRounds: number;
  completed: boolean;
  championTeamId?: string;
  difficulty: BotDifficulty;
  stadiumId: StadiumId;
  timeLimitSeconds: number;
  scoreLimit: number;
  createdAt: number;
}

/* ---------------- Online Multiplayer Types ---------------- */

export type UserRole = 'player' | 'beta' | 'vip' | 'admin' | 'owner';

export interface PublicUserTags {
  ownerId: string;
  displayName: string;
  isOwner: boolean;
  isVip: boolean;
  isTester: boolean;
}

export interface RoomMember {
  id: string;
  uid?: string;
  name: string;
  side: TeamSide;
  ready: boolean;
  isHost: boolean;
  role?: UserRole;
  muted?: boolean;
  pingMs?: number;
}

export interface RoomSettings {
  stadiumId: StadiumId;
  themeId: PitchThemeId;
  teamSize: number;
  timeLimitSeconds: number;
  scoreLimit: number;
  homeTeamId: string;
  awayTeamId: string;
  fillBots: boolean;
  botDifficulty: BotDifficulty;
}

export interface RoomSummary {
  code: string;
  name: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  status: 'lobby' | 'playing';
  homeTeamId: string;
  awayTeamId: string;
  stadiumId: StadiumId;
  score: string;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  side: TeamSide | 'system';
  text: string;
  timestamp: number;
}

export interface RoomSnapshot {
  code: string;
  name: string;
  status: 'lobby' | 'playing';
  settings: RoomSettings;
  members: RoomMember[];
  chat: ChatMessage[];
  lastResult?: MatchResult;
}

export interface CompactSimSnapshot {
  stadiumId: StadiumId;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  clockSeconds: number;
  timeLimitSeconds: number;
  scoreLimit: number;
  isGoldenGoal: boolean;
  phase: MatchPhase;
  kickOffTeam: 'home' | 'away';
  lastGoalSide: 'home' | 'away' | null;
  lastGoalText: string;
  lastGoalSubtext: string;
  lastScorerId?: string | null;
  lastCelebration?: GoalCelebrationType | null;
  lastCelebrationLine?: string | null;
  celebrationElapsed?: number;
  ball: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    spinAngle: number;
    lastKickPower: number;
  };
  players: Array<{
    id: string;
    name: string;
    shortName: string;
    number: number;
    side: 'home' | 'away';
    x: number;
    y: number;
    vx: number;
    vy: number;
    kicking: boolean;
    kickFlash: number;
    chargeTime: number;
    isBot: boolean;
    controllerId: string;
    ownerName?: string;
  }>;
  events: SimEvent[];
}
