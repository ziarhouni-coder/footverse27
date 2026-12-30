import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Download,
  Upload,
  Trash2,
  Copy,
  Shield,
  Flag,
  Users,
  Trophy,
  Search,
  CheckCircle2,
  Circle,
  Pencil,
  Database,
  RotateCcw,
} from 'lucide-react';
import {
  CustomTournamentDef,
  DataPackRecord,
  League,
  PlayerProfile,
  Team,
} from '../shared/types';
import { getBaseLeagues, getBaseTeamById, normalizePlayerIdentity } from '../shared/teamsData';
import {
  createDefaultNewPlayer,
  createDefaultNewTeam,
  createDefaultNewTournament,
  createEmptyDataPack,
  exportDataPackAsJson,
  getEffectiveTeamsForPack,
  parseImportedDataPack,
  removeTeamOverrideOrDeleteFromPack,
  removeTournamentFromPack,
  upsertLeagueInPack,
  upsertTeamInPack,
  upsertTournamentInPack,
} from '../game/datapacks';
import { TeamCrest } from './TeamCrest';
import { DataPackTeamEditor } from './DataPackTeamEditor';
import { DataPackPlayerEditor } from './DataPackPlayerEditor';
import { DataPackTournamentEditor } from './DataPackTournamentEditor';

interface DataPacksViewProps {
  packs: DataPackRecord[];
  onCreateOrUpdatePack: (pack: DataPackRecord) => void;
  onDeletePack: (packId: string) => void;
  onTogglePack: (packId: string) => void;
  onImportPack: (pack: DataPackRecord) => void;
  defaultAuthor?: string;
}

type StudioTab = 'clubs' | 'nations' | 'players' | 'tournaments';

