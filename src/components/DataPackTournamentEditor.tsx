import React, { useRef, useState } from 'react';
import { X, Save, Trash2, Check, Upload, Trophy, Search } from 'lucide-react';
import {
  BotDifficulty,
  CustomTournamentDef,
  StadiumId,
  Team,
  TournamentFormat,
  TournamentType,
} from '../shared/types';
import { compressImageFileToDataUrl } from '../game/datapacks';
import { TeamCrest } from './TeamCrest';

interface DataPackTournamentEditorProps {
  tournament: CustomTournamentDef;
  allTeams: Team[];
  isNew?: boolean;
  onSave: (updated: CustomTournamentDef) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const PRESET_OVERRIDES: Array<{ value: '' | TournamentType; label: string }> = [
  { value: '', label: 'New Standalone Tournament Card' },
  { value: 'champions_league', label: 'Override: UEFA Champions League' },
  { value: 'world_cup', label: 'Override: FIFA World Cup 2026' },
  { value: 'league', label: 'Override: League' },
  { value: 'custom_cup', label: 'Override: Custom Tournament' },
];

export const DataPackTournamentEditor: React.FC<DataPackTournamentEditorProps> = ({
  tournament,
  allTeams,
  isNew,
  onSave,
  onDelete,
  onClose,
}) => {
  const [draft, setDraft] = useState<CustomTournamentDef>(() => JSON.parse(JSON.stringify(tournament)) as CustomTournamentDef);
  const [teamSearch, setTeamSearch] = useState('');
  const [imgError, setImgError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const visibleTeams = allTeams.filter((t) => {
    if (draft.poolMode === 'clubs' && t.isNational) return false;
    if (draft.poolMode === 'national' && !t.isNational) return false;
    const q = teamSearch.trim().toLowerCase();
    if (!q) return true;
    return t.name.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q) || t.country.toLowerCase().includes(q);
  });

  const toggleTeam = (id: string) => {
    setDraft((prev) => {
      const has = prev.teamIds.includes(id);
      const next = has ? prev.teamIds.filter((x) => x !== id) : [...prev.teamIds, id];
      return { ...prev, teamIds: next };
    });
  };

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImgError('');
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 480, false);
      setDraft((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Failed to load banner image.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackDefault = draft.teamIds[0] || allTeams[0]?.id || 'real_madrid';
    onSave({
      ...draft,
      title: draft.title.trim().slice(0, 44) || 'Custom Tournament',
      subtitle: draft.subtitle.trim().slice(0, 90) || 'Custom tournament from datapack',
      seasonLabel: draft.seasonLabel.trim().slice(0, 16) || '2026/27',
      defaultTeamId: allTeams.some((t) => t.id === draft.defaultTeamId) ? draft.defaultTeamId : fallbackDefault,
      timeLimitSeconds: Math.max(60, Math.min(600, Math.round(Number(draft.timeLimitSeconds) || 180))),
      scoreLimit: Math.max(0, Math.min(20, Math.round(Number(draft.scoreLimit) || 0))),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#11161D] border border-white/15 rounded-2xl shadow-2xl overflow-hidden text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0D1218]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight">
                {isNew ? 'Create Tournament' : 'Edit Tournament'}
              </h2>
              <p className="text-xs text-slate-400">Appears directly inside Tournament Mode when this datapack is enabled.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tournament editor"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Tournament Name</label>
              <input
                type="text"
                maxLength={44}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Season Label</label>
              <input
                type="text"
                maxLength={16}
                value={draft.seasonLabel}
                onChange={(e) => setDraft({ ...draft, seasonLabel: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Subtitle / Description</label>
              <input
                type="text"
                maxLength={90}
                value={draft.subtitle}
                onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Tournament Slot</label>
              <select
                value={draft.overridesType ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    overridesType: (e.target.value || undefined) as TournamentType | undefined,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
              >
                {PRESET_OVERRIDES.map((o) => (
                  <option key={o.value || 'new'} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Rules */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Format</label>
              <select
                value={draft.format}
                onChange={(e) => setDraft({ ...draft, format: e.target.value as TournamentFormat })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white"
              >
                <option value="league">League Table (No KO)</option>
                <option value="bracket">Bracket KO</option>
                <option value="groups_knockout">Groups → KO</option>
                <option value="league_knockout">League → KO</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Pitch / Size</label>
              <select
                value={draft.stadiumId}
                onChange={(e) => setDraft({ ...draft, stadiumId: e.target.value as StadiumId })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white"
              >
                <option value="world_cup">World Cup (4v4)</option>
                <option value="big">Big (4v4)</option>
                <option value="grand">Grand (5v5)</option>
                <option value="classic">Classic (2v2)</option>
                <option value="rounded">Rounded (2v2)</option>
                <option value="futsal">Futsal (1v1)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Difficulty</label>
              <select
                value={draft.difficulty}
                onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as BotDifficulty })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white"
              >
                <option value="amateur">Amateur</option>
                <option value="pro">Pro</option>
                <option value="world_class">World Class</option>
                <option value="legendary">Legendary</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Match Sec</label>
              <input
                type="number"
                min={60}
                max={600}
                value={draft.timeLimitSeconds}
                onChange={(e) => setDraft({ ...draft, timeLimitSeconds: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Score Cap (0=Off)</label>
              <input
                type="number"
                min={0}
                max={20}
                value={draft.scoreLimit}
                onChange={(e) => setDraft({ ...draft, scoreLimit: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs font-mono text-white"
              />
            </div>
          </div>

          {/* Optional Banner Image */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {draft.imageUrl ? (
                <img src={draft.imageUrl} alt="Banner preview" className="w-24 h-14 object-cover rounded-lg border border-white/10" />
              ) : (
                <div className="w-24 h-14 rounded-lg bg-[#0B0F14] border border-dashed border-white/15 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-slate-600" />
                </div>
              )}
              <div>
                <div className="text-xs font-bold text-white">Tournament Card Banner (Optional)</div>
                <div className="text-[11px] text-slate-400">Upload a cover image or leave blank for the trophy icon.</div>
                {imgError && <div className="text-[11px] text-rose-300 mt-1">{imgError}</div>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadBanner}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Banner
              </button>
              {draft.imageUrl && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, imageUrl: undefined })}
                  className="px-3 py-2 rounded-lg bg-red-500/15 text-red-200 text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Team Pool */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-200">Team Pool</div>
                <div className="text-[11px] text-slate-400">Pick which clubs or nations enter this tournament (unlimited).</div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['custom', 'clubs', 'national', 'all'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDraft({ ...draft, poolMode: mode })}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize border cursor-pointer ${
                      draft.poolMode === mode
                        ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                        : 'bg-[#0B0F14] border-white/10 text-slate-300'
                    }`}
                  >
                    {mode === 'custom' ? `Custom (${draft.teamIds.length})` : mode === 'national' ? 'All Nations' : mode === 'clubs' ? 'All Clubs' : 'All Teams'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Default Selected Team</label>
              <select
                value={draft.defaultTeamId}
                onChange={(e) => setDraft({ ...draft, defaultTeamId: e.target.value })}
                className="w-full sm:w-72 px-3 py-1.5 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white"
              >
                {allTeams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} {t.isNational ? '(Nation)' : ''}</option>
                ))}
              </select>
            </div>

            {draft.poolMode === 'custom' && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={teamSearch}
                      onChange={(e) => setTeamSearch(e.target.value)}
                      placeholder="Filter teams..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, teamIds: allTeams.map((t) => t.id) })}
                    className="px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, teamIds: allTeams.filter((t) => !t.isNational).map((t) => t.id) })}
                    className="px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-300 cursor-pointer"
                  >
                    Clubs
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, teamIds: allTeams.filter((t) => t.isNational).map((t) => t.id) })}
                    className="px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-300 cursor-pointer"
                  >
                    Nations
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, teamIds: [] })}
                    className="px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-400 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 max-h-56 overflow-y-auto pr-1">
                  {visibleTeams.map((tm) => {
                    const picked = draft.teamIds.includes(tm.id);
                    return (
                      <button
                        key={tm.id}
                        type="button"
                        onClick={() => toggleTeam(tm.id)}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left text-xs transition cursor-pointer ${
                          picked
                            ? 'bg-[#1DB954]/15 border-[#1DB954]/60 text-white'
                            : 'bg-[#0B0F14] border-white/5 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <TeamCrest team={tm} size={18} />
                        <span className="truncate flex-1">{tm.shortName}</span>
                        {picked && <Check className="w-3 h-3 text-[#1DB954] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-white/10 bg-[#0D1218]">
          <div>
            {!isNew && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-200 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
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
              Save Tournament
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
