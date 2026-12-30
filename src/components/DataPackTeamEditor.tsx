import React, { useRef, useState } from 'react';
import { X, Save, Upload, Link2, Trash2, Plus, Calculator, RotateCcw, Image as ImageIcon } from 'lucide-react';
import { CrestConfig, KitColors, KitPattern, League, PlayerProfile, Team } from '../shared/types';
import {
  compressImageFileToDataUrl,
  createDefaultNewPlayer,
  recalcTeamRatingsFromSquad,
  slugifyId,
} from '../game/datapacks';
import { KitDiscPreview, TeamCrest } from './TeamCrest';
import { DataPackPlayerEditor } from './DataPackPlayerEditor';

interface DataPackTeamEditorProps {
  team: Team;
  allTeams: Team[];
  availableLeagues: League[];
  isNew?: boolean;
  isModifiedBase?: boolean;
  onSave: (updated: Team, newLeague?: League, transferredOut?: Array<{ player: PlayerProfile; toTeamId: string }>) => void;
  onRevert?: () => void;
  onDelete?: () => void;
  onClose: () => void;
}

const CREST_SHAPES: CrestConfig['shape'][] = ['shield', 'circle', 'diamond', 'hexagon', 'banner'];
const CREST_PATTERNS: CrestConfig['pattern'][] = ['solid', 'stripes', 'halves', 'quarters', 'sash', 'band'];
const KIT_PATTERNS: KitPattern[] = ['solid', 'stripes', 'hoops', 'sash', 'halves', 'cross'];