export const DataPacksView: React.FC<DataPacksViewProps> = ({
  packs,
  onCreateOrUpdatePack,
  onDeletePack,
  onTogglePack,
  onImportPack,
  defaultAuthor = 'Player',
}) => {
  const [selectedPackId, setSelectedPackId] = useState<string | null>(packs[0]?.id ?? null);
  const [tab, setTab] = useState<StudioTab>('clubs');
  const [search, setSearch] = useState('');
  const [showModifiedOnly, setShowModifiedOnly] = useState(false);
  const [newPackName, setNewPackName] = useState('');
  const [showNewPackForm, setShowNewPackForm] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [editingTeam, setEditingTeam] = useState<{ team: Team; isNew: boolean } | null>(null);
  const [editingPlayer, setEditingPlayer] = useState<{
    player: PlayerProfile;
    teamId: string;
    clubId: string | null;
    nationalTeamId: string | null;
    originalKey: string;
    isNew: boolean;
  } | null>(null);
  const [editingTournament, setEditingTournament] = useState<{
    tournament: CustomTournamentDef;
    isNew: boolean;
  } | null>(null);

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const selectedPack = packs.find((p) => p.id === selectedPackId) ?? packs[0] ?? null;

  const effectiveTeams = useMemo(
    () => (selectedPack ? getEffectiveTeamsForPack(selectedPack) : []),
    [selectedPack]
  );

  const effectiveLeagues = useMemo(() => {
    const base = getBaseLeagues();
    if (!selectedPack) return base;
    const map = new Map<string, League>();
    for (const l of base) map.set(l.id, l);
    for (const l of selectedPack.leagues) map.set(l.id, l);
    return Array.from(map.values());
  }, [selectedPack]);

  const modifiedTeamIds = useMemo(
    () => new Set(selectedPack?.teams.map((t) => t.id) ?? []),
    [selectedPack]
  );

  const filteredClubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return effectiveTeams
      .filter((t) => !t.isNational)
      .filter((t) => (!showModifiedOnly ? true : modifiedTeamIds.has(t.id)))
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.shortName.toLowerCase().includes(q) ||
          t.country.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aMod = modifiedTeamIds.has(a.id) ? 1 : 0;
        const bMod = modifiedTeamIds.has(b.id) ? 1 : 0;
        if (aMod !== bMod) return bMod - aMod;
        return b.rating - a.rating;
      });
  }, [effectiveTeams, search, showModifiedOnly, modifiedTeamIds]);

  const filteredNations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return effectiveTeams
      .filter((t) => t.isNational)
      .filter((t) => (!showModifiedOnly ? true : modifiedTeamIds.has(t.id)))
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.shortName.toLowerCase().includes(q) ||
          t.country.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aMod = modifiedTeamIds.has(a.id) ? 1 : 0;
        const bMod = modifiedTeamIds.has(b.id) ? 1 : 0;
        if (aMod !== bMod) return bMod - aMod;
        return b.rating - a.rating;
      });
  }, [effectiveTeams, search, showModifiedOnly, modifiedTeamIds]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const byKey = new Map<
      string,
      {
        key: string;
        player: PlayerProfile;
        clubTeams: Team[];
        nationalTeams: Team[];
      }
    >();

    for (const tm of effectiveTeams) {
      for (const pl of tm.squad) {
        const key = normalizePlayerIdentity(pl.name) || pl.id;
        let entry = byKey.get(key);
        if (!entry) {
          entry = {
            key,
            player: pl,
            clubTeams: [],
            nationalTeams: [],
          };
          byKey.set(key, entry);
        }
        if (tm.isNational) {
          if (!entry.nationalTeams.some((x) => x.id === tm.id)) entry.nationalTeams.push(tm);
        } else {
          if (!entry.clubTeams.some((x) => x.id === tm.id)) entry.clubTeams.push(tm);
          // Prefer club entry as primary profile display
          if (entry.clubTeams.length === 1) entry.player = pl;
        }
      }
    }

    const list = Array.from(byKey.values()).filter((entry) => {
      if (!q) return true;
      const { player: pl, clubTeams, nationalTeams } = entry;
      if (
        pl.name.toLowerCase().includes(q) ||
        pl.shortName.toLowerCase().includes(q) ||
        pl.nationality.toLowerCase().includes(q)
      ) {
        return true;
      }
      return [...clubTeams, ...nationalTeams].some(
        (tm) => tm.name.toLowerCase().includes(q) || tm.shortName.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => b.player.rating - a.player.rating).slice(0, 120);
  }, [effectiveTeams, search]);

  const flash = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    setTimeout(() => setNotice((prev) => (prev?.text === text ? null : prev)), 4000);
  };

  const handleCreatePack = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPackName.trim();
    if (!name) return;
    const pack = createEmptyDataPack({ name, author: defaultAuthor });
    onCreateOrUpdatePack(pack);
    setSelectedPackId(pack.id);
    setNewPackName('');
    setShowNewPackForm(false);
    flash('ok', `Created datapack "${pack.name}".`);
  };

  const handleDuplicatePack = () => {
    if (!selectedPack) return;
    const now = Date.now();
    const copy: DataPackRecord = {
      ...(JSON.parse(JSON.stringify(selectedPack)) as DataPackRecord),
      id: `${selectedPack.id.slice(0, 32)}_copy_${now.toString(36).slice(-4)}`,
      name: `${selectedPack.name} (Copy)`.slice(0, 48),
      createdAt: now,
      updatedAt: now,
    };
    onCreateOrUpdatePack(copy);
    setSelectedPackId(copy.id);
    flash('ok', `Duplicated "${selectedPack.name}".`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedDataPack(text);
      onImportPack(imported);
      setSelectedPackId(imported.id);
      flash('ok', `Imported "${imported.name}" (${imported.teams.length} teams, ${imported.tournaments.length} tournaments).`);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Invalid datapack JSON file.');
    }
  };

  const handleSaveTeam = (
    updated: Team,
    newLeague?: League,
    transfers?: Array<{ player: PlayerProfile; toTeamId: string }>
  ) => {
    if (!selectedPack) return;
    let next = selectedPack;
    if (newLeague) next = upsertLeagueInPack(next, newLeague);
    next = upsertTeamInPack(next, updated);

    if (transfers && transfers.length > 0) {
      for (const tr of transfers) {
        const destTeam =
          next.teams.find((t) => t.id === tr.toTeamId) ?? getBaseTeamById(tr.toTeamId);
        if (destTeam) {
          const destCopy: Team = JSON.parse(JSON.stringify(destTeam)) as Team;
          if (!destCopy.squad.some((p) => p.id === tr.player.id)) {
            destCopy.squad.push(tr.player);
          }
          next = upsertTeamInPack(next, destCopy);
        }
      }
    }

    // Sync stat/name/rating edits for any shared players to their linked club/national squads
    const editedById = new Map<string, PlayerProfile>();
    const editedByName = new Map<string, PlayerProfile>();
    for (const pl of updated.squad) {
      editedById.set(pl.id, pl);
      const key = normalizePlayerIdentity(pl.name);
      if (key) editedByName.set(key, pl);
    }

    for (const other of getEffectiveTeamsForPack(next)) {
      if (other.id === updated.id) continue;
      let changed = false;
      const nextSquad = other.squad.map((pl) => {
        const match =
          editedById.get(pl.id) ?? editedByName.get(normalizePlayerIdentity(pl.name));
        if (!match) return pl;
        const merged: PlayerProfile = {
          ...match,
          number: pl.number, // keep each squad's own shirt number
        };
        if (
          pl.id !== merged.id ||
          pl.name !== merged.name ||
          pl.shortName !== merged.shortName ||
          pl.position !== merged.position ||
          pl.rating !== merged.rating ||
          pl.pace !== merged.pace ||
          pl.shooting !== merged.shooting ||
          pl.passing !== merged.passing ||
          pl.defending !== merged.defending ||
          pl.nationality !== merged.nationality ||
          pl.valueMillions !== merged.valueMillions ||
          pl.age !== merged.age
        ) {
          changed = true;
          return merged;
        }
        return pl;
      });
      if (changed) {
        next = upsertTeamInPack(next, { ...other, squad: nextSquad });
      }
    }

    onCreateOrUpdatePack(next);
    setEditingTeam(null);
    flash('ok', `Saved "${updated.name}" to ${selectedPack.name}.`);
  };

  const handleRevertOrDeleteTeam = (teamId: string) => {
    if (!selectedPack) return;
    const isBase = Boolean(getBaseTeamById(teamId));
    const next = removeTeamOverrideOrDeleteFromPack(selectedPack, teamId);
    onCreateOrUpdatePack(next);
    setEditingTeam(null);
    flash('ok', isBase ? 'Reverted team back to default database.' : 'Deleted custom team.');
  };

  const handleSaveGlobalPlayer = (
    updated: PlayerProfile,
    targetClubId: string | null,
    targetNationalTeamId: string | null
  ) => {
    if (!selectedPack || !editingPlayer) return;
    let next = selectedPack;
    const origId = editingPlayer.player.id;
    const origKey = editingPlayer.originalKey;
    const matchesPlayer = (pl: PlayerProfile) =>
      pl.id === origId ||
      pl.id === updated.id ||
      (Boolean(origKey) && normalizePlayerIdentity(pl.name) === origKey);

    const getTeamCopy = (tid: string): Team | undefined => {
      const fromPack = next.teams.find((t) => t.id === tid);
      const source = fromPack ?? getBaseTeamById(tid);
      return source ? (JSON.parse(JSON.stringify(source)) as Team) : undefined;
    };

    const allCurrentTeams = getEffectiveTeamsForPack(next);
    const keepIds = new Set<string>([
      ...(targetClubId ? [targetClubId] : []),
      ...(targetNationalTeamId ? [targetNationalTeamId] : []),
    ]);

    // Update or remove from every squad currently holding this player
    for (const tm of allCurrentTeams) {
      const hasPlayer = tm.squad.some(matchesPlayer);
      if (!hasPlayer) continue;
      const shouldKeep =
        keepIds.has(tm.id) ||
        (!tm.isNational && tm.id === targetClubId) ||
        (tm.isNational && tm.id === targetNationalTeamId);

      const copy = getTeamCopy(tm.id);
      if (!copy) continue;

      if (shouldKeep) {
        copy.squad = copy.squad.map((pl) =>
          matchesPlayer(pl)
            ? {
                ...updated,
                // preserve other squad's own shirt number
                number: tm.id === editingPlayer.teamId ? updated.number : pl.number,
              }
            : pl
        );
        keepIds.delete(tm.id);
      } else {
        // Remove from old club if transferred to a different club, or old national team if changed/cleared
        const changedSlot =
          (!tm.isNational && tm.id === editingPlayer.clubId && targetClubId !== tm.id) ||
          (tm.isNational && tm.id === editingPlayer.nationalTeamId && targetNationalTeamId !== tm.id) ||
          (!targetClubId && !targetNationalTeamId);
        if (!changedSlot) continue;
        copy.squad = copy.squad.filter((pl) => !matchesPlayer(pl));
      }
      next = upsertTeamInPack(next, copy);
    }

    // Add to any newly assigned club or national team that doesn't already have the player
    for (const destId of keepIds) {
      const dest = getTeamCopy(destId);
      if (!dest) continue;
      if (!dest.squad.some(matchesPlayer)) {
        dest.squad.push({ ...updated });
      }
      next = upsertTeamInPack(next, dest);
    }

    onCreateOrUpdatePack(next);
    setEditingPlayer(null);
    flash('ok', `Saved player "${updated.name}" across all linked squads.`);
  };

  const handleDeleteGlobalPlayer = () => {
    if (!selectedPack || !editingPlayer) return;
    let next = selectedPack;
    const origId = editingPlayer.player.id;
    const origKey = editingPlayer.originalKey;
    const matchesPlayer = (pl: PlayerProfile) =>
      pl.id === origId || (Boolean(origKey) && normalizePlayerIdentity(pl.name) === origKey);

    for (const tm of getEffectiveTeamsForPack(next)) {
      if (!tm.squad.some(matchesPlayer)) continue;
      const copy: Team = JSON.parse(JSON.stringify(tm)) as Team;
      copy.squad = copy.squad.filter((pl) => !matchesPlayer(pl));
      next = upsertTeamInPack(next, copy);
    }
    onCreateOrUpdatePack(next);
    flash('ok', `Removed "${editingPlayer.player.name}".`);
    setEditingPlayer(null);
  };

  const handleSaveTournament = (updated: CustomTournamentDef) => {
    if (!selectedPack) return;
    const next = upsertTournamentInPack(selectedPack, updated);
    onCreateOrUpdatePack(next);
    setEditingTournament(null);
    flash('ok', `Saved tournament "${updated.title}".`);
  };

  const handleDeleteTournament = (id: string) => {
    if (!selectedPack) return;
    const next = removeTournamentFromPack(selectedPack, id);
    onCreateOrUpdatePack(next);
    setEditingTournament(null);
    flash('ok', 'Removed tournament from datapack.');
  };

  return (
    <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 py-8 animate-view-in space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium text-[#3BE477]">Database Editor · Clubs, Nations, Logos, Players & Tournaments</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mt-1">
            Datapacks
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={() => setShowNewPackForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Datapack
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs border ${
            notice.kind === 'ok'
              ? 'bg-[#1DB954]/15 border-[#1DB954]/40 text-[#86efac]'
              : 'bg-red-500/15 border-red-500/40 text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {showNewPackForm && (
        <form
          onSubmit={handleCreatePack}
          className="p-4 rounded-xl bg-[#141B23] border border-[#1DB954]/40 flex flex-wrap items-center gap-3"
        >
          <input
            type="text"
            autoFocus
            maxLength={48}
            value={newPackName}
            onChange={(e) => setNewPackName(e.target.value)}
            placeholder="Datapack name (e.g. Retro Legends 2008, Custom Logos, My League)"
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
          />
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold cursor-pointer"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setShowNewPackForm(false)}
            className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Main Layout */}
      {packs.length === 0 ? (
        <div className="bg-[#141B23] border border-white/10 rounded-2xl p-10 sm:p-14 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1DB954]/15 border border-[#1DB954]/30 flex items-center justify-center">
            <Database className="w-8 h-8 text-[#3BE477]" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <h2 className="font-display text-3xl font-bold text-white">Build Your Own Football World</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Create custom <strong className="text-white">clubs</strong>, <strong className="text-white">national teams</strong>,{' '}
              <strong className="text-white">tournaments</strong>, and <strong className="text-white">players</strong> — upload real club logos, tweak every stat, transfer players, and share packs via JSON.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                const pack = createEmptyDataPack({
                  name: 'My Custom Pack',
                  author: defaultAuthor,
                  description: 'Custom clubs, logos, players, and tournaments.',
                });
                onCreateOrUpdatePack(pack);
                setSelectedPackId(pack.id);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-bold text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create First Datapack
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Import Datapack (.json)
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5 items-start">
          {/* Datapack Sidebar */}
          <aside className="bg-[#141B23] border border-white/10 rounded-xl p-3 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2 pt-1">
              Your Datapacks ({packs.length})
            </div>
            {packs.map((pack) => {
              const active = selectedPack?.id === pack.id;
              return (
                <div
                  key={pack.id}
                  onClick={() => setSelectedPackId(pack.id)}
                  className={`p-3 rounded-lg border transition cursor-pointer ${
                    active
                      ? 'bg-[#1C2530] border-[#1DB954]'
                      : 'bg-[#0E141B] border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{pack.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        {pack.teams.length} teams · {pack.tournaments.length} cups · v{pack.version}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePack(pack.id);
                      }}
                      title={pack.enabled ? 'Disable datapack' : 'Enable datapack'}
                      className="shrink-0 cursor-pointer"
                    >
                      {pack.enabled ? (
                        <CheckCircle2 className="w-4 h-4 text-[#3BE477]" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-600" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </aside>

          {/* Active Datapack Studio */}
          {selectedPack && (
            <section className="space-y-4 min-w-0">
              {/* Pack Info Card */}
              <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1 min-w-[200px] space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        maxLength={48}
                        value={selectedPack.name}
                        onChange={(e) =>
                          onCreateOrUpdatePack({ ...selectedPack, name: e.target.value, updatedAt: Date.now() })
                        }
                        className="font-display text-2xl font-bold bg-transparent border-b border-transparent hover:border-white/20 focus:border-[#1DB954] text-white outline-none max-w-full"
                      />
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          selectedPack.enabled
                            ? 'bg-[#1DB954]/20 text-[#3BE477] border border-[#1DB954]/40'
                            : 'bg-white/5 text-slate-400 border border-white/10'
                        }`}
                      >
                        {selectedPack.enabled ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={140}
                      value={selectedPack.description}
                      onChange={(e) =>
                        onCreateOrUpdatePack({ ...selectedPack, description: e.target.value, updatedAt: Date.now() })
                      }
                      placeholder="Add a short description..."
                      className="w-full text-xs text-slate-400 bg-transparent border-b border-transparent hover:border-white/15 focus:border-[#1DB954] outline-none pb-0.5"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onTogglePack(selectedPack.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        selectedPack.enabled
                          ? 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/15'
                          : 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                      }`}
                    >
                      {selectedPack.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportDataPackAsJson(selectedPack);
                        flash('ok', `Exported "${selectedPack.name}" JSON.`);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export
                    </button>
                    <button
                      type="button"
                      onClick={handleDuplicatePack}
                      title="Duplicate datapack"
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeletePack(selectedPack.id);
                        setSelectedPackId(packs.find((p) => p.id !== selectedPack.id)?.id ?? null);
                      }}
                      title="Delete datapack"
                      className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-200 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Sub-tabs */}
                <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-white/10">
                  {(
                    [
                      { id: 'clubs', label: 'Clubs', icon: Shield, count: filteredClubs.length },
                      { id: 'nations', label: 'National Teams', icon: Flag, count: filteredNations.length },
                      { id: 'players', label: 'Players', icon: Users, count: filteredPlayers.length },
                      { id: 'tournaments', label: 'Tournaments', icon: Trophy, count: selectedPack.tournaments.length },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    const active = tab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                          active
                            ? 'bg-[#1DB954] text-[#052E16]'
                            : 'bg-[#0E141B] text-slate-300 hover:bg-white/10 border border-white/5'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Content */}
              {(tab === 'clubs' || tab === 'nations') && (
                <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
                      <div className="relative flex-1 min-w-[180px] max-w-xs">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder={`Search ${tab === 'clubs' ? 'clubs' : 'nations'}...`}
                          className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0B0F14] border border-white/10 text-xs text-white focus:outline-none focus:border-[#1DB954]"
                        />
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={showModifiedOnly}
                          onChange={(e) => setShowModifiedOnly(e.target.checked)}
                          className="accent-[#1DB954]"
                        />
                        Edited / Custom only
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTeam({
                          team: createDefaultNewTeam(tab === 'nations'),
                          isNew: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {tab === 'nations' ? 'New National Team' : 'New Club'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
                    {(tab === 'clubs' ? filteredClubs : filteredNations).map((tm) => {
                      const edited = modifiedTeamIds.has(tm.id);
                      const isBase = Boolean(getBaseTeamById(tm.id));
                      return (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => setEditingTeam({ team: tm, isNew: false })}
                          className={`p-3 rounded-xl border text-left flex items-center gap-3 transition cursor-pointer ${
                            edited
                              ? 'bg-[#1DB954]/10 border-[#1DB954]/50 hover:border-[#1DB954]'
                              : 'bg-[#0E141B] border-white/5 hover:border-white/25'
                          }`}
                        >
                          <TeamCrest team={tm} size={40} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-white truncate">{tm.name}</span>
                              {edited && (
                                <span className="px-1.5 py-0.5 rounded bg-[#1DB954]/25 text-[#86efac] text-[9px] font-bold uppercase shrink-0">
                                  {isBase ? 'Edited' : 'Custom'}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 tabular-nums mt-0.5 truncate">
                              {tm.rating} OVR · {tm.country} · {tm.squad.length} players
                              {tm.crest.imageUrl ? ' · Custom Logo' : ''}
                            </div>
                          </div>
                          <Pencil className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'players' && (
                <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[200px] max-w-md">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search any player by name, nationality, or club..."
                        className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0B0F14] border border-white/10 text-xs text-white focus:outline-none focus:border-[#1DB954]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const firstClub = effectiveTeams.find((t) => !t.isNational) ?? effectiveTeams[0];
                        if (!firstClub) return;
                        const pl = createDefaultNewPlayer(firstClub.id, firstClub.squad);
                        setEditingPlayer({
                          player: pl,
                          teamId: firstClub.id,
                          clubId: firstClub.isNational ? null : firstClub.id,
                          nationalTeamId: firstClub.isNational ? firstClub.id : null,
                          originalKey: '',
                          isNew: true,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Create Player
                    </button>
                  </div>

                  <div className="divide-y divide-white/5 border border-white/10 rounded-xl overflow-hidden bg-[#0D1218] max-h-[520px] overflow-y-auto">
                    {filteredPlayers.map(({ key, player, clubTeams, nationalTeams }) => {
                      const primaryClub = clubTeams[0] ?? null;
                      const primaryNation = nationalTeams[0] ?? null;
                      const primaryTeam = primaryClub ?? primaryNation;
                      if (!primaryTeam) return null;
                      const teamSummary = [
                        ...clubTeams.map((t) => t.shortName),
                        ...nationalTeams.map((t) => t.shortName),
                      ].join(' · ');
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            setEditingPlayer({
                              player,
                              teamId: primaryTeam.id,
                              clubId: primaryClub?.id ?? null,
                              nationalTeamId: primaryNation?.id ?? null,
                              originalKey: key,
                              isNew: false,
                            })
                          }
                          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.05] text-left transition cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex items-center -space-x-1.5 shrink-0">
                              <TeamCrest team={primaryTeam} size={28} />
                              {primaryClub && primaryNation && (
                                <div className="rounded-full ring-2 ring-[#0D1218]">
                                  <TeamCrest team={primaryNation} size={20} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-white truncate">
                                {player.name}{' '}
                                <span className="text-xs font-normal text-slate-400">#{player.number}</span>
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {teamSummary} · {player.position} · Age {player.age}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums shrink-0">
                            <span className="hidden md:inline text-sky-300">PAC {player.pace}</span>
                            <span className="hidden md:inline text-amber-300">SHO {player.shooting}</span>
                            <span className="hidden md:inline text-emerald-300">PAS {player.passing}</span>
                            <span className="hidden md:inline text-rose-300">DEF {player.defending}</span>
                            <span className="text-sm font-bold text-[#3BE477] w-7 text-right">{player.rating}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'tournaments' && (
                <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">Custom & Modified Tournaments</h3>
                      <p className="text-xs text-slate-400">
                        Add brand-new tournaments or override built-in ones like Champions League or World Cup.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTournament({
                          tournament: createDefaultNewTournament(effectiveTeams[0]?.id ?? 'real_madrid'),
                          isNew: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      New Tournament
                    </button>
                  </div>

                  {selectedPack.tournaments.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-white/10 rounded-xl text-xs text-slate-400">
                      No custom tournaments in this datapack yet. Click <strong>New Tournament</strong> to create one!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedPack.tournaments.map((tr) => (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() => setEditingTournament({ tournament: tr, isNew: false })}
                          className="p-4 rounded-xl bg-[#0E141B] border border-white/10 hover:border-[#1DB954] text-left flex items-center justify-between gap-3 transition cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {tr.imageUrl ? (
                              <img src={tr.imageUrl} alt={tr.title} className="w-16 h-12 rounded-lg object-cover shrink-0" />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                                <Trophy className="w-5 h-5 text-amber-300" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">{tr.title}</div>
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {tr.seasonLabel} · {tr.format.replace('_', ' → ')} ·{' '}
                                {tr.poolMode === 'custom' ? `${tr.teamIds.length} teams` : `All ${tr.poolMode}`}
                              </div>
                              {tr.overridesType && (
                                <div className="text-[10px] font-semibold text-amber-300 mt-0.5">
                                  Overrides {tr.overridesType.replace('_', ' ')}
                                </div>
                              )}
                            </div>
                          </div>
                          <Pencil className="w-4 h-4 text-slate-500 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}

                  {selectedPack.teams.length > 0 && (
                    <div className="pt-2 border-t border-white/5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onCreateOrUpdatePack({
                            ...selectedPack,
                            teams: [],
                            leagues: [],
                            deletedTeamIds: [],
                            tournaments: [],
                            updatedAt: Date.now(),
                          });
                          flash('ok', `Cleared all edits in "${selectedPack.name}".`);
                        }}
                        className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-200 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset pack edits to empty
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Modals */}
      {editingTeam && (
        <DataPackTeamEditor
          team={editingTeam.team}
          allTeams={effectiveTeams}
          availableLeagues={effectiveLeagues}
          isNew={editingTeam.isNew}
          isModifiedBase={Boolean(!editingTeam.isNew && modifiedTeamIds.has(editingTeam.team.id) && getBaseTeamById(editingTeam.team.id))}
          onSave={handleSaveTeam}
          onRevert={() => handleRevertOrDeleteTeam(editingTeam.team.id)}
          onDelete={() => handleRevertOrDeleteTeam(editingTeam.team.id)}
          onClose={() => setEditingTeam(null)}
        />
      )}

      {editingPlayer && (
        <DataPackPlayerEditor
          player={editingPlayer.player}
          currentTeamId={editingPlayer.teamId}
          currentClubId={editingPlayer.clubId}
          currentNationalTeamId={editingPlayer.nationalTeamId}
          allTeams={effectiveTeams}
          isNew={editingPlayer.isNew}
          onSave={() => {}}
          onSaveLinked={handleSaveGlobalPlayer}
          onDelete={handleDeleteGlobalPlayer}
          onClose={() => setEditingPlayer(null)}
        />
      )}

      {editingTournament && (
        <DataPackTournamentEditor
          tournament={editingTournament.tournament}
          allTeams={effectiveTeams}
          isNew={editingTournament.isNew}
          onSave={handleSaveTournament}
          onDelete={() => handleDeleteTournament(editingTournament.tournament.id)}
          onClose={() => setEditingTournament(null)}
        />
      )}
    </div>
  );
};
