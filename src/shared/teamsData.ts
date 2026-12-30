import { CustomTournamentDef, DataPackRecord, League, PlayerProfile, Position, Team } from './types';
import { EXTRA_CLUBS, EXTRA_LEAGUES, EXTRA_NATIONS } from './extraTeamsData';

function p(
  id: string,
  name: string,
  shortName: string,
  number: number,
  position: Position,
  rating: number,
  pace: number,
  shooting: number,
  passing: number,
  defending: number,
  nationality: string,
  valueMillions: number,
  age: number
): PlayerProfile {
  return { id, name, shortName, number, position, rating, pace, shooting, passing, defending, nationality, valueMillions, age };
}

export const LEAGUES: League[] = [
  {
    id: 'premier_league',
    name: 'Premier League',
    shortName: 'ENG 1',
    country: 'England',
    season: '2026/27',
    accent: '#38BDF8',
    description: 'England’s top flight featuring the 2026/27 title contenders.',
  },
  {
    id: 'la_liga',
    name: 'La Liga EA Sports',
    shortName: 'ESP 1',
    country: 'Spain',
    season: '2026/27',
    accent: '#F59E0B',
    description: 'Spain’s flagship division led by Madrid, Barcelona, and Atlético.',
  },
  {
    id: 'bundesliga',
    name: 'Bundesliga',
    shortName: 'GER 1',
    country: 'Germany',
    season: '2026/27',
    accent: '#EF4444',
    description: 'High-tempo German football featuring Bayern, Dortmund, and Leverkusen.',
  },
  {
    id: 'serie_a',
    name: 'Serie A',
    shortName: 'ITA 1',
    country: 'Italy',
    season: '2026/27',
    accent: '#3B82F6',
    description: 'Italy’s tactical elite: Inter, AC Milan, Juventus, and Napoli.',
  },
  {
    id: 'ligue_1',
    name: 'Ligue 1 McDonald’s',
    shortName: 'FRA 1',
    country: 'France',
    season: '2026/27',
    accent: '#22C55E',
    description: 'French champions PSG, Olympique de Marseille, and AS Monaco.',
  },
  {
    id: 'eredivisie',
    name: 'Eredivisie',
    shortName: 'NED 1',
    country: 'Netherlands',
    season: '2026/27',
    accent: '#F97316',
    description: 'Dutch top flight featuring Ajax and attacking heritage.',
  },
  {
    id: 'liga_portugal',
    name: 'Liga Portugal',
    shortName: 'POR 1',
    country: 'Portugal',
    season: '2026/27',
    accent: '#E11D48',
    description: 'Portuguese elite led by SL Benfica.',
  },
  ...EXTRA_LEAGUES,
  {
    id: 'national',
    name: 'International Teams',
    shortName: 'FIFA',
    country: 'World',
    season: '2026/27',
    accent: '#EAB308',
    description: 'Top 20 FIFA-ranked national squads fresh from the 2026 World Cup cycle.',
  },
];