export const DataPackTeamEditor: React.FC<DataPackTeamEditorProps> = ({
  team,
  allTeams,
  availableLeagues,
  isNew,
  isModifiedBase,
  onSave,
  onRevert,
  onDelete,
  onClose,
}) => {
  const [draft, setDraft] = useState<Team>(() => JSON.parse(JSON.stringify(team)) as Team);
  const [tab, setTab] = useState<'info' | 'logo' | 'kits' | 'squad'>('info');
  const [logoUrlInput, setLogoUrlInput] = useState(team.crest.imageUrl?.startsWith('data:') ? '' : team.crest.imageUrl ?? '');
  const [logoError, setLogoError] = useState('');
  const [editingPlayer, setEditingPlayer] = useState<{ player: PlayerProfile; isNew: boolean } | null>(null);
  const [transfers, setTransfers] = useState<Array<{ player: PlayerProfile; toTeamId: string }>>([]);
  const [showNewLeague, setShowNewLeague] = useState(false);
  const [newLeagueName, setNewLeagueName] = useState('');
  const [newLeagueCountry, setNewLeagueCountry] = useState('');
  const [createdLeague, setCreatedLeague] = useState<League | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const leaguesWithNew = createdLeague
    ? [...availableLeagues.filter((l) => l.id !== createdLeague.id), createdLeague]
    : availableLeagues;

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError('');
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 160, true);
      setDraft((prev) => ({ ...prev, crest: { ...prev.crest, imageUrl: dataUrl } }));
      setLogoUrlInput('');
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Failed to load image.');
    }
  };

  const handleApplyLogoUrl = () => {
    const clean = logoUrlInput.trim();
    if (!clean) return;
    if (!clean.startsWith('https://') && !clean.startsWith('http://') && !clean.startsWith('data:image/')) {
      setLogoError('Enter a valid https:// image URL or upload a file.');
      return;
    }
    setLogoError('');
    setDraft((prev) => ({ ...prev, crest: { ...prev.crest, imageUrl: clean } }));
  };

  const handleCreateLeague = () => {
    const name = newLeagueName.trim().slice(0, 32);
    if (!name) return;
    const id = `lg_${slugifyId(name, 'custom')}`;
    const lg: League = {
      id,
      name,
      shortName: name.slice(0, 6).toUpperCase(),
      country: newLeagueCountry.trim().slice(0, 24) || 'World',
      season: '2026/27',
      accent: '#1DB954',
      description: 'Custom league added via datapack.',
    };
    setCreatedLeague(lg);
    setDraft((prev) => ({ ...prev, leagueId: lg.id, isNational: false }));
    setShowNewLeague(false);
    setNewLeagueName('');
    setNewLeagueCountry('');
  };

  const handleSavePlayer = (updated: PlayerProfile, targetTeamId: string) => {
    if (targetTeamId !== draft.id) {
      setDraft((prev) => ({ ...prev, squad: prev.squad.filter((p) => p.id !== updated.id) }));
      setTransfers((prev) => [...prev, { player: updated, toTeamId: targetTeamId }]);
    } else {
      setDraft((prev) => {
        const exists = prev.squad.some((p) => p.id === updated.id);
        const nextSquad = exists
          ? prev.squad.map((p) => (p.id === updated.id ? updated : p))
          : [...prev.squad, updated];
        return { ...prev, squad: nextSquad };
      });
    }
    setEditingPlayer(null);
  };

  const handleDeletePlayer = (playerId: string) => {
    setDraft((prev) => ({ ...prev, squad: prev.squad.filter((p) => p.id !== playerId) }));
    setEditingPlayer(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = draft.name.trim().slice(0, 40) || 'Custom Team';
    const safeShort = draft.shortName.trim().slice(0, 20) || safeName.slice(0, 14);
    const safeCode = draft.code.trim().toUpperCase().slice(0, 4) || safeShort.slice(0, 3).toUpperCase();
    onSave(
      {
        ...draft,
        name: safeName,
        shortName: safeShort,
        code: safeCode,
        leagueId: draft.isNational ? 'national' : draft.leagueId,
        rating: Math.max(1, Math.min(99, Math.round(Number(draft.rating) || 75))),
        attack: Math.max(1, Math.min(99, Math.round(Number(draft.attack) || 75))),
        midfield: Math.max(1, Math.min(99, Math.round(Number(draft.midfield) || 75))),
        defense: Math.max(1, Math.min(99, Math.round(Number(draft.defense) || 75))),
        budgetMillions: Math.max(0, Math.min(1000, Number(draft.budgetMillions) || 0)),
        crest: {
          ...draft.crest,
          monogram: draft.crest.monogram.trim().toUpperCase().slice(0, 4) || safeCode.slice(0, 3),
        },
      },
      createdLeague,
      transfers
    );
  };

  const updateKit = (which: 'homeKit' | 'awayKit', patch: Partial<KitColors>) => {
    setDraft((prev) => ({ ...prev, [which]: { ...prev[which], ...patch } }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#11161D] border border-white/15 rounded-2xl shadow-2xl overflow-hidden text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0D1218]">
          <div className="flex items-center gap-3 min-w-0">
            <TeamCrest team={draft} size={44} />
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold tracking-tight truncate">
                {isNew ? (draft.isNational ? 'Create National Team' : 'Create Club') : draft.name}
              </h2>
              <p className="text-xs text-slate-400">
                {draft.isNational ? 'National Team' : 'Club'} · {draft.rating} OVR · {draft.squad.length} players
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team editor"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 py-2.5 border-b border-white/10 bg-[#0D1218]/60 overflow-x-auto shrink-0">
          {(
            [
              { id: 'info', label: 'Info & Ratings' },
              { id: 'logo', label: 'Logo & Crest' },
              { id: 'kits', label: 'Home & Away Kits' },
              { id: 'squad', label: `Squad (${draft.squad.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'bg-[#1DB954] text-[#052E16]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'info' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Short Name</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={draft.shortName}
                    onChange={(e) => setDraft({ ...draft, shortName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Code (3–4)</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={draft.code}
                    onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm font-mono uppercase text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Type</label>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, isNational: false, leagueId: draft.leagueId === 'national' ? 'premier_league' : draft.leagueId })}
                      className={`py-2 rounded-md text-xs font-bold border cursor-pointer ${!draft.isNational ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]' : 'bg-[#0B0F14] border-white/10 text-slate-400'}`}
                    >
                      Club
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, isNational: true, leagueId: 'national' })}
                      className={`py-2 rounded-md text-xs font-bold border cursor-pointer ${draft.isNational ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]' : 'bg-[#0B0F14] border-white/10 text-slate-400'}`}
                    >
                      Nation
                    </button>
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-400">League</label>
                    {!draft.isNational && (
                      <button
                        type="button"
                        onClick={() => setShowNewLeague((v) => !v)}
                        className="text-[10px] font-semibold text-[#3BE477] hover:underline cursor-pointer"
                      >
                        + New League
                      </button>
                    )}
                  </div>
                  <select
                    disabled={draft.isNational}
                    value={draft.isNational ? 'national' : draft.leagueId}
                    onChange={(e) => setDraft({ ...draft, leagueId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white disabled:opacity-50 focus:outline-none focus:border-[#1DB954]"
                  >
                    {leaguesWithNew.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {showNewLeague && (
                <div className="p-3.5 rounded-xl bg-[#1DB954]/10 border border-[#1DB954]/30 flex flex-wrap items-end gap-2.5">
                  <div className="flex-1 min-w-[160px]">
                    <label className="block text-[10px] font-semibold text-[#86efac] mb-1">New League Name</label>
                    <input
                      type="text"
                      value={newLeagueName}
                      onChange={(e) => setNewLeagueName(e.target.value)}
                      placeholder="e.g. MLS"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div className="flex-1 min-w-[140px]">
                    <label className="block text-[10px] font-semibold text-[#86efac] mb-1">Country</label>
                    <input
                      type="text"
                      value={newLeagueCountry}
                      onChange={(e) => setNewLeagueCountry(e.target.value)}
                      placeholder="e.g. USA"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateLeague}
                    className="px-3.5 py-1.5 rounded-lg bg-[#1DB954] text-[#052E16] text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Country</label>
                  <input
                    type="text"
                    maxLength={30}
                    value={draft.country}
                    onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Stadium</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={draft.stadium}
                    onChange={(e) => setDraft({ ...draft, stadium: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Manager</label>
                  <input
                    type="text"
                    maxLength={36}
                    value={draft.manager}
                    onChange={(e) => setDraft({ ...draft, manager: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Team Ratings</span>
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => recalcTeamRatingsFromSquad(prev))}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3BE477] hover:underline cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    Auto-calc from Squad
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {(
                    [
                      { key: 'rating', label: 'Overall' },
                      { key: 'attack', label: 'Attack' },
                      { key: 'midfield', label: 'Midfield' },
                      { key: 'defense', label: 'Defense' },
                    ] as const
                  ).map(({ key, label }) => (
                    <div key={key}>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">{label}</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={draft[key]}
                        onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm font-mono font-bold text-white focus:outline-none focus:border-[#1DB954]"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Budget ($M)</label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={draft.budgetMillions}
                      onChange={(e) => setDraft({ ...draft, budgetMillions: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-[#1DB954]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'logo' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5 items-start">
                {/* Live preview */}
                <div className="p-5 rounded-xl bg-[#0B0F14] border border-white/10 flex flex-col items-center gap-3">
                  <TeamCrest team={draft} size={110} />
                  <span className="text-xs font-semibold text-slate-300">
                    {draft.crest.imageUrl ? 'Custom Logo Image' : 'Vector Crest'}
                  </span>
                  {draft.crest.imageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, crest: { ...prev.crest, imageUrl: undefined } }));
                        setLogoUrlInput('');
                      }}
                      className="text-[11px] font-semibold text-rose-300 hover:underline cursor-pointer"
                    >
                      Remove Custom Logo
                    </button>
                  )}
                </div>

                {/* Upload / URL */}
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
                      <ImageIcon className="w-4 h-4 text-[#3BE477]" />
                      Upload Custom Club Logo
                    </div>
                    <p className="text-xs text-slate-400">
                      Upload any PNG, JPG, WebP, or SVG logo. Transparent PNG/WebP logos are automatically resized to stay fast and crisp everywhere in the game.
                    </p>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleUploadLogo}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold transition cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        Upload Logo File
                      </button>
                    </div>
                    <div className="pt-2 border-t border-white/10">
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
                        <Link2 className="w-3.5 h-3.5" />
                        Or Paste Image URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={logoUrlInput}
                          onChange={(e) => setLogoUrlInput(e.target.value)}
                          placeholder="https://example.com/club-logo.png"
                          className="flex-1 px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#1DB954]"
                        />
                        <button
                          type="button"
                          onClick={handleApplyLogoUrl}
                          className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                    {logoError && <p className="text-xs text-rose-300">{logoError}</p>}
                  </div>

                  {/* Vector Crest Designer */}
                  <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Vector Crest Designer (Fallback / Default)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Shape</label>
                        <select
                          value={draft.crest.shape}
                          onChange={(e) => setDraft({ ...draft, crest: { ...draft.crest, shape: e.target.value as CrestConfig['shape'] } })}
                          className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white capitalize"
                        >
                          {CREST_SHAPES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Pattern</label>
                        <select
                          value={draft.crest.pattern}
                          onChange={(e) => setDraft({ ...draft, crest: { ...draft.crest, pattern: e.target.value as CrestConfig['pattern'] } })}
                          className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white capitalize"
                        >
                          {CREST_PATTERNS.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Monogram</label>
                        <input
                          type="text"
                          maxLength={4}
                          value={draft.crest.monogram}
                          onChange={(e) => setDraft({ ...draft, crest: { ...draft.crest, monogram: e.target.value.toUpperCase() } })}
                          className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs font-mono uppercase text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <ColorField label="Primary" value={draft.crest.primary} onChange={(v) => setDraft({ ...draft, crest: { ...draft.crest, primary: v } })} />
                      <ColorField label="Secondary" value={draft.crest.secondary} onChange={(v) => setDraft({ ...draft, crest: { ...draft.crest, secondary: v } })} />
                      <ColorField label="Border / Accent" value={draft.crest.accent} onChange={(v) => setDraft({ ...draft, crest: { ...draft.crest, accent: v } })} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'kits' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(['homeKit', 'awayKit'] as const).map((which) => {
                const kit = draft[which];
                return (
                  <div key={which} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-xl font-bold">
                        {which === 'homeKit' ? 'Home Kit' : 'Away Kit'}
                      </h4>
                      <div className="flex items-center gap-2">
                        <KitDiscPreview kit={kit} number={10} size={42} />
                        <KitDiscPreview kit={kit} number={1} size={32} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">Pattern</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {KIT_PATTERNS.map((pat) => (
                          <button
                            key={pat}
                            type="button"
                            onClick={() => updateKit(which, { pattern: pat })}
                            className={`py-1.5 rounded-md text-xs font-semibold capitalize border cursor-pointer ${
                              kit.pattern === pat
                                ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                                : 'bg-[#0B0F14] border-white/10 text-slate-300'
                            }`}
                          >
                            {pat}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <ColorField label="Primary" value={kit.primary} onChange={(v) => updateKit(which, { primary: v })} />
                      <ColorField label="Secondary" value={kit.secondary} onChange={(v) => updateKit(which, { secondary: v })} />
                      <ColorField label="Number Text" value={kit.text} onChange={(v) => updateKit(which, { text: v })} />
                      <ColorField label="Outline Border" value={kit.border} onChange={(v) => updateKit(which, { border: v })} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'squad' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-400">
                  Click any player to modify name, stats, number, position, age, value, nationality, or transfer them.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setEditingPlayer({
                      player: createDefaultNewPlayer(draft.id, draft.squad),
                      isNew: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Player
                </button>
              </div>

              {transfers.length > 0 && (
                <div className="px-3.5 py-2 rounded-lg bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200">
                  {transfers.length} player transfer(s) will be applied when you click <strong>Save Team</strong>.
                </div>
              )}

              <div className="divide-y divide-white/5 border border-white/10 rounded-xl overflow-hidden bg-[#0D1218]">
                {draft.squad.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No players in this squad yet. Click <strong>Add Player</strong> above.
                  </div>
                ) : (
                  draft.squad
                    .slice()
                    .sort((a, b) => b.rating - a.rating)
                    .map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => setEditingPlayer({ player: pl, isNew: false })}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.05] text-left transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs text-slate-500 w-6 text-center">{pl.number}</span>
                          <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] font-bold text-slate-300 w-9 text-center">
                            {pl.position}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">{pl.name}</div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {pl.nationality} · Age {pl.age} · ${pl.valueMillions}M
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums shrink-0">
                          <span className="hidden sm:inline text-sky-300">PAC {pl.pace}</span>
                          <span className="hidden sm:inline text-amber-300">SHO {pl.shooting}</span>
                          <span className="hidden sm:inline text-emerald-300">PAS {pl.passing}</span>
                          <span className="hidden sm:inline text-rose-300">DEF {pl.defending}</span>
                          <span className="text-sm font-bold text-[#3BE477] w-7 text-right">{pl.rating}</span>
                        </div>
                      </button>
                    ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-t border-white/10 bg-[#0D1218]">
          <div className="flex items-center gap-2">
            {isModifiedBase && onRevert && (
              <button
                type="button"
                onClick={onRevert}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Revert to Default
              </button>
            )}
            {!isNew && !isModifiedBase && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-200 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Team
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Team
            </button>
          </div>
        </div>
      </form>

      {editingPlayer && (
        <DataPackPlayerEditor
          player={editingPlayer.player}
          currentTeamId={draft.id}
          isLinkedToOtherTeam={allTeams.some(
            (t) => t.id !== draft.id && t.squad.some((p) => p.id === editingPlayer.player.id)
          )}
          allTeams={allTeams.some((t) => t.id === draft.id) ? allTeams : [...allTeams, draft]}
          isNew={editingPlayer.isNew}
          onSave={handleSavePlayer}
          onDelete={() => handleDeletePlayer(editingPlayer.player.id)}
          onClose={() => setEditingPlayer(null)}
        />
      )}
    </div>
  );
};

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div>
      <label className="block text-[10px] font-semibold text-slate-400 mb-1">{label}</label>
      <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-[#0B0F14] border border-white/15">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#1DB954'}
          onChange={(e) => onChange(e.target.value)}
          className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={7}
          className="w-full bg-transparent text-xs font-mono text-white outline-none uppercase"
        />
      </div>
    </div>
  );
}
