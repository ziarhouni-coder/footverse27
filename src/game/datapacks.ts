import {
  CustomTournamentDef,
  DataPackRecord,
  League,
  PlayerProfile,
  Team,
} from '../shared/types';
import { applyDatapackOverlays, getBaseTeamById, getBaseTeams } from '../shared/teamsData';

const STORAGE_KEY = 'footverse27_datapacks_v1';
export const MAX_CLOUD_DATAPACK_BYTES = 850_000;

export function slugifyId(raw: string, fallback = 'item'): string {
  const clean = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return clean || fallback;
}

export function loadLocalDataPacks(): DataPackRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is DataPackRecord => Boolean(p && typeof p.id === 'string' && typeof p.name === 'string'))
      .map((p) => ({
        id: p.id,
        name: p.name,
        author: p.author ?? 'Player',
        version: p.version ?? '1.0.0',
        description: p.description ?? '',
        enabled: p.enabled !== false,
        leagues: Array.isArray(p.leagues) ? p.leagues : [],
        teams: Array.isArray(p.teams) ? p.teams : [],
        deletedTeamIds: Array.isArray(p.deletedTeamIds) ? p.deletedTeamIds : [],
        tournaments: Array.isArray(p.tournaments) ? p.tournaments : [],
        createdAt: Number(p.createdAt ?? Date.now()),
        updatedAt: Number(p.updatedAt ?? Date.now()),
      }));
  } catch {
    return [];
  }
}

export function saveLocalDataPacks(packs: DataPackRecord[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(packs));
    applyDatapackOverlays(packs);
    return { ok: true };
  } catch {
    applyDatapackOverlays(packs);
    return { ok: false, error: 'Browser storage is full — export your datapack as JSON or use smaller logo images.' };
  }
}

export function hydrateDataPacksOnBoot(): DataPackRecord[] {
  const packs = loadLocalDataPacks();
  applyDatapackOverlays(packs);
  return packs;
}