export const TEAMS: Team[] = [
  /* ===================== PREMIER LEAGUE ===================== */
  {
    id: 'man_city',
    name: 'Manchester City',
    shortName: 'Man City',
    code: 'MCI',
    leagueId: 'premier_league',
    country: 'England',
    stadium: 'Etihad Stadium',
    manager: 'Enzo Maresca',
    isNational: false,
    rating: 89,
    attack: 89,
    midfield: 86,
    defense: 86,
    budgetMillions: 180,
    homeKit: { primary: '#6CABDD', secondary: '#FFFFFF', text: '#0F172A', border: '#1C2C5B', pattern: 'solid' },
    awayKit: { primary: '#1E293B', secondary: '#6CABDD', text: '#F8FAFC', border: '#0F172A', pattern: 'sash' },
    crest: { shape: 'circle', primary: '#6CABDD', secondary: '#FFFFFF', accent: '#D4AF37', monogram: 'MC', pattern: 'band' },
    squad: [
      p('mci_donnarumma', 'Gianluigi Donnarumma', 'Donnarumma', 1, 'GK', 89, 54, 48, 72, 88, 'Italy', 55, 27),
      p('mci_dias', 'Rúben Dias', 'R. Dias', 3, 'DEF', 88, 67, 45, 76, 89, 'Portugal', 75, 29),
      p('mci_gvardiol', 'Joško Gvardiol', 'Gvardiol', 24, 'DEF', 86, 82, 66, 80, 86, 'Croatia', 80, 24),
      p('mci_anderson', 'Elliot Anderson', 'Anderson', 8, 'MID', 82, 79, 73, 83, 76, 'England', 52, 24),
      p('mci_foden', 'Phil Foden', 'Foden', 47, 'MID', 89, 86, 86, 88, 59, 'England', 130, 26),
      p('mci_doku', 'Jérémy Doku', 'Doku', 11, 'FWD', 84, 95, 75, 79, 44, 'Belgium', 70, 24),
      p('mci_savinho', 'Savinho', 'Savinho', 26, 'FWD', 84, 90, 77, 81, 46, 'Brazil', 68, 22),
      p('mci_haaland', 'Erling Haaland', 'Haaland', 9, 'FWD', 92, 89, 94, 70, 48, 'Norway', 180, 26),
    ],
  },
  {
    id: 'liverpool',
    name: 'Liverpool',
    shortName: 'Liverpool',
    code: 'LIV',
    leagueId: 'premier_league',
    country: 'England',
    stadium: 'Anfield',
    manager: 'Andoni Iraola',
    isNational: false,
    rating: 88,
    attack: 89,
    midfield: 86,
    defense: 86,
    budgetMillions: 150,
    homeKit: { primary: '#C8102E', secondary: '#FFFFFF', text: '#FFFFFF', border: '#6E0818', pattern: 'solid' },
    awayKit: { primary: '#F8FAFC', secondary: '#C8102E', text: '#0F172A', border: '#334155', pattern: 'stripes' },
    crest: { shape: 'shield', primary: '#C8102E', secondary: '#00B2A9', accent: '#F6EB61', monogram: 'LFC', pattern: 'solid' },
    squad: [
      p('liv_alisson', 'Alisson Becker', 'Alisson', 1, 'GK', 89, 58, 50, 82, 88, 'Brazil', 32, 34),
      p('liv_vandijk', 'Virgil van Dijk', 'Van Dijk', 4, 'DEF', 89, 75, 62, 74, 90, 'Netherlands', 35, 35),
      p('liv_jacquet', 'Jérémy Jacquet', 'Jacquet', 15, 'DEF', 81, 80, 48, 72, 82, 'France', 45, 21),
      p('liv_trent', 'Trent Alexander-Arnold', 'Alexander-Arnold', 66, 'DEF', 86, 78, 74, 91, 79, 'England', 75, 28),
      p('liv_macallister', 'Alexis Mac Allister', 'Mac Allister', 10, 'MID', 87, 74, 80, 88, 78, 'Argentina', 85, 28),
      p('liv_szoboszlai', 'Dominik Szoboszlai', 'Szoboszlai', 8, 'MID', 85, 83, 83, 84, 67, 'Hungary', 75, 26),
      p('liv_barcola', 'Bradley Barcola', 'Barcola', 29, 'FWD', 87, 94, 83, 82, 48, 'France', 120, 24),
      p('liv_gakpo', 'Cody Gakpo', 'Gakpo', 18, 'FWD', 85, 86, 83, 80, 52, 'Netherlands', 65, 27),
      p('liv_isak', 'Alexander Isak', 'Isak', 9, 'FWD', 89, 88, 89, 79, 44, 'Sweden', 125, 27),
    ],
  },
  {
    id: 'arsenal',
    name: 'Arsenal',
    shortName: 'Arsenal',
    code: 'ARS',
    leagueId: 'premier_league',
    country: 'England',
    stadium: 'Emirates Stadium',
    manager: 'Mikel Arteta',
    isNational: false,
    rating: 88,
    attack: 87,
    midfield: 89,
    defense: 89,
    budgetMillions: 155,
    homeKit: { primary: '#EF0107', secondary: '#FFFFFF', text: '#FFFFFF', border: '#063672', pattern: 'halves' },
    awayKit: { primary: '#0F172A', secondary: '#EF0107', text: '#FFFFFF', border: '#EF0107', pattern: 'solid' },
    crest: { shape: 'shield', primary: '#EF0107', secondary: '#063672', accent: '#9C824A', monogram: 'AFC', pattern: 'halves' },
    squad: [
      p('ars_raya', 'David Raya', 'Raya', 22, 'GK', 86, 56, 48, 82, 85, 'Spain', 42, 31),
      p('ars_saliba', 'William Saliba', 'Saliba', 2, 'DEF', 89, 83, 45, 76, 90, 'France', 100, 25),
      p('ars_gabriel', 'Gabriel Magalhães', 'Gabriel', 6, 'DEF', 88, 76, 62, 71, 89, 'Brazil', 80, 29),
      p('ars_konsa', 'Ezri Konsa', 'Konsa', 15, 'DEF', 83, 81, 45, 74, 84, 'England', 48, 29),
      p('ars_hincapie', 'Piero Hincapié', 'Hincapié', 3, 'DEF', 84, 84, 52, 77, 84, 'Ecuador', 58, 24),
      p('ars_rice', 'Declan Rice', 'Rice', 41, 'MID', 89, 77, 74, 85, 88, 'England', 120, 27),
      p('ars_bruno', 'Bruno Guimarães', 'Bruno G.', 39, 'MID', 88, 75, 79, 89, 83, 'Brazil', 95, 29),
      p('ars_odegaard', 'Martin Ødegaard', 'Ødegaard', 8, 'MID', 89, 79, 81, 91, 66, 'Norway', 110, 28),
      p('ars_saka', 'Bukayo Saka', 'Saka', 7, 'FWD', 89, 88, 86, 87, 65, 'England', 145, 25),
      p('ars_havertz', 'Kai Havertz', 'Havertz', 29, 'FWD', 84, 79, 82, 80, 62, 'Germany', 68, 27),
    ],
  },
  {
    id: 'chelsea',
    name: 'Chelsea',
    shortName: 'Chelsea',
    code: 'CHE',
    leagueId: 'premier_league',
    country: 'England',
    stadium: 'Stamford Bridge',
    manager: 'Xabi Alonso',
    isNational: false,
    rating: 86,
    attack: 84,
    midfield: 86,
    defense: 84,
    budgetMillions: 160,
    homeKit: { primary: '#034694', secondary: '#FFFFFF', text: '#FFFFFF', border: '#01244E', pattern: 'solid' },
    awayKit: { primary: '#F8FAFC', secondary: '#034694', text: '#034694', border: '#034694', pattern: 'sash' },
    crest: { shape: 'circle', primary: '#034694', secondary: '#FFFFFF', accent: '#DBA111', monogram: 'CFC', pattern: 'solid' },
    squad: [
      p('che_emimartinez', 'Emiliano Martínez', 'E. Martínez', 1, 'GK', 87, 52, 46, 75, 86, 'Argentina', 32, 34),
      p('che_james', 'Reece James', 'R. James', 24, 'DEF', 84, 83, 72, 84, 83, 'England', 48, 27),
      p('che_colwill', 'Levi Colwill', 'Colwill', 6, 'DEF', 83, 78, 48, 79, 84, 'England', 58, 23),
      p('che_lacroix', 'Maxence Lacroix', 'Lacroix', 4, 'DEF', 83, 86, 46, 72, 83, 'France', 45, 26),
      p('che_barco', 'Valentín Barco', 'Barco', 19, 'DEF', 80, 84, 65, 82, 74, 'Argentina', 34, 22),
      p('che_enzo', 'Enzo Fernández', 'Enzo', 8, 'MID', 86, 72, 78, 88, 79, 'Argentina', 82, 25),
      p('che_santos', 'Andrey Santos', 'Andrey S.', 17, 'MID', 82, 76, 73, 82, 79, 'Brazil', 42, 22),
      p('che_rogers', 'Morgan Rogers', 'M. Rogers', 27, 'MID', 84, 85, 81, 82, 62, 'England', 65, 24),
      p('che_neto', 'Pedro Neto', 'P. Neto', 7, 'FWD', 84, 93, 78, 81, 48, 'Portugal', 62, 26),
      p('che_joaopedro', 'João Pedro', 'João Pedro', 9, 'FWD', 84, 84, 83, 78, 52, 'Brazil', 64, 25),
    ],
  },
  {
    id: 'man_utd',
    name: 'Manchester United',
    shortName: 'Man Utd',
    code: 'MUN',
    leagueId: 'premier_league',
    country: 'England',
    stadium: 'Old Trafford',
    manager: 'Mauricio Pochettino',
    isNational: false,
    rating: 85,
    attack: 84,
    midfield: 85,
    defense: 83,
    budgetMillions: 95,
    homeKit: { primary: '#DA291C', secondary: '#FFFFFF', text: '#FFFFFF', border: '#7A1109', pattern: 'solid' },
    awayKit: { primary: '#1E293B', secondary: '#DA291C', text: '#FFFFFF', border: '#FBE122', pattern: 'stripes' },
    crest: { shape: 'shield', primary: '#DA291C', secondary: '#FBE122', accent: '#111827', monogram: 'MU', pattern: 'band' },
    squad: [
      p('mun_lammens', 'Senne Lammens', 'Lammens', 1, 'GK', 81, 52, 42, 70, 81, 'Belgium', 26, 24),
      p('mun_deligt', 'Matthijs de Ligt', 'De Ligt', 4, 'DEF', 84, 72, 58, 72, 85, 'Netherlands', 52, 27),
      p('mun_martinez', 'Lisandro Martínez', 'L. Martínez', 6, 'DEF', 84, 75, 55, 81, 86, 'Argentina', 50, 28),
      p('mun_yoro', 'Leny Yoro', 'Yoro', 15, 'DEF', 82, 82, 45, 74, 83, 'France', 65, 21),
      p('mun_dorgu', 'Patrick Dorgu', 'Dorgu', 13, 'DEF', 80, 88, 66, 75, 77, 'Denmark', 38, 22),
      p('mun_bruno', 'Bruno Fernandes', 'B. Fernandes', 8, 'MID', 88, 76, 86, 90, 69, 'Portugal', 65, 32),
      p('mun_mainoo', 'Kobbie Mainoo', 'Mainoo', 37, 'MID', 83, 77, 72, 84, 78, 'England', 65, 21),
      p('mun_baleba', 'Carlos Baleba', 'Baleba', 20, 'MID', 83, 83, 70, 79, 82, 'Cameroon', 60, 22),
      p('mun_amad', 'Amad Diallo', 'Amad', 16, 'FWD', 83, 87, 79, 82, 54, 'Ivory Coast', 55, 24),
      p('mun_cunha', 'Matheus Cunha', 'Cunha', 10, 'FWD', 85, 85, 84, 81, 56, 'Brazil', 70, 27),
      p('mun_rashford', 'Marcus Rashford', 'Rashford', 9, 'FWD', 83, 89, 82, 76, 46, 'England', 52, 29),
    ],
  },
  {
    id: 'tottenham',
    name: 'Tottenham Hotspur',
    shortName: 'Spurs',
    code: 'TOT',
    leagueId: 'premier_league',
    country: 'England',
    stadium: 'Tottenham Hotspur Stadium',
    manager: 'Roberto De Zerbi',
    isNational: false,
    rating: 84,
    attack: 86,
    midfield: 85,
    defense: 83,
    budgetMillions: 82,
    homeKit: { primary: '#F8FAFC', secondary: '#132257', text: '#132257', border: '#132257', pattern: 'solid' },
    awayKit: { primary: '#132257', secondary: '#F8FAFC', text: '#FFFFFF', border: '#38BDF8', pattern: 'sash' },
    crest: { shape: 'shield', primary: '#F8FAFC', secondary: '#132257', accent: '#64748B', monogram: 'TH', pattern: 'solid' },
    squad: [
      p('tot_kinsky', 'Antonín Kinský', 'Kinský', 31, 'GK', 81, 54, 44, 76, 80, 'Czechia', 24, 23),
      p('tot_vdv', 'Micky van de Ven', 'Van de Ven', 37, 'DEF', 85, 92, 50, 74, 85, 'Netherlands', 65, 25),
      p('tot_porro', 'Pedro Porro', 'P. Porro', 23, 'DEF', 84, 85, 76, 85, 79, 'Spain', 50, 27),
      p('tot_udogie', 'Destiny Udogie', 'Udogie', 13, 'DEF', 83, 88, 65, 78, 80, 'Italy', 48, 24),
      p('tot_tonali', 'Sandro Tonali', 'Tonali', 8, 'MID', 85, 79, 76, 84, 83, 'Italy', 68, 26),
      p('tot_simons', 'Xavi Simons', 'Xavi Simons', 7, 'MID', 86, 88, 82, 86, 56, 'Netherlands', 88, 23),
      p('tot_maddison', 'James Maddison', 'Maddison', 10, 'MID', 84, 75, 81, 87, 56, 'England', 48, 30),
      p('tot_kudus', 'Mohammed Kudus', 'Kudus', 20, 'MID', 85, 88, 82, 81, 63, 'Ghana', 68, 26),
      p('tot_marmoush', 'Omar Marmoush', 'Marmoush', 9, 'FWD', 86, 90, 86, 80, 48, 'Egypt', 78, 27),
      p('tot_solanke', 'Dominic Solanke', 'Solanke', 19, 'FWD', 83, 80, 83, 74, 48, 'England', 46, 29),
    ],
  },

  /* ===================== LA LIGA ===================== */
  {
    id: 'real_madrid',
    name: 'Real Madrid',
    shortName: 'Real Madrid',
    code: 'RMA',
    leagueId: 'la_liga',
    country: 'Spain',
    stadium: 'Santiago Bernabéu',
    manager: 'José Mourinho',
    isNational: false,
    rating: 90,
    attack: 93,
    midfield: 89,
    defense: 87,
    budgetMillions: 195,
    homeKit: { primary: '#FFFFFF', secondary: '#FEBE10', text: '#0F172A', border: '#94A3B8', pattern: 'solid' },
    awayKit: { primary: '#1E293B', secondary: '#FEBE10', text: '#FFFFFF', border: '#FEBE10', pattern: 'sash' },
    crest: { shape: 'circle', primary: '#FFFFFF', secondary: '#00529F', accent: '#FEBE10', monogram: 'RM', pattern: 'sash' },
    squad: [
      p('rma_courtois', 'Thibaut Courtois', 'Courtois', 1, 'GK', 90, 50, 42, 74, 90, 'Belgium', 30, 34),
      p('rma_militao', 'Éder Militão', 'Militão', 3, 'DEF', 86, 84, 52, 72, 87, 'Brazil', 68, 28),
      p('rma_rudiger', 'Antonio Rüdiger', 'Rüdiger', 22, 'DEF', 86, 80, 55, 70, 88, 'Germany', 28, 33),
      p('rma_valverde', 'Federico Valverde', 'Valverde', 8, 'MID', 89, 88, 84, 86, 82, 'Uruguay', 130, 28),
      p('rma_tchouameni', 'Aurélien Tchouaméni', 'Tchouaméni', 14, 'MID', 86, 75, 72, 81, 86, 'France', 90, 26),
      p('rma_camavinga', 'Eduardo Camavinga', 'Camavinga', 6, 'MID', 85, 83, 70, 83, 81, 'France', 85, 24),
      p('rma_bellingham', 'Jude Bellingham', 'Bellingham', 5, 'MID', 91, 83, 88, 86, 80, 'England', 180, 23),
      p('rma_guler', 'Arda Güler', 'Arda Güler', 15, 'MID', 83, 80, 81, 86, 52, 'Turkey', 60, 21),
      p('rma_vinicius', 'Vinícius Júnior', 'Vinícius Jr', 7, 'FWD', 91, 95, 86, 84, 42, 'Brazil', 185, 26),
      p('rma_mbappe', 'Kylian Mbappé', 'Mbappé', 9, 'FWD', 93, 97, 92, 82, 38, 'France', 195, 28),
      p('rma_rodrygo', 'Rodrygo', 'Rodrygo', 11, 'FWD', 86, 89, 84, 81, 46, 'Brazil', 95, 25),
    ],
  },
  {
    id: 'barcelona',
    name: 'FC Barcelona',
    shortName: 'Barcelona',
    code: 'FCB',
    leagueId: 'la_liga',
    country: 'Spain',
    stadium: 'Spotify Camp Nou',
    manager: 'Hansi Flick',
    isNational: false,
    rating: 89,
    attack: 90,
    midfield: 91,
    defense: 85,
    budgetMillions: 115,
    homeKit: { primary: '#A50044', secondary: '#004D98', text: '#FFFFFF', border: '#EDBB00', pattern: 'stripes' },
    awayKit: { primary: '#1E293B', secondary: '#EDBB00', text: '#EDBB00', border: '#A50044', pattern: 'solid' },
    crest: { shape: 'shield', primary: '#004D98', secondary: '#A50044', accent: '#EDBB00', monogram: 'FCB', pattern: 'quarters' },
    squad: [
      p('bar_cubarsi', 'Pau Cubarsí', 'Cubarsí', 2, 'DEF', 84, 78, 44, 84, 85, 'Spain', 80, 19),
      p('bar_rodri', 'Rodri', 'Rodri', 16, 'MID', 91, 68, 80, 91, 89, 'Spain', 120, 30),
      p('bar_pedri', 'Pedri', 'Pedri', 8, 'MID', 89, 80, 76, 91, 74, 'Spain', 125, 24),
      p('bar_gavi', 'Gavi', 'Gavi', 6, 'MID', 85, 80, 71, 84, 77, 'Spain', 85, 22),
      p('bar_dejong', 'Frenkie de Jong', 'De Jong', 21, 'MID', 87, 81, 72, 88, 78, 'Netherlands', 72, 29),
      p('bar_olmo', 'Dani Olmo', 'Dani Olmo', 20, 'MID', 86, 80, 82, 86, 56, 'Spain', 75, 28),
      p('bar_yamal', 'Lamine Yamal', 'Lamine Yamal', 19, 'FWD', 90, 92, 85, 88, 44, 'Spain', 190, 19),
      p('bar_raphinha', 'Raphinha', 'Raphinha', 11, 'FWD', 88, 91, 86, 85, 58, 'Brazil', 95, 30),
      p('bar_gordon', 'Anthony Gordon', 'Gordon', 10, 'FWD', 84, 92, 80, 79, 54, 'England', 68, 25),
      p('bar_adeyemi', 'Karim Adeyemi', 'Adeyemi', 27, 'FWD', 83, 96, 80, 75, 44, 'Germany', 55, 24),
      p('bar_jesus', 'Gabriel Jesus', 'G. Jesus', 9, 'FWD', 84, 83, 82, 79, 52, 'Brazil', 48, 29),
    ],
  },
  {
    id: 'atletico',
    name: 'Atlético Madrid',
    shortName: 'Atlético',
    code: 'ATM',
    leagueId: 'la_liga',
    country: 'Spain',
    stadium: 'Riyadh Air Metropolitano',
    manager: 'Diego Simeone',
    isNational: false,
    rating: 87,
    attack: 87,
    midfield: 84,
    defense: 85,
    budgetMillions: 78,
    homeKit: { primary: '#CB3524', secondary: '#FFFFFF', text: '#0F172A', border: '#272E61', pattern: 'stripes' },
    awayKit: { primary: '#272E61', secondary: '#CB3524', text: '#FFFFFF', border: '#FFFFFF', pattern: 'sash' },
    crest: { shape: 'shield', primary: '#CB3524', secondary: '#FFFFFF', accent: '#272E61', monogram: 'ATM', pattern: 'stripes' },
    squad: [
      p('atm_oblak', 'Jan Oblak', 'Oblak', 13, 'GK', 88, 48, 40, 68, 88, 'Slovenia', 28, 33),
      p('atm_romero', 'Cristian Romero', 'C. Romero', 4, 'DEF', 86, 79, 52, 72, 87, 'Argentina', 62, 28),
      p('atm_grimaldo', 'Alejandro Grimaldo', 'Grimaldo', 3, 'DEF', 86, 85, 78, 88, 79, 'Spain', 50, 31),
      p('atm_hjulmand', 'Morten Hjulmand', 'Hjulmand', 5, 'MID', 83, 73, 70, 82, 83, 'Denmark', 48, 27),
      p('atm_barrios', 'Pablo Barrios', 'Barrios', 8, 'MID', 83, 79, 73, 84, 78, 'Spain', 55, 23),
      p('atm_baena', 'Álex Baena', 'Baena', 16, 'MID', 84, 79, 80, 86, 61, 'Spain', 58, 25),
      p('atm_lookman', 'Ademola Lookman', 'Lookman', 11, 'FWD', 85, 89, 85, 80, 46, 'Nigeria', 65, 29),
      p('atm_alvarez', 'Julián Álvarez', 'J. Álvarez', 19, 'FWD', 88, 86, 88, 83, 59, 'Argentina', 105, 26),
      p('atm_david', 'Jonathan David', 'J. David', 9, 'FWD', 84, 83, 85, 76, 46, 'Canada', 58, 26),
    ],
  },

  /* ===================== BUNDESLIGA ===================== */
  {
    id: 'bayern',
    name: 'Bayern Munich',
    shortName: 'Bayern',
    code: 'BAY',
    leagueId: 'bundesliga',
    country: 'Germany',
    stadium: 'Allianz Arena',
    manager: 'Vincent Kompany',
    isNational: false,
    rating: 89,
    attack: 90,
    midfield: 87,
    defense: 86,
    budgetMillions: 145,
    homeKit: { primary: '#DC052D', secondary: '#FFFFFF', text: '#FFFFFF', border: '#0066B2', pattern: 'solid' },
    awayKit: { primary: '#1E293B', secondary: '#DC052D', text: '#FFFFFF', border: '#64748B', pattern: 'hoops' },
    crest: { shape: 'circle', primary: '#DC052D', secondary: '#0066B2', accent: '#FFFFFF', monogram: 'FCB', pattern: 'halves' },
    squad: [
      p('bay_neuer', 'Manuel Neuer', 'Neuer', 1, 'GK', 85, 52, 48, 82, 84, 'Germany', 8, 40),
      p('bay_tah', 'Jonathan Tah', 'Tah', 4, 'DEF', 86, 77, 50, 74, 87, 'Germany', 40, 30),
      p('bay_upamecano', 'Dayot Upamecano', 'Upamecano', 2, 'DEF', 85, 84, 48, 75, 86, 'France', 58, 28),
      p('bay_kimmich', 'Joshua Kimmich', 'Kimmich', 6, 'MID', 88, 74, 76, 90, 84, 'Germany', 55, 31),
      p('bay_pavlovic', 'Aleksandar Pavlović', 'Pavlović', 45, 'MID', 83, 74, 70, 84, 80, 'Germany', 58, 22),
      p('bay_saibari', 'Ismael Saibari', 'Saibari', 24, 'MID', 82, 81, 78, 81, 68, 'Morocco', 42, 25),
      p('bay_musiala', 'Jamal Musiala', 'Musiala', 42, 'MID', 90, 87, 85, 87, 62, 'Germany', 150, 23),
      p('bay_olise', 'Michael Olise', 'Olise', 17, 'FWD', 87, 86, 84, 87, 52, 'France', 98, 25),
      p('bay_kane', 'Harry Kane', 'Kane', 9, 'FWD', 91, 72, 94, 86, 52, 'England', 85, 33),
    ],
  },
  {
    id: 'dortmund',
    name: 'Borussia Dortmund',
    shortName: 'Dortmund',
    code: 'BVB',
    leagueId: 'bundesliga',
    country: 'Germany',
    stadium: 'Signal Iduna Park',
    manager: 'Niko Kovač',
    isNational: false,
    rating: 85,
    attack: 84,
    midfield: 83,
    defense: 83,
    budgetMillions: 68,
    homeKit: { primary: '#FDE100', secondary: '#111827', text: '#0F172A', border: '#111827', pattern: 'solid' },
    awayKit: { primary: '#111827', secondary: '#FDE100', text: '#FDE100', border: '#FDE100', pattern: 'stripes' },
    crest: { shape: 'circle', primary: '#FDE100', secondary: '#111827', accent: '#111827', monogram: 'BVB', pattern: 'solid' },
    squad: [
      p('bvb_kobel', 'Gregor Kobel', 'Kobel', 1, 'GK', 87, 54, 42, 72, 87, 'Switzerland', 48, 29),
      p('bvb_schlotterbeck', 'Nico Schlotterbeck', 'Schlotterbeck', 4, 'DEF', 85, 79, 55, 80, 86, 'Germany', 54, 27),
      p('bvb_anton', 'Waldemar Anton', 'Anton', 3, 'DEF', 82, 75, 48, 74, 83, 'Germany', 28, 30),
      p('bvb_ryerson', 'Julian Ryerson', 'Ryerson', 26, 'DEF', 82, 82, 62, 75, 81, 'Norway', 26, 29),
      p('bvb_jobe', 'Jobe Bellingham', 'J. Bellingham', 7, 'MID', 81, 78, 76, 80, 74, 'England', 46, 21),
      p('bvb_nmecha', 'Felix Nmecha', 'Nmecha', 8, 'MID', 83, 79, 77, 81, 76, 'Germany', 42, 26),
      p('bvb_nwaneri', 'Ethan Nwaneri', 'Nwaneri', 22, 'MID', 82, 83, 79, 82, 50, 'England', 65, 19),
      p('bvb_sancho', 'Jadon Sancho', 'Sancho', 10, 'FWD', 83, 84, 77, 83, 42, 'England', 40, 26),
      p('bvb_guirassy', 'Serhou Guirassy', 'Guirassy', 9, 'FWD', 86, 80, 88, 75, 46, 'Guinea', 52, 30),
    ],
  },
  {
    id: 'leverkusen',
    name: 'Bayer Leverkusen',
    shortName: 'Leverkusen',
    code: 'B04',
    leagueId: 'bundesliga',
    country: 'Germany',
    stadium: 'BayArena',
    manager: 'Carles Martínez Novell',
    isNational: false,
    rating: 85,
    attack: 83,
    midfield: 83,
    defense: 82,
    budgetMillions: 60,
    homeKit: { primary: '#E32221', secondary: '#111827', text: '#FFFFFF', border: '#111827', pattern: 'sash' },
    awayKit: { primary: '#F8FAFC', secondary: '#E32221', text: '#111827', border: '#E32221', pattern: 'solid' },
    crest: { shape: 'hexagon', primary: '#E32221', secondary: '#111827', accent: '#F59E0B', monogram: 'B04', pattern: 'band' },
    squad: [
      p('b04_flekken', 'Mark Flekken', 'Flekken', 1, 'GK', 81, 50, 40, 74, 81, 'Netherlands', 18, 33),
      p('b04_tapsoba', 'Edmond Tapsoba', 'Tapsoba', 12, 'DEF', 84, 81, 48, 79, 85, 'Burkina Faso', 48, 27),
      p('b04_quansah', 'Jarell Quansah', 'Quansah', 4, 'DEF', 82, 81, 45, 76, 83, 'England', 42, 23),
      p('b04_gutierrez', 'Miguel Gutiérrez', 'M. Gutiérrez', 3, 'DEF', 82, 83, 66, 82, 77, 'Spain', 35, 25),
      p('b04_aleix', 'Aleix García', 'Aleix García', 24, 'MID', 83, 70, 75, 87, 74, 'Spain', 32, 29),
      p('b04_tillman', 'Malik Tillman', 'Tillman', 10, 'MID', 82, 80, 78, 81, 62, 'USA', 38, 24),
      p('b04_diaby', 'Moussa Diaby', 'Diaby', 19, 'FWD', 84, 94, 80, 81, 46, 'France', 52, 27),
      p('b04_schick', 'Patrik Schick', 'Schick', 14, 'FWD', 84, 78, 86, 74, 42, 'Czechia', 36, 30),
    ],
  },

  /* ===================== SERIE A ===================== */
  {
    id: 'inter',
    name: 'Inter Milan',
    shortName: 'Inter',
    code: 'INT',
    leagueId: 'serie_a',
    country: 'Italy',
    stadium: 'San Siro',
    manager: 'Cristian Chivu',
    isNational: false,
    rating: 87,
    attack: 87,
    midfield: 87,
    defense: 87,
    budgetMillions: 82,
    homeKit: { primary: '#010E80', secondary: '#0F172A', text: '#FFFFFF', border: '#D4AF37', pattern: 'stripes' },
    awayKit: { primary: '#F8FAFC', secondary: '#010E80', text: '#010E80', border: '#010E80', pattern: 'cross' },
    crest: { shape: 'circle', primary: '#010E80', secondary: '#0F172A', accent: '#D4AF37', monogram: 'IM', pattern: 'band' },
    squad: [
      p('int_provedel', 'Ivan Provedel', 'Provedel', 1, 'GK', 83, 52, 42, 74, 83, 'Italy', 18, 32),
      p('int_bastoni', 'Alessandro Bastoni', 'Bastoni', 95, 'DEF', 88, 79, 52, 85, 88, 'Italy', 80, 27),
      p('int_stones', 'John Stones', 'Stones', 5, 'DEF', 85, 73, 56, 83, 86, 'England', 34, 32),
      p('int_dimarco', 'Federico Dimarco', 'Dimarco', 32, 'DEF', 86, 83, 79, 88, 79, 'Italy', 60, 29),
      p('int_barella', 'Nicolò Barella', 'Barella', 23, 'MID', 88, 84, 79, 87, 82, 'Italy', 85, 29),
      p('int_calhanoglu', 'Hakan Çalhanoğlu', 'Çalhanoğlu', 20, 'MID', 86, 72, 82, 89, 77, 'Turkey', 38, 32),
      p('int_jones', 'Curtis Jones', 'C. Jones', 17, 'MID', 83, 79, 76, 84, 74, 'England', 48, 25),
      p('int_thuram', 'Marcus Thuram', 'Thuram', 9, 'FWD', 86, 89, 84, 79, 48, 'France', 78, 29),
      p('int_lautaro', 'Lautaro Martínez', 'Lautaro', 10, 'FWD', 89, 84, 90, 79, 54, 'Argentina', 105, 29),
    ],
  },
  {
    id: 'ac_milan',
    name: 'AC Milan',
    shortName: 'AC Milan',
    code: 'MIL',
    leagueId: 'serie_a',
    country: 'Italy',
    stadium: 'San Siro',
    manager: 'Rúben Amorim',
    isNational: false,
    rating: 86,
    attack: 86,
    midfield: 84,
    defense: 84,
    budgetMillions: 74,
    homeKit: { primary: '#FB090B', secondary: '#111827', text: '#FFFFFF', border: '#111827', pattern: 'stripes' },
    awayKit: { primary: '#FFFFFF', secondary: '#FB090B', text: '#111827', border: '#FB090B', pattern: 'solid' },
    crest: { shape: 'shield', primary: '#FB090B', secondary: '#111827', accent: '#FFFFFF', monogram: 'ACM', pattern: 'stripes' },
    squad: [
      p('mil_maignan', 'Mike Maignan', 'Maignan', 16, 'GK', 88, 56, 46, 82, 88, 'France', 45, 31),
      p('mil_tomori', 'Fikayo Tomori', 'Tomori', 23, 'DEF', 83, 85, 42, 70, 84, 'England', 38, 29),
      p('mil_pavlovic', 'Strahinja Pavlović', 'Pavlović', 31, 'DEF', 82, 77, 48, 70, 83, 'Serbia', 34, 25),
      p('mil_modric', 'Luka Modrić', 'Modrić', 14, 'MID', 85, 66, 76, 92, 72, 'Croatia', 8, 41),
      p('mil_rabiot', 'Adrien Rabiot', 'Rabiot', 25, 'MID', 83, 75, 76, 81, 80, 'France', 28, 31),
      p('mil_pulisic', 'Christian Pulisic', 'Pulisic', 11, 'FWD', 86, 88, 83, 83, 50, 'USA', 62, 28),
      p('mil_leao', 'Rafael Leão', 'Rafael Leão', 10, 'FWD', 87, 94, 83, 80, 42, 'Portugal', 88, 27),
      p('mil_ramos', 'Gonçalo Ramos', 'G. Ramos', 9, 'FWD', 84, 80, 85, 74, 48, 'Portugal', 56, 25),
    ],
  },
  {
    id: 'juventus',
    name: 'Juventus',
    shortName: 'Juventus',
    code: 'JUV',
    leagueId: 'serie_a',
    country: 'Italy',
    stadium: 'Allianz Stadium',
    manager: 'Luciano Spalletti',
    isNational: false,
    rating: 85,
    attack: 84,
    midfield: 83,
    defense: 84,
    budgetMillions: 72,
    homeKit: { primary: '#FFFFFF', secondary: '#111827', text: '#FFFFFF', border: '#D4AF37', pattern: 'stripes' },
    awayKit: { primary: '#1E293B', secondary: '#FACC15', text: '#FACC15', border: '#FACC15', pattern: 'solid' },
    crest: { shape: 'shield', primary: '#111827', secondary: '#FFFFFF', accent: '#D4AF37', monogram: 'JJ', pattern: 'halves' },
    squad: [
      p('juv_grabara', 'Kamil Grabara', 'Grabara', 1, 'GK', 81, 52, 42, 70, 81, 'Poland', 24, 27),
      p('juv_kalulu', 'Pierre Kalulu', 'Kalulu', 15, 'DEF', 83, 83, 45, 74, 84, 'France', 38, 26),
      p('juv_lucumi', 'Jhon Lucumí', 'Lucumí', 26, 'DEF', 82, 79, 44, 72, 83, 'Colombia', 30, 28),
      p('juv_locatelli', 'Manuel Locatelli', 'Locatelli', 5, 'MID', 83, 71, 74, 84, 81, 'Italy', 34, 28),
      p('juv_yildiz', 'Kenan Yıldız', 'Kenan Yıldız', 10, 'FWD', 85, 87, 83, 82, 48, 'Turkey', 78, 21),
      p('juv_woltemade', 'Nick Woltemade', 'Woltemade', 19, 'FWD', 82, 76, 83, 78, 45, 'Germany', 48, 24),
      p('juv_kolomuani', 'Randal Kolo Muani', 'Kolo Muani', 9, 'FWD', 84, 90, 83, 76, 46, 'France', 55, 28),
    ],
  },
  {
    id: 'napoli',
    name: 'SSC Napoli',
    shortName: 'Napoli',
    code: 'NAP',
    leagueId: 'serie_a',
    country: 'Italy',
    stadium: 'Stadio Diego Armando Maradona',
    manager: 'Massimiliano Allegri',
    isNational: false,
    rating: 85,
    attack: 84,
    midfield: 87,
    defense: 84,
    budgetMillions: 66,
    homeKit: { primary: '#12A0D7', secondary: '#FFFFFF', text: '#FFFFFF', border: '#003C82', pattern: 'solid' },
    awayKit: { primary: '#0F172A', secondary: '#12A0D7', text: '#FFFFFF', border: '#12A0D7', pattern: 'solid' },
    crest: { shape: 'circle', primary: '#12A0D7', secondary: '#003C82', accent: '#FFFFFF', monogram: 'N', pattern: 'solid' },
    squad: [
      p('nap_meret', 'Alex Meret', 'Meret', 1, 'GK', 83, 50, 42, 70, 83, 'Italy', 24, 29),
      p('nap_buongiorno', 'Alessandro Buongiorno', 'Buongiorno', 4, 'DEF', 85, 76, 46, 72, 86, 'Italy', 52, 27),
      p('nap_dilorenzo', 'Giovanni Di Lorenzo', 'Di Lorenzo', 22, 'DEF', 83, 79, 64, 78, 82, 'Italy', 22, 33),
      p('nap_debruyne', 'Kevin De Bruyne', 'De Bruyne', 17, 'MID', 88, 70, 85, 94, 65, 'Belgium', 25, 35),
      p('nap_mctominay', 'Scott McTominay', 'McTominay', 8, 'MID', 85, 79, 82, 79, 80, 'Scotland', 55, 30),
      p('nap_lobotka', 'Stanislav Lobotka', 'Lobotka', 68, 'MID', 84, 77, 66, 86, 80, 'Slovakia', 34, 32),
      p('nap_neres', 'David Neres', 'David Neres', 7, 'FWD', 83, 88, 79, 82, 44, 'Brazil', 38, 29),
      p('nap_hojlund', 'Rasmus Højlund', 'Højlund', 9, 'FWD', 83, 88, 83, 70, 42, 'Denmark', 52, 23),
    ],
  },

  /* ===================== LIGUE 1 ===================== */
  {
    id: 'psg',
    name: 'Paris Saint-Germain',
    shortName: 'PSG',
    code: 'PSG',
    leagueId: 'ligue_1',
    country: 'France',
    stadium: 'Parc des Princes',
    manager: 'Luis Enrique',
    isNational: false,
    rating: 88,
    attack: 89,
    midfield: 88,
    defense: 86,
    budgetMillions: 175,
    homeKit: { primary: '#004170', secondary: '#DA291C', text: '#FFFFFF', border: '#FFFFFF', pattern: 'stripes' },
    awayKit: { primary: '#FFFFFF', secondary: '#004170', text: '#004170', border: '#DA291C', pattern: 'sash' },
    crest: { shape: 'circle', primary: '#004170', secondary: '#DA291C', accent: '#FFFFFF', monogram: 'PSG', pattern: 'band' },
    squad: [
      p('psg_chevalier', 'Lucas Chevalier', 'Chevalier', 1, 'GK', 85, 56, 44, 76, 84, 'France', 48, 25),
      p('psg_hakimi', 'Achraf Hakimi', 'Hakimi', 2, 'DEF', 88, 95, 76, 83, 81, 'Morocco', 85, 28),
      p('psg_marquinhos', 'Marquinhos', 'Marquinhos', 5, 'DEF', 87, 79, 54, 78, 88, 'Brazil', 48, 32),
      p('psg_pacho', 'Willian Pacho', 'Pacho', 51, 'DEF', 85, 83, 45, 75, 86, 'Ecuador', 65, 25),
      p('psg_mendes', 'Nuno Mendes', 'Nuno Mendes', 25, 'DEF', 87, 94, 68, 81, 82, 'Portugal', 75, 24),
      p('psg_vitinha', 'Vitinha', 'Vitinha', 17, 'MID', 88, 81, 78, 90, 74, 'Portugal', 88, 26),
      p('psg_neves', 'João Neves', 'João Neves', 87, 'MID', 86, 81, 73, 86, 82, 'Portugal', 92, 22),
      p('psg_zaire', 'Warren Zaïre-Emery', 'Zaïre-Emery', 33, 'MID', 84, 83, 74, 83, 79, 'France', 78, 20),
      p('psg_doue', 'Désiré Doué', 'Doué', 14, 'MID', 85, 88, 82, 83, 56, 'France', 85, 21),
      p('psg_kvara', 'Khvicha Kvaratskhelia', 'Kvaratskhelia', 7, 'FWD', 89, 89, 86, 86, 52, 'Georgia', 110, 25),
      p('psg_dembele', 'Ousmane Dembélé', 'Dembélé', 10, 'FWD', 88, 94, 84, 85, 45, 'France', 80, 29),
      p('psg_ferran', 'Ferran Torres', 'Ferran Torres', 9, 'FWD', 84, 86, 84, 79, 46, 'Spain', 50, 26),
    ],
  },
  {
    id: 'monaco',
    name: 'AS Monaco',
    shortName: 'Monaco',
    code: 'ASM',
    leagueId: 'ligue_1',
    country: 'France',
    stadium: 'Stade Louis II',
    manager: 'Adi Hütter',
    isNational: false,
    rating: 81,
    attack: 81,
    midfield: 81,
    defense: 80,
    budgetMillions: 38,
    homeKit: { primary: '#E11D48', secondary: '#FFFFFF', text: '#0F172A', border: '#D4AF37', pattern: 'sash' },
    awayKit: { primary: '#1E293B', secondary: '#D4AF37', text: '#FFFFFF', border: '#E11D48', pattern: 'solid' },
    crest: { shape: 'shield', primary: '#E11D48', secondary: '#FFFFFF', accent: '#D4AF37', monogram: 'ASM', pattern: 'sash' },
    squad: [
      p('asm_majecki', 'Radosław Majecki', 'Majecki', 1, 'GK', 79, 52, 40, 68, 79, 'Poland', 18, 27),
      p('asm_singo', 'Wilfried Singo', 'Singo', 17, 'DEF', 81, 86, 62, 72, 81, 'Ivory Coast', 32, 26),
      p('asm_kehrer', 'Thilo Kehrer', 'Kehrer', 5, 'DEF', 80, 78, 48, 74, 81, 'Germany', 22, 30),
      p('asm_zakaria', 'Denis Zakaria', 'Zakaria', 6, 'MID', 82, 82, 68, 78, 82, 'Switzerland', 32, 30),
      p('asm_golovin', 'Aleksandr Golovin', 'Golovin', 10, 'MID', 82, 81, 79, 84, 62, 'Russia', 28, 30),
      p('asm_benseghir', 'Eliesse Ben Seghir', 'Ben Seghir', 7, 'FWD', 82, 86, 80, 81, 48, 'Morocco', 45, 21),
      p('asm_balogun', 'Folarin Balogun', 'Balogun', 9, 'FWD', 81, 86, 82, 71, 42, 'USA', 34, 25),
    ],
  },

  /* ===================== NATIONAL TEAMS ===================== */
  {
    id: 'spain',
    name: 'Spain',
    shortName: 'Spain',
    code: 'ESP',
    leagueId: 'national',
    country: 'Spain',
    stadium: 'Santiago Bernabéu',
    manager: 'Luis de la Fuente',
    isNational: true,
    rating: 90,
    attack: 89,
    midfield: 93,
    defense: 87,
    budgetMillions: 0,
    homeKit: { primary: '#C60B1E', secondary: '#FFC400', text: '#FFC400', border: '#7A0712', pattern: 'solid' },
    awayKit: { primary: '#F8FAFC', secondary: '#C60B1E', text: '#C60B1E', border: '#1E3A8A', pattern: 'band' as never },
    crest: { shape: 'shield', primary: '#C60B1E', secondary: '#FFC400', accent: '#1D4ED8', monogram: 'ESP', pattern: 'band' },
    squad: [
      p('esp_simon', 'Unai Simón', 'Unai Simón', 1, 'GK', 86, 52, 44, 76, 86, 'Spain', 35, 29),
      p('esp_cubarsi', 'Pau Cubarsí', 'Cubarsí', 5, 'DEF', 84, 78, 44, 84, 85, 'Spain', 80, 19),
      p('esp_cucurella', 'Marc Cucurella', 'Cucurella', 24, 'DEF', 84, 83, 62, 79, 83, 'Spain', 42, 28),
      p('esp_grimaldo', 'Alejandro Grimaldo', 'Grimaldo', 12, 'DEF', 86, 85, 78, 88, 79, 'Spain', 50, 31),
      p('esp_rodri', 'Rodri', 'Rodri', 16, 'MID', 91, 68, 80, 91, 89, 'Spain', 120, 30),
      p('esp_pedri', 'Pedri', 'Pedri', 8, 'MID', 89, 80, 76, 91, 74, 'Spain', 125, 24),
      p('esp_olmo', 'Dani Olmo', 'Dani Olmo', 10, 'MID', 86, 80, 82, 86, 56, 'Spain', 75, 28),
      p('esp_nico', 'Nico Williams', 'Nico Williams', 17, 'FWD', 87, 94, 82, 82, 48, 'Spain', 88, 24),
      p('esp_yamal', 'Lamine Yamal', 'Lamine Yamal', 19, 'FWD', 90, 92, 85, 88, 44, 'Spain', 190, 19),
    ],
  },
  {
    id: 'france',
    name: 'France',
    shortName: 'France',
    code: 'FRA',
    leagueId: 'national',
    country: 'France',
    stadium: 'Stade de France',
    manager: 'Didier Deschamps',
    isNational: true,
    rating: 90,
    attack: 92,
    midfield: 87,
    defense: 89,
    budgetMillions: 0,
    homeKit: { primary: '#002395', secondary: '#ED2939', text: '#FFFFFF', border: '#D4AF37', pattern: 'solid' },
    awayKit: { primary: '#FFFFFF', secondary: '#002395', text: '#002395', border: '#ED2939', pattern: 'stripes' },
    crest: { shape: 'shield', primary: '#002395', secondary: '#FFFFFF', accent: '#ED2939', monogram: 'FRA', pattern: 'solid' },
    squad: [
      p('fra_maignan', 'Mike Maignan', 'Maignan', 16, 'GK', 88, 56, 46, 82, 88, 'France', 45, 31),
      p('fra_saliba', 'William Saliba', 'Saliba', 17, 'DEF', 89, 83, 45, 76, 90, 'France', 100, 25),
      p('fra_upamecano', 'Dayot Upamecano', 'Upamecano', 4, 'DEF', 85, 84, 48, 75, 86, 'France', 58, 28),
      p('fra_tchouameni', 'Aurélien Tchouaméni', 'Tchouaméni', 8, 'MID', 86, 75, 72, 81, 86, 'France', 90, 26),
      p('fra_camavinga', 'Eduardo Camavinga', 'Camavinga', 6, 'MID', 85, 83, 70, 83, 81, 'France', 85, 24),
      p('fra_olise', 'Michael Olise', 'Olise', 11, 'MID', 87, 86, 84, 87, 52, 'France', 98, 25),
      p('fra_barcola', 'Bradley Barcola', 'Barcola', 20, 'FWD', 87, 94, 83, 82, 48, 'France', 120, 24),
      p('fra_dembele', 'Ousmane Dembélé', 'Dembélé', 7, 'FWD', 88, 94, 84, 85, 45, 'France', 80, 29),
      p('fra_mbappe', 'Kylian Mbappé', 'Mbappé', 10, 'FWD', 93, 97, 92, 82, 38, 'France', 195, 28),
    ],
  },
  {
    id: 'argentina',
    name: 'Argentina',
    shortName: 'Argentina',
    code: 'ARG',
    leagueId: 'national',
    country: 'Argentina',
    stadium: 'Estadio Monumental',
    manager: 'Lionel Scaloni',
    isNational: true,
    rating: 89,
    attack: 90,
    midfield: 88,
    defense: 86,
    budgetMillions: 0,
    homeKit: { primary: '#74ACDF', secondary: '#FFFFFF', text: '#0F172A', border: '#D4AF37', pattern: 'stripes' },
    awayKit: { primary: '#1E293B', secondary: '#74ACDF', text: '#FFFFFF', border: '#D4AF37', pattern: 'sash' },
    crest: { shape: 'shield', primary: '#74ACDF', secondary: '#FFFFFF', accent: '#D4AF37', monogram: 'ARG', pattern: 'stripes' },
    squad: [
      p('arg_martinez', 'Emiliano Martínez', 'E. Martínez', 23, 'GK', 87, 52, 46, 75, 86, 'Argentina', 32, 34),
      p('arg_romero', 'Cristian Romero', 'C. Romero', 13, 'DEF', 86, 79, 52, 72, 87, 'Argentina', 62, 28),
      p('arg_lisandro', 'Lisandro Martínez', 'L. Martínez', 25, 'DEF', 84, 75, 55, 81, 86, 'Argentina', 50, 28),
      p('arg_enzo', 'Enzo Fernández', 'Enzo', 24, 'MID', 86, 72, 78, 88, 79, 'Argentina', 82, 25),
      p('arg_macallister', 'Alexis Mac Allister', 'Mac Allister', 20, 'MID', 87, 74, 80, 88, 78, 'Argentina', 85, 28),
      p('arg_messi', 'Lionel Messi', 'Messi', 10, 'FWD', 89, 78, 90, 94, 38, 'Argentina', 25, 39),
      p('arg_alvarez', 'Julián Álvarez', 'J. Álvarez', 9, 'FWD', 88, 86, 88, 83, 59, 'Argentina', 105, 26),
      p('arg_lautaro', 'Lautaro Martínez', 'Lautaro', 22, 'FWD', 89, 84, 90, 79, 54, 'Argentina', 105, 29),
    ],
  },
  {
    id: 'brazil',
    name: 'Brazil',
    shortName: 'Brazil',
    code: 'BRA',
    leagueId: 'national',
    country: 'Brazil',
    stadium: 'Maracanã',
    manager: 'Carlo Ancelotti',
    isNational: true,
    rating: 89,
    attack: 90,
    midfield: 86,
    defense: 87,
    budgetMillions: 0,
    homeKit: { primary: '#FFDF00', secondary: '#009C3B', text: '#002776', border: '#009C3B', pattern: 'solid' },
    awayKit: { primary: '#002776', secondary: '#FFDF00', text: '#FFFFFF', border: '#009C3B', pattern: 'sash' },
    crest: { shape: 'diamond', primary: '#FFDF00', secondary: '#009C3B', accent: '#002776', monogram: 'BRA', pattern: 'solid' },
    squad: [
      p('bra_alisson', 'Alisson Becker', 'Alisson', 1, 'GK', 89, 58, 50, 82, 88, 'Brazil', 32, 34),
      p('bra_gabriel', 'Gabriel Magalhães', 'Gabriel', 4, 'DEF', 88, 76, 62, 71, 89, 'Brazil', 80, 29),
      p('bra_militao', 'Éder Militão', 'Militão', 3, 'DEF', 86, 84, 52, 72, 87, 'Brazil', 68, 28),
      p('bra_bruno', 'Bruno Guimarães', 'Bruno G.', 5, 'MID', 88, 75, 79, 89, 83, 'Brazil', 95, 29),
      p('bra_rodrygo', 'Rodrygo', 'Rodrygo', 10, 'FWD', 86, 89, 84, 81, 46, 'Brazil', 95, 25),
      p('bra_raphinha', 'Raphinha', 'Raphinha', 11, 'FWD', 88, 91, 86, 85, 58, 'Brazil', 95, 30),
      p('bra_vinicius', 'Vinícius Júnior', 'Vinícius Jr', 7, 'FWD', 91, 95, 86, 84, 42, 'Brazil', 185, 26),
      p('bra_joaopedro', 'João Pedro', 'João Pedro', 9, 'FWD', 84, 84, 83, 78, 52, 'Brazil', 64, 25),
    ],
  },
  {
    id: 'england',
    name: 'England',
    shortName: 'England',
    code: 'ENG',
    leagueId: 'national',
    country: 'England',
    stadium: 'Wembley Stadium',
    manager: 'Thomas Tuchel',
    isNational: true,
    rating: 89,
    attack: 90,
    midfield: 90,
    defense: 85,
    budgetMillions: 0,
    homeKit: { primary: '#FFFFFF', secondary: '#CE1124', text: '#0F172A', border: '#1E3A8A', pattern: 'solid' },
    awayKit: { primary: '#1E3A8A', secondary: '#CE1124', text: '#FFFFFF', border: '#FFFFFF', pattern: 'cross' },
    crest: { shape: 'shield', primary: '#FFFFFF', secondary: '#1E3A8A', accent: '#CE1124', monogram: 'ENG', pattern: 'solid' },
    squad: [
      p('eng_pickford', 'Jordan Pickford', 'Pickford', 1, 'GK', 84, 54, 46, 78, 84, 'England', 22, 32),
      p('eng_stones', 'John Stones', 'Stones', 5, 'DEF', 85, 73, 56, 83, 86, 'England', 34, 32),
      p('eng_konsa', 'Ezri Konsa', 'Konsa', 14, 'DEF', 83, 81, 45, 74, 84, 'England', 48, 29),
      p('eng_trent', 'Trent Alexander-Arnold', 'Alexander-Arnold', 2, 'DEF', 86, 78, 74, 91, 79, 'England', 75, 28),
      p('eng_rice', 'Declan Rice', 'Rice', 4, 'MID', 89, 77, 74, 85, 88, 'England', 120, 27),
      p('eng_bellingham', 'Jude Bellingham', 'Bellingham', 10, 'MID', 91, 83, 88, 86, 80, 'England', 180, 23),
      p('eng_foden', 'Phil Foden', 'Foden', 11, 'MID', 89, 86, 86, 88, 59, 'England', 130, 26),
      p('eng_saka', 'Bukayo Saka', 'Saka', 7, 'FWD', 89, 88, 86, 87, 65, 'England', 145, 25),
      p('eng_kane', 'Harry Kane', 'Kane', 9, 'FWD', 91, 72, 94, 86, 52, 'England', 85, 33),
    ],
  },
  {
    id: 'germany',
    name: 'Germany',
    shortName: 'Germany',
    code: 'GER',
    leagueId: 'national',
    country: 'Germany',
    stadium: 'Allianz Arena',
    manager: 'Julian Nagelsmann',
    isNational: true,
    rating: 88,
    attack: 86,
    midfield: 88,
    defense: 86,
    budgetMillions: 0,
    homeKit: { primary: '#FFFFFF', secondary: '#111827', text: '#111827', border: '#DD0000', pattern: 'sash' },
    awayKit: { primary: '#111827', secondary: '#FFCE00', text: '#FFFFFF', border: '#DD0000', pattern: 'band' as never },
    crest: { shape: 'shield', primary: '#111827', secondary: '#FFFFFF', accent: '#FFCE00', monogram: 'GER', pattern: 'band' },
    squad: [
      p('ger_terstegen', 'Marc-André ter Stegen', 'Ter Stegen', 1, 'GK', 86, 54, 42, 82, 86, 'Germany', 22, 34),
      p('ger_tah', 'Jonathan Tah', 'Tah', 4, 'DEF', 86, 77, 50, 74, 87, 'Germany', 40, 30),
      p('ger_rudiger', 'Antonio Rüdiger', 'Rüdiger', 2, 'DEF', 86, 80, 55, 70, 88, 'Germany', 28, 33),
      p('ger_schlotterbeck', 'Nico Schlotterbeck', 'Schlotterbeck', 15, 'DEF', 85, 79, 55, 80, 86, 'Germany', 54, 27),
      p('ger_kimmich', 'Joshua Kimmich', 'Kimmich', 6, 'MID', 88, 74, 76, 90, 84, 'Germany', 55, 31),
      p('ger_wirtz', 'Florian Wirtz', 'Wirtz', 17, 'MID', 90, 85, 85, 90, 58, 'Germany', 150, 23),
      p('ger_musiala', 'Jamal Musiala', 'Musiala', 10, 'MID', 90, 87, 85, 87, 62, 'Germany', 150, 23),
      p('ger_havertz', 'Kai Havertz', 'Havertz', 7, 'FWD', 84, 79, 82, 80, 62, 'Germany', 68, 27),
      p('ger_adeyemi', 'Karim Adeyemi', 'Adeyemi', 19, 'FWD', 83, 96, 80, 75, 44, 'Germany', 55, 24),
    ],
  },
  {
    id: 'portugal',
    name: 'Portugal',
    shortName: 'Portugal',
    code: 'POR',
    leagueId: 'national',
    country: 'Portugal',
    stadium: 'Estádio da Luz',
    manager: 'Roberto Martínez',
    isNational: true,
    rating: 88,
    attack: 87,
    midfield: 89,
    defense: 87,
    budgetMillions: 0,
    homeKit: { primary: '#DA291C', secondary: '#046A38', text: '#FACC15', border: '#046A38', pattern: 'halves' },
    awayKit: { primary: '#F8FAFC', secondary: '#046A38', text: '#0F172A', border: '#DA291C', pattern: 'hoops' },
    crest: { shape: 'shield', primary: '#DA291C', secondary: '#046A38', accent: '#FACC15', monogram: 'POR', pattern: 'halves' },
    squad: [
      p('por_costa', 'Diogo Costa', 'Diogo Costa', 22, 'GK', 86, 56, 44, 80, 86, 'Portugal', 48, 27),
      p('por_dias', 'Rúben Dias', 'R. Dias', 4, 'DEF', 88, 67, 45, 76, 89, 'Portugal', 75, 29),
      p('por_mendes', 'Nuno Mendes', 'Nuno Mendes', 19, 'DEF', 87, 94, 68, 81, 82, 'Portugal', 75, 24),
      p('por_vitinha', 'Vitinha', 'Vitinha', 23, 'MID', 88, 81, 78, 90, 74, 'Portugal', 88, 26),
      p('por_neves', 'João Neves', 'João Neves', 15, 'MID', 86, 81, 73, 86, 82, 'Portugal', 92, 22),
      p('por_bruno', 'Bruno Fernandes', 'B. Fernandes', 8, 'MID', 88, 76, 86, 90, 69, 'Portugal', 65, 32),
      p('por_leao', 'Rafael Leão', 'Rafael Leão', 17, 'FWD', 87, 94, 83, 80, 42, 'Portugal', 88, 27),
      p('por_ramos', 'Gonçalo Ramos', 'G. Ramos', 9, 'FWD', 84, 80, 85, 74, 48, 'Portugal', 56, 25),
      p('por_neto', 'Pedro Neto', 'P. Neto', 18, 'FWD', 84, 93, 78, 81, 48, 'Portugal', 62, 26),
    ],
  },
  {
    id: 'morocco',
    name: 'Morocco',
    shortName: 'Morocco',
    code: 'MAR',
    leagueId: 'national',
    country: 'Morocco',
    stadium: 'Stade Mohammed V',
    manager: 'Walid Regragui',
    isNational: true,
    rating: 86,
    attack: 83,
    midfield: 84,
    defense: 85,
    budgetMillions: 0,
    homeKit: { primary: '#C1272D', secondary: '#006233', text: '#FFFFFF', border: '#006233', pattern: 'solid' },
    awayKit: { primary: '#F8FAFC', secondary: '#C1272D', text: '#006233', border: '#006233', pattern: 'sash' },
    crest: { shape: 'shield', primary: '#C1272D', secondary: '#006233', accent: '#FFFFFF', monogram: 'MAR', pattern: 'solid' },
    squad: [
      p('mar_bono', 'Yassine Bounou', 'Bono', 1, 'GK', 85, 50, 42, 72, 85, 'Morocco', 14, 35),
      p('mar_hakimi', 'Achraf Hakimi', 'Hakimi', 2, 'DEF', 88, 95, 76, 83, 81, 'Morocco', 85, 28),
      p('mar_agued', 'Nayef Aguerd', 'Aguerd', 5, 'DEF', 82, 77, 48, 72, 83, 'Morocco', 32, 30),
      p('mar_mazraoui', 'Noussair Mazraoui', 'Mazraoui', 3, 'DEF', 83, 81, 62, 80, 81, 'Morocco', 36, 29),
      p('mar_amrabat', 'Sofyan Amrabat', 'Amrabat', 4, 'MID', 81, 74, 62, 79, 82, 'Morocco', 22, 30),
      p('mar_saibari', 'Ismael Saibari', 'Saibari', 14, 'MID', 82, 81, 78, 81, 68, 'Morocco', 42, 25),
      p('mar_brahim', 'Brahim Díaz', 'Brahim', 10, 'MID', 85, 86, 81, 84, 52, 'Morocco', 58, 27),
      p('mar_benseghir', 'Eliesse Ben Seghir', 'Ben Seghir', 17, 'FWD', 82, 86, 80, 81, 48, 'Morocco', 45, 21),
      p('mar_ennesyri', 'Youssef En-Nesyri', 'En-Nesyri', 19, 'FWD', 82, 82, 84, 68, 46, 'Morocco', 26, 29),
    ],
  },
  {
    id: 'netherlands',
    name: 'Netherlands',
    shortName: 'Netherlands',
    code: 'NED',
    leagueId: 'national',
    country: 'Netherlands',
    stadium: 'Johan Cruijff ArenA',
    manager: 'Ronald Koeman',
    isNational: true,
    rating: 87,
    attack: 85,
    midfield: 86,
    defense: 88,
    budgetMillions: 0,
    homeKit: { primary: '#F36C21', secondary: '#111827', text: '#FFFFFF', border: '#111827', pattern: 'solid' },
    awayKit: { primary: '#1E293B', secondary: '#F36C21', text: '#F36C21', border: '#F36C21', pattern: 'sash' },
    crest: { shape: 'shield', primary: '#F36C21', secondary: '#111827', accent: '#FFFFFF', monogram: 'NED', pattern: 'solid' },
    squad: [
      p('ned_verbruggen', 'Bart Verbruggen', 'Verbruggen', 1, 'GK', 83, 52, 42, 76, 83, 'Netherlands', 38, 24),
      p('ned_vandijk', 'Virgil van Dijk', 'Van Dijk', 4, 'DEF', 89, 75, 62, 74, 90, 'Netherlands', 35, 35),
      p('ned_vdv', 'Micky van de Ven', 'Van de Ven', 15, 'DEF', 85, 92, 50, 74, 85, 'Netherlands', 65, 25),
      p('ned_dejong', 'Frenkie de Jong', 'De Jong', 21, 'MID', 87, 81, 72, 88, 78, 'Netherlands', 72, 29),
      p('ned_gravenberch', 'Ryan Gravenberch', 'Gravenberch', 8, 'MID', 85, 81, 74, 85, 82, 'Netherlands', 72, 24),
      p('ned_simons', 'Xavi Simons', 'Xavi Simons', 7, 'MID', 86, 88, 82, 86, 56, 'Netherlands', 88, 23),
      p('ned_gakpo', 'Cody Gakpo', 'Gakpo', 11, 'FWD', 85, 86, 83, 80, 52, 'Netherlands', 65, 27),
      p('ned_depay', 'Memphis Depay', 'Memphis', 10, 'FWD', 82, 80, 83, 81, 44, 'Netherlands', 18, 32),
    ],
  },
  {
    id: 'italy',
    name: 'Italy',
    shortName: 'Italy',
    code: 'ITA',
    leagueId: 'national',
    country: 'Italy',
    stadium: 'Stadio Olimpico',
    manager: 'Luciano Spalletti',
    isNational: true,
    rating: 86,
    attack: 82,
    midfield: 86,
    defense: 87,
    budgetMillions: 0,
    homeKit: { primary: '#0064AA', secondary: '#FFFFFF', text: '#FFFFFF', border: '#D4AF37', pattern: 'solid' },
    awayKit: { primary: '#FFFFFF', secondary: '#0064AA', text: '#0064AA', border: '#0064AA', pattern: 'hoops' },
    crest: { shape: 'shield', primary: '#0064AA', secondary: '#FFFFFF', accent: '#D4AF37', monogram: 'ITA', pattern: 'band' },
    squad: [
      p('ita_donnarumma', 'Gianluigi Donnarumma', 'Donnarumma', 1, 'GK', 89, 54, 48, 72, 88, 'Italy', 55, 27),
      p('ita_bastoni', 'Alessandro Bastoni', 'Bastoni', 23, 'DEF', 88, 79, 52, 85, 88, 'Italy', 80, 27),
      p('ita_buongiorno', 'Alessandro Buongiorno', 'Buongiorno', 4, 'DEF', 85, 76, 46, 72, 86, 'Italy', 52, 27),
      p('ita_dimarco', 'Federico Dimarco', 'Dimarco', 3, 'DEF', 86, 83, 79, 88, 79, 'Italy', 60, 29),
      p('ita_barella', 'Nicolò Barella', 'Barella', 18, 'MID', 88, 84, 79, 87, 82, 'Italy', 85, 29),
      p('ita_tonali', 'Sandro Tonali', 'Tonali', 8, 'MID', 85, 79, 76, 84, 83, 'Italy', 68, 26),
      p('ita_locatelli', 'Manuel Locatelli', 'Locatelli', 5, 'MID', 83, 71, 74, 84, 81, 'Italy', 34, 28),
      p('ita_retegui', 'Mateo Retegui', 'Retegui', 9, 'FWD', 83, 80, 85, 71, 45, 'Italy', 48, 27),
    ],
  },
  /* ===================== ADDITIONAL OFFICIAL CLUBS ===================== */
  {
    id: 'benfica',
    name: 'SL Benfica',
    shortName: 'Benfica',
    code: 'SLB',
    leagueId: 'liga_portugal',
    country: 'Portugal',
    stadium: 'Estádio da Luz',
    manager: 'Bruno Lage',
    isNational: false,
    rating: 84,
    attack: 84,
    midfield: 84,
    defense: 83,
    budgetMillions: 45,
    homeKit: { primary: '#DA291C', secondary: '#FFFFFF', text: '#FFFFFF', border: '#111827', pattern: 'solid' },
    awayKit: { primary: '#F8FAFC', secondary: '#DA291C', text: '#111827', border: '#DA291C', pattern: 'hoops' },
    crest: { shape: 'shield', primary: '#DA291C', secondary: '#FFFFFF', accent: '#D4AF37', monogram: 'SLB', pattern: 'solid' },
    squad: [
      p('slb_trubin', 'Anatoliy Trubin', 'Trubin', 1, 'GK', 83, 52, 42, 74, 83, 'Ukraine', 28, 25),
      p('slb_silva', 'António Silva', 'A. Silva', 4, 'DEF', 84, 78, 45, 75, 85, 'Portugal', 48, 23),
      p('slb_otamendi', 'Nicolás Otamendi', 'Otamendi', 30, 'DEF', 82, 65, 52, 72, 83, 'Argentina', 6, 38),
      p('slb_carreras', 'Álvaro Carreras', 'Carreras', 3, 'DEF', 82, 86, 65, 80, 79, 'Spain', 35, 23),
      p('slb_kokcu', 'Orkun Kökçü', 'Kökçü', 10, 'MID', 85, 77, 83, 86, 70, 'Turkey', 42, 26),
      p('slb_florentino', 'Florentino Luís', 'Florentino', 61, 'MID', 83, 76, 60, 78, 84, 'Portugal', 32, 27),
      p('slb_akturk', 'Kerem Aktürkoğlu', 'Aktürkoğlu', 17, 'FWD', 84, 88, 82, 81, 48, 'Turkey', 34, 28),
      p('slb_pavlidis', 'Vangelis Pavlidis', 'Pavlidis', 14, 'FWD', 83, 81, 84, 76, 46, 'Greece', 32, 28),
    ],
  },
  {
    id: 'ajax',
    name: 'AFC Ajax',
    shortName: 'Ajax',
    code: 'AJX',
    leagueId: 'eredivisie',
    country: 'Netherlands',
    stadium: 'Johan Cruijff ArenA',
    manager: 'Francesco Farioli',
    isNational: false,
    rating: 83,
    attack: 83,
    midfield: 83,
    defense: 82,
    budgetMillions: 36,
    homeKit: { primary: '#FFFFFF', secondary: '#D2122E', text: '#111827', border: '#D2122E', pattern: 'stripes' },
    awayKit: { primary: '#0F172A', secondary: '#38BDF8', text: '#FFFFFF', border: '#38BDF8', pattern: 'sash' },
    crest: { shape: 'circle', primary: '#FFFFFF', secondary: '#D2122E', accent: '#111827', monogram: 'AJX', pattern: 'band' },
    squad: [
      p('ajx_ramaj', 'Remko Pasveer', 'Pasveer', 22, 'GK', 79, 48, 38, 74, 79, 'Netherlands', 4, 42),
      p('ajx_hato', 'Jorrel Hato', 'Hato', 4, 'DEF', 83, 84, 52, 80, 83, 'Netherlands', 48, 20),
      p('ajx_sutalo', 'Josip Šutalo', 'Šutalo', 37, 'DEF', 82, 75, 44, 74, 83, 'Croatia', 24, 26),
      p('ajx_henderson', 'Jordan Henderson', 'Henderson', 6, 'MID', 81, 66, 68, 83, 78, 'England', 8, 36),
      p('ajx_taylor', 'Kenneth Taylor', 'Taylor', 8, 'MID', 82, 78, 75, 83, 72, 'Netherlands', 28, 24),
      p('ajx_berghuis', 'Steven Berghuis', 'Berghuis', 23, 'MID', 81, 76, 80, 84, 52, 'Netherlands', 12, 34),
      p('ajx_godts', 'Mika Godts', 'Godts', 11, 'FWD', 80, 88, 76, 77, 42, 'Belgium', 26, 21),
      p('ajx_brobbey', 'Brian Brobbey', 'Brobbey', 9, 'FWD', 82, 86, 82, 72, 48, 'Netherlands', 32, 24),
    ],
  },
  {
    id: 'marseille',
    name: 'Olympique de Marseille',
    shortName: 'Marseille',
    code: 'OM',
    leagueId: 'ligue_1',
    country: 'France',
    stadium: 'Orange Vélodrome',
    manager: 'Roberto De Zerbi',
    isNational: false,
    rating: 83,
    attack: 84,
    midfield: 83,
    defense: 81,
    budgetMillions: 40,
    homeKit: { primary: '#FFFFFF', secondary: '#2FAEE0', text: '#0F172A', border: '#2FAEE0', pattern: 'solid' },
    awayKit: { primary: '#0C2340', secondary: '#2FAEE0', text: '#FFFFFF', border: '#D4AF37', pattern: 'cross' },
    crest: { shape: 'shield', primary: '#FFFFFF', secondary: '#2FAEE0', accent: '#D4AF37', monogram: 'OM', pattern: 'solid' },
    squad: [
      p('om_rulli', 'Gerónimo Rulli', 'Rulli', 1, 'GK', 81, 50, 42, 72, 81, 'Argentina', 10, 34),
      p('om_balerdi', 'Leonardo Balerdi', 'Balerdi', 5, 'DEF', 82, 76, 46, 76, 83, 'Argentina', 26, 27),
      p('om_merlin', 'Quentin Merlin', 'Merlin', 3, 'DEF', 80, 82, 62, 79, 77, 'France', 18, 24),
      p('om_hojbjerg', 'Pierre-Emile Højbjerg', 'Højbjerg', 23, 'MID', 83, 68, 72, 83, 82, 'Denmark', 22, 31),
      p('om_rabiot', 'Adrien Rabiot', 'Rabiot', 25, 'MID', 84, 78, 76, 83, 80, 'France', 28, 31),
      p('om_harit', 'Amine Harit', 'Harit', 11, 'MID', 81, 83, 73, 82, 48, 'Morocco', 18, 29),
      p('om_greenwood', 'Mason Greenwood', 'Greenwood', 10, 'FWD', 84, 85, 86, 80, 44, 'England', 48, 25),
      p('om_gouiri', 'Amine Gouiri', 'Gouiri', 9, 'FWD', 82, 83, 82, 78, 44, 'Algeria', 26, 26),
    ],
  },
  /* ===================== ADDITIONAL NATIONAL TEAMS ===================== */
  {
    id: 'croatia',
    name: 'Croatia',
    shortName: 'Croatia',
    code: 'CRO',
    leagueId: 'national',
    country: 'Croatia',
    stadium: 'Stadion Maksimir',
    manager: 'Zlatko Dalić',
    isNational: true,
    rating: 85,
    attack: 82,
    midfield: 88,
    defense: 85,
    budgetMillions: 0,
    homeKit: { primary: '#E11D48', secondary: '#FFFFFF', text: '#0F172A', border: '#1D4ED8', pattern: 'hoops' },
    awayKit: { primary: '#1E3A8A', secondary: '#38BDF8', text: '#FFFFFF', border: '#FFFFFF', pattern: 'halves' },
    crest: { shape: 'shield', primary: '#E11D48', secondary: '#FFFFFF', accent: '#1D4ED8', monogram: 'CRO', pattern: 'quarters' },
    squad: [
      p('cro_livakovic', 'Dominik Livaković', 'Livaković', 1, 'GK', 84, 52, 40, 72, 84, 'Croatia', 16, 31),
      p('cro_gvardiol', 'Joško Gvardiol', 'Gvardiol', 4, 'DEF', 87, 84, 66, 80, 87, 'Croatia', 78, 24),
      p('cro_sutalo', 'Josip Šutalo', 'Šutalo', 6, 'DEF', 82, 75, 44, 74, 83, 'Croatia', 24, 26),
      p('cro_modric', 'Luka Modrić', 'Modrić', 10, 'MID', 86, 68, 76, 92, 70, 'Croatia', 6, 41),
      p('cro_kovacic', 'Mateo Kovačić', 'Kovačić', 8, 'MID', 85, 80, 71, 86, 76, 'Croatia', 30, 32),
      p('cro_sucic', 'Luka Sučić', 'Sučić', 25, 'MID', 82, 79, 77, 82, 68, 'Croatia', 32, 24),
      p('cro_perisic', 'Ivan Perišić', 'Perišić', 14, 'FWD', 82, 81, 80, 80, 62, 'Croatia', 8, 37),
      p('cro_kramaric', 'Andrej Kramarić', 'Kramarić', 9, 'FWD', 83, 76, 84, 80, 48, 'Croatia', 12, 35),
    ],
  },
  {
    id: 'japan',
    name: 'Japan',
    shortName: 'Japan',
    code: 'JPN',
    leagueId: 'national',
    country: 'Japan',
    stadium: 'Japan National Stadium',
    manager: 'Hajime Moriyasu',
    isNational: true,
    rating: 84,
    attack: 85,
    midfield: 85,
    defense: 82,
    budgetMillions: 0,
    homeKit: { primary: '#1D4ED8', secondary: '#FFFFFF', text: '#FFFFFF', border: '#0F172A', pattern: 'solid' },
    awayKit: { primary: '#F8FAFC', secondary: '#1D4ED8', text: '#0F172A', border: '#1D4ED8', pattern: 'sash' },
    crest: { shape: 'shield', primary: '#1D4ED8', secondary: '#FFFFFF', accent: '#EF4444', monogram: 'JPN', pattern: 'solid' },
    squad: [
      p('jpn_suzuki', 'Zion Suzuki', 'Suzuki', 1, 'GK', 81, 56, 40, 74, 81, 'Japan', 24, 24),
      p('jpn_tomiyasu', 'Takehiro Tomiyasu', 'Tomiyasu', 16, 'DEF', 83, 81, 48, 76, 84, 'Japan', 32, 28),
      p('jpn_itakura', 'Ko Itakura', 'Itakura', 4, 'DEF', 82, 76, 48, 75, 83, 'Japan', 18, 29),
      p('jpn_endo', 'Wataru Endo', 'Endo', 6, 'MID', 82, 70, 62, 78, 84, 'Japan', 16, 33),
      p('jpn_kubo', 'Takefusa Kubo', 'Kubo', 20, 'MID', 85, 89, 80, 85, 48, 'Japan', 62, 25),
      p('jpn_minamino', 'Takumi Minamino', 'Minamino', 8, 'MID', 83, 84, 80, 81, 54, 'Japan', 22, 31),
      p('jpn_mitoma', 'Kaoru Mitoma', 'Mitoma', 7, 'FWD', 85, 92, 78, 81, 56, 'Japan', 55, 29),
      p('jpn_ueda', 'Ayase Ueda', 'Ueda', 9, 'FWD', 81, 82, 82, 70, 44, 'Japan', 18, 28),
    ],
  },
  ...EXTRA_CLUBS,
  ...EXTRA_NATIONS,
];

// Clean up any kit patterns to match exact union type
TEAMS.forEach((t) => {
  if ((t.awayKit.pattern as string) === 'band') {
    t.awayKit.pattern = 'hoops';
  }
});

/** Normalize a player name into a diacritic-free, punctuation-free identity key. */
export function normalizePlayerIdentity(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Unify players who appear in both club and national squads (or multiple squads)
 * so they share ONE canonical player ID and identical attributes everywhere.
 * Per-squad jersey numbers are preserved (players often wear different numbers for club vs country).
 */
function canonicalizeSharedPlayers(teams: Team[]): void {
  const canonicalByKey = new Map<string, { profile: PlayerProfile; fromClub: boolean }>();

  // Pass 1: pick canonical profile (prefer club entries over national entries, and higher overall on ties)
  for (const team of teams) {
    for (const pl of team.squad) {
      const key = normalizePlayerIdentity(pl.name);
      if (!key) continue;
      const existing = canonicalByKey.get(key);
      if (!existing) {
        canonicalByKey.set(key, { profile: { ...pl }, fromClub: !team.isNational });
      } else if (!team.isNational && !existing.fromClub) {
        canonicalByKey.set(key, { profile: { ...pl }, fromClub: true });
      } else if (!team.isNational === existing.fromClub && pl.rating > existing.profile.rating) {
        canonicalByKey.set(key, { profile: { ...pl }, fromClub: existing.fromClub });
      }
    }
  }

  // Pass 2: apply canonical ID & attributes across every squad while keeping each team's shirt number
  for (const team of teams) {
    for (let i = 0; i < team.squad.length; i++) {
      const pl = team.squad[i];
      const key = normalizePlayerIdentity(pl.name);
      const canon = canonicalByKey.get(key);
      if (!canon) continue;
      team.squad[i] = {
        ...canon.profile,
        number: pl.number,
      };
    }
  }
}

canonicalizeSharedPlayers(TEAMS);

// Expandable datapack registry for future clubs, national teams, leagues & community packs
export const REGISTERED_DATA_PACKS: Array<{ id: string; name: string; version: string }> = [
  { id: 'footverse_core_27', name: 'FootVerse 27 Official Launch Pack', version: '1.0.0' },
];

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const BASE_LEAGUES: League[] = cloneData(LEAGUES);
const BASE_TEAMS: Team[] = cloneData(TEAMS);
const ACTIVE_CUSTOM_TOURNAMENTS: CustomTournamentDef[] = [];

export function getBaseLeagues(): League[] {
  return cloneData(BASE_LEAGUES);
}

export function getBaseTeams(): Team[] {
  return cloneData(BASE_TEAMS);
}

export function getBaseTeamById(id: string): Team | undefined {
  const found = BASE_TEAMS.find((t) => t.id === id);
  return found ? cloneData(found) : undefined;
}

export function getActiveCustomTournaments(): CustomTournamentDef[] {
  return ACTIVE_CUSTOM_TOURNAMENTS;
}

export function applyDatapackOverlays(packs: DataPackRecord[]): void {
  const nextLeagues: League[] = cloneData(BASE_LEAGUES);
  const nextTeams: Team[] = cloneData(BASE_TEAMS);
  const nextTournaments: CustomTournamentDef[] = [];
  const nextRegistry = [{ id: 'footverse_core_27', name: 'FootVerse 27 Official Launch Pack', version: '1.0.0' }];

  const enabledPacks = packs.filter((p) => p.enabled);
  for (const pack of enabledPacks) {
    // 1. Leagues (override by id or append)
    for (const lg of pack.leagues ?? []) {
      const idx = nextLeagues.findIndex((l) => l.id === lg.id);
      if (idx >= 0) nextLeagues[idx] = cloneData(lg);
      else {
        const natIdx = nextLeagues.findIndex((l) => l.id === 'national');
        if (natIdx >= 0) nextLeagues.splice(natIdx, 0, cloneData(lg));
        else nextLeagues.push(cloneData(lg));
      }
    }

    // 2. Deleted/hidden base teams
    if (pack.deletedTeamIds && pack.deletedTeamIds.length > 0) {
      const delSet = new Set(pack.deletedTeamIds);
      for (let i = nextTeams.length - 1; i >= 0; i--) {
        if (delSet.has(nextTeams[i].id) && nextTeams.length > 2) {
          nextTeams.splice(i, 1);
        }
      }
    }

    // 3. Teams (override by id or append)
    for (const tm of pack.teams ?? []) {
      const idx = nextTeams.findIndex((t) => t.id === tm.id);
      if (idx >= 0) nextTeams[idx] = cloneData(tm);
      else nextTeams.push(cloneData(tm));
    }

    // 4. Custom & overridden tournaments
    for (const tr of pack.tournaments ?? []) {
      const existingIdx = tr.overridesType
        ? nextTournaments.findIndex((x) => x.overridesType === tr.overridesType)
        : nextTournaments.findIndex((x) => x.id === tr.id);
      if (existingIdx >= 0) nextTournaments[existingIdx] = cloneData(tr);
      else nextTournaments.push(cloneData(tr));
    }

    nextRegistry.push({ id: pack.id, name: pack.name, version: pack.version });
  }

  LEAGUES.splice(0, LEAGUES.length, ...nextLeagues);
  TEAMS.splice(0, TEAMS.length, ...nextTeams);
  ACTIVE_CUSTOM_TOURNAMENTS.splice(0, ACTIVE_CUSTOM_TOURNAMENTS.length, ...nextTournaments);
  REGISTERED_DATA_PACKS.splice(0, REGISTERED_DATA_PACKS.length, ...nextRegistry);
}

export function registerDataPack(pack: {
  id: string;
  name: string;
  version: string;
  leagues?: League[];
  teams: Team[];
}): void {
  if (REGISTERED_DATA_PACKS.some((d) => d.id === pack.id)) return;
  if (pack.leagues) {
    for (const lg of pack.leagues) {
      if (!LEAGUES.some((l) => l.id === lg.id)) LEAGUES.push(lg);
    }
  }
  for (const tm of pack.teams) {
    if (!TEAMS.some((t) => t.id === tm.id)) TEAMS.push(tm);
  }
  REGISTERED_DATA_PACKS.push({ id: pack.id, name: pack.name, version: pack.version });
}

export function getTeamById(id: string): Team {
  return TEAMS.find((t) => t.id === id) ?? TEAMS[0];
}

export function getLeagueById(id: string): League | undefined {
  return LEAGUES.find((l) => l.id === id);
}

export function getClubTeams(): Team[] {
  return TEAMS.filter((t) => !t.isNational);
}

export function getNationalTeams(): Team[] {
  return TEAMS.filter((t) => t.isNational);
}

export function getTeamsByLeague(leagueId: string): Team[] {
  if (leagueId === 'all') return TEAMS;
  if (leagueId === 'clubs') return getClubTeams();
  return TEAMS.filter((t) => t.leagueId === leagueId);
}

export function getTopPlayersPool(excludeTeamId?: string): Array<{ player: PlayerProfile; teamId: string; teamName: string }> {
  const results: Array<{ player: PlayerProfile; teamId: string; teamName: string }> = [];
  for (const t of getClubTeams()) {
    if (t.id === excludeTeamId) continue;
    for (const pl of t.squad) {
      results.push({ player: pl, teamId: t.id, teamName: t.shortName });
    }
  }
  return results.sort((a, b) => b.player.rating - a.player.rating);
}