export function mergeDataPackLists(local: DataPackRecord[], cloud: DataPackRecord[]): DataPackRecord[] {
  const map = new Map<string, DataPackRecord>();
  for (const p of local) map.set(p.id, p);
  for (const p of cloud) {
    const existing = map.get(p.id);
    if (!existing || (p.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
      map.set(p.id, p);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function createEmptyDataPack(opts: {
  name: string;
  author?: string;
  description?: string;
  version?: string;
}): DataPackRecord {
  const now = Date.now();
  const safeName = opts.name.trim().slice(0, 48) || 'My Datapack';
  const id = `dp_${slugifyId(safeName, 'pack')}_${now.toString(36).slice(-4)}`;
  return {
    id,
    name: safeName,
    author: (opts.author ?? 'Player').trim().slice(0, 30) || 'Player',
    version: (opts.version ?? '1.0.0').trim().slice(0, 16) || '1.0.0',
    description: (opts.description ?? '').trim().slice(0, 180),
    enabled: true,
    leagues: [],
    teams: [],
    deletedTeamIds: [],
    tournaments: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultNewTeam(isNational: boolean, leagueId?: string): Team {
  const id = `${isNational ? 'nat' : 'club'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  const primary = isNational ? '#0EA5E9' : '#1DB954';
  const secondary = '#FFFFFF';
  const starterPlayers: PlayerProfile[] = [
    { id: `${id}_gk`, name: 'Alex Keeper', shortName: 'Keeper', number: 1, position: 'GK', rating: 78, pace: 55, shooting: 45, passing: 70, defending: 79, nationality: 'Spain', valueMillions: 12, age: 25 },
    { id: `${id}_def1`, name: 'Leo Silva', shortName: 'L. Silva', number: 4, position: 'DEF', rating: 79, pace: 76, shooting: 52, passing: 72, defending: 80, nationality: 'Brazil', valueMillions: 18, age: 24 },
    { id: `${id}_mid1`, name: 'Marco Costa', shortName: 'Costa', number: 8, position: 'MID', rating: 80, pace: 78, shooting: 75, passing: 82, defending: 70, nationality: 'Portugal', valueMillions: 22, age: 23 },
    { id: `${id}_fwd1`, name: 'Sam Striker', shortName: 'Striker', number: 9, position: 'FWD', rating: 81, pace: 85, shooting: 83, passing: 74, defending: 48, nationality: 'England', valueMillions: 28, age: 22 },
    { id: `${id}_fwd2`, name: 'Kai Wing', shortName: 'Kai', number: 11, position: 'FWD', rating: 79, pace: 88, shooting: 77, passing: 75, defending: 50, nationality: 'France', valueMillions: 20, age: 21 },
  ];
  return {
    id,
    name: isNational ? 'New National Team' : 'New Football Club',
    shortName: isNational ? 'New Nation' : 'New Club',
    code: isNational ? 'NEW' : 'NFC',
    leagueId: isNational ? 'national' : leagueId || 'premier_league',
    country: isNational ? 'International' : 'England',
    stadium: isNational ? 'National Arena' : 'New Stadium',
    manager: 'Head Coach',
    isNational,
    rating: 79,
    attack: 80,
    midfield: 80,
    defense: 79,
    budgetMillions: 50,
    homeKit: { primary, secondary, text: '#0F172A', border: '#0F172A', pattern: 'solid' },
    awayKit: { primary: '#1E293B', secondary: primary, text: '#FFFFFF', border: primary, pattern: 'stripes' },
    crest: { shape: 'shield', primary, secondary, accent: '#FACC15', monogram: isNational ? 'NT' : 'FC', pattern: 'halves' },
    squad: starterPlayers,
  };
}

export function createDefaultNewPlayer(teamId: string, squad: PlayerProfile[]): PlayerProfile {
  const used = new Set(squad.map((p) => p.number));
  let number = 10;
  for (let n = 1; n <= 99; n++) {
    if (!used.has(n)) {
      number = n;
      break;
    }
  }
  return {
    id: `pl_${slugifyId(teamId, 't')}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name: 'New Player',
    shortName: 'New Player',
    number,
    position: 'FWD',
    rating: 80,
    pace: 82,
    shooting: 80,
    passing: 78,
    defending: 60,
    nationality: 'Spain',
    valueMillions: 20,
    age: 22,
  };
}

export function createDefaultNewTournament(defaultTeamId: string): CustomTournamentDef {
  return {
    id: `tr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    title: 'Custom Super League',
    subtitle: 'Created in your datapack',
    seasonLabel: '2026/27',
    format: 'groups_knockout',
    poolMode: 'custom',
    teamIds: [
      'real_madrid',
      'barcelona',
      'man_city',
      'liverpool',
      'arsenal',
      'bayern',
      'psg',
      'inter',
    ],
    defaultTeamId: defaultTeamId || 'real_madrid',
    difficulty: 'pro',
    stadiumId: 'world_cup',
    timeLimitSeconds: 180,
    scoreLimit: 0,
  };
}

export function recalcTeamRatingsFromSquad(team: Team): Team {
  if (!team.squad || team.squad.length === 0) return team;
  const avg = (arr: PlayerProfile[], fn: (p: PlayerProfile) => number, fallback: number) =>
    arr.length === 0 ? fallback : Math.round(arr.reduce((sum, p) => sum + fn(p), 0) / arr.length);

  const fwds = team.squad.filter((p) => p.position === 'FWD');
  const mids = team.squad.filter((p) => p.position === 'MID');
  const defs = team.squad.filter((p) => p.position === 'DEF' || p.position === 'GK');

  const overall = avg(team.squad, (p) => p.rating, team.rating);
  const attack = avg(fwds.length ? fwds : team.squad, (p) => (p.shooting + p.pace + p.rating) / 3, overall);
  const midfield = avg(mids.length ? mids : team.squad, (p) => (p.passing + p.rating) / 2, overall);
  const defense = avg(defs.length ? defs : team.squad, (p) => (p.defending + p.rating) / 2, overall);

  return {
    ...team,
    rating: Math.max(1, Math.min(99, overall)),
    attack: Math.max(1, Math.min(99, attack)),
    midfield: Math.max(1, Math.min(99, midfield)),
    defense: Math.max(1, Math.min(99, defense)),
  };
}

export function upsertTeamInPack(pack: DataPackRecord, team: Team): DataPackRecord {
  const nextTeams = [...pack.teams];
  const idx = nextTeams.findIndex((t) => t.id === team.id);
  const cloned = JSON.parse(JSON.stringify(team)) as Team;
  if (idx >= 0) nextTeams[idx] = cloned;
  else nextTeams.push(cloned);
  const nextDeleted = (pack.deletedTeamIds ?? []).filter((id) => id !== team.id);
  return { ...pack, teams: nextTeams, deletedTeamIds: nextDeleted, updatedAt: Date.now() };
}

export function removeTeamOverrideOrDeleteFromPack(pack: DataPackRecord, teamId: string): DataPackRecord {
  const isBaseTeam = Boolean(getBaseTeamById(teamId));
  const nextTeams = pack.teams.filter((t) => t.id !== teamId);
  if (isBaseTeam) {
    // Reverts modifications back to base team
    return { ...pack, teams: nextTeams, updatedAt: Date.now() };
  }
  return { ...pack, teams: nextTeams, updatedAt: Date.now() };
}

export function upsertLeagueInPack(pack: DataPackRecord, league: League): DataPackRecord {
  const nextLeagues = [...pack.leagues];
  const idx = nextLeagues.findIndex((l) => l.id === league.id);
  if (idx >= 0) nextLeagues[idx] = { ...league };
  else nextLeagues.push({ ...league });
  return { ...pack, leagues: nextLeagues, updatedAt: Date.now() };
}

export function upsertTournamentInPack(pack: DataPackRecord, tr: CustomTournamentDef): DataPackRecord {
  const next = [...pack.tournaments];
  const idx = next.findIndex((t) => t.id === tr.id);
  const cloned = JSON.parse(JSON.stringify(tr)) as CustomTournamentDef;
  if (idx >= 0) next[idx] = cloned;
  else next.push(cloned);
  return { ...pack, tournaments: next, updatedAt: Date.now() };
}

export function removeTournamentFromPack(pack: DataPackRecord, id: string): DataPackRecord {
  return { ...pack, tournaments: pack.tournaments.filter((t) => t.id !== id), updatedAt: Date.now() };
}

export function getEffectiveTeamsForPack(pack: DataPackRecord): Team[] {
  const map = new Map<string, Team>();
  for (const t of getBaseTeams()) map.set(t.id, t);
  for (const t of pack.teams) map.set(t.id, t);
  return Array.from(map.values());
}

export function exportDataPackAsJson(pack: DataPackRecord): void {
  const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugifyId(pack.name, 'footverse_datapack')}_v${slugifyId(pack.version, '1')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedDataPack(rawJson: string): DataPackRecord {
  const obj = JSON.parse(rawJson) as Partial<DataPackRecord>;
  if (!obj || typeof obj !== 'object') {
    throw new Error('Invalid datapack JSON file.');
  }
  const now = Date.now();
  const safeName = String(obj.name ?? 'Imported Datapack').trim().slice(0, 48) || 'Imported Datapack';
  const rawId = typeof obj.id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(obj.id)
    ? obj.id
    : `dp_${slugifyId(safeName, 'import')}_${now.toString(36).slice(-4)}`;

  return {
    id: rawId,
    name: safeName,
    author: String(obj.author ?? 'Community').trim().slice(0, 30) || 'Community',
    version: String(obj.version ?? '1.0.0').trim().slice(0, 16) || '1.0.0',
    description: String(obj.description ?? '').trim().slice(0, 180),
    enabled: obj.enabled !== false,
    leagues: Array.isArray(obj.leagues) ? (obj.leagues as League[]) : [],
    teams: Array.isArray(obj.teams) ? (obj.teams as Team[]) : [],
    deletedTeamIds: Array.isArray(obj.deletedTeamIds) ? (obj.deletedTeamIds as string[]) : [],
    tournaments: Array.isArray(obj.tournaments) ? (obj.tournaments as CustomTournamentDef[]) : [],
    createdAt: Number(obj.createdAt ?? now),
    updatedAt: now,
  };
}

/**
 * Resize and compress an uploaded logo/banner image file to a crisp compact data URL
 * so it stays super fast in localStorage and fits comfortably inside Firestore limits.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxSize = 160,
  preserveTransparency = true
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (PNG, JPG, WebP, or SVG).'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image file must be under 5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      // Keep small SVG logos as-is if compact
      if (file.type === 'image/svg+xml' && dataUrl.length < 40_000) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode this image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const mime = preserveTransparency ? 'image/webp' : 'image/jpeg';
        let out = canvas.toDataURL(mime, preserveTransparency ? 0.85 : 0.82);
        // Fallback if browser encodes webp as PNG too large
        if (out.length > 80_000 && preserveTransparency) {
          out = canvas.toDataURL('image/webp', 0.65);
        }
        resolve(out);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
