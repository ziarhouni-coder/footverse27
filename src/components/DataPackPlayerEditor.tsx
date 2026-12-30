import React, { useState } from 'react';
import { X, Save, Trash2, ArrowRightLeft } from 'lucide-react';
import { PlayerProfile, Position, Team } from '../shared/types';

interface DataPackPlayerEditorProps {
  player: PlayerProfile;
  currentTeamId: string;
  currentClubId?: string | null;
  currentNationalTeamId?: string | null;
  isLinkedToOtherTeam?: boolean;
  allTeams: Team[];
  isNew?: boolean;
  onSave: (updated: PlayerProfile, targetTeamId: string) => void;
  onSaveLinked?: (
    updated: PlayerProfile,
    targetClubId: string | null,
    targetNationalTeamId: string | null
  ) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const POSITIONS: Position[] = ['GK', 'DEF', 'MID', 'FWD'];

export const DataPackPlayerEditor: React.FC<DataPackPlayerEditorProps> = ({
  player,
  currentTeamId,
  currentClubId,
  currentNationalTeamId,
  isLinkedToOtherTeam,
  allTeams,
  isNew,
  onSave,
  onSaveLinked,
  onDelete,
  onClose,
}) => {
  const [draft, setDraft] = useState<PlayerProfile>({ ...player });
  const [targetTeamId, setTargetTeamId] = useState<string>(currentTeamId);
  const [clubId, setClubId] = useState<string>(currentClubId ?? '');
  const [nationalTeamId, setNationalTeamId] = useState<string>(currentNationalTeamId ?? '');
  const currentTeam = allTeams.find((t) => t.id === currentTeamId);
  const isLinkedMode = Boolean(onSaveLinked);

  const clampStat = (val: string, min = 1, max = 99) => {
    const n = Math.round(Number(val));
    if (Number.isNaN(n)) return min;
    return Math.max(min, Math.min(max, n));
  };

  const handleAutoOverall = () => {
    const { position, pace, shooting, passing, defending } = draft;
    let ovr = (pace + shooting + passing + defending) / 4;
    if (position === 'FWD') ovr = shooting * 0.4 + pace * 0.3 + passing * 0.2 + defending * 0.1;
    else if (position === 'MID') ovr = passing * 0.4 + pace * 0.2 + shooting * 0.2 + defending * 0.2;
    else if (position === 'DEF') ovr = defending * 0.48 + pace * 0.22 + passing * 0.2 + shooting * 0.1;
    else if (position === 'GK') ovr = defending * 0.65 + passing * 0.2 + pace * 0.1 + shooting * 0.05;
    setDraft((prev) => ({ ...prev, rating: Math.max(1, Math.min(99, Math.round(ovr))) }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = draft.name.trim().slice(0, 40) || 'Player';
    const safeShort = draft.shortName.trim().slice(0, 20) || safeName.split(' ').slice(-1)[0] || safeName;
    const cleanPlayer: PlayerProfile = {
      ...draft,
      name: safeName,
      shortName: safeShort,
      number: Math.max(1, Math.min(99, Math.round(Number(draft.number) || 10))),
      age: Math.max(14, Math.min(55, Math.round(Number(draft.age) || 22))),
      valueMillions: Math.max(0, Math.min(500, Number(draft.valueMillions) || 0)),
      nationality: draft.nationality.trim().slice(0, 32) || 'World',
    };
    if (onSaveLinked) {
      onSaveLinked(cleanPlayer, clubId || null, nationalTeamId || null);
    } else {
      onSave(cleanPlayer, targetTeamId);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#11161D] border border-white/15 rounded-2xl shadow-2xl overflow-hidden text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0D1218]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#1DB954]/15 border border-[#1DB954]/40 flex flex-col items-center justify-center leading-none">
              <span className="font-mono font-bold text-base text-[#3BE477] tabular-nums">{draft.rating}</span>
              <span className="text-[9px] font-bold text-slate-300 mt-0.5">{draft.position}</span>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold tracking-tight">
                {isNew ? 'Create Player' : 'Edit Player'}
              </h3>
              <p className="text-xs text-slate-400">#{draft.number} · {draft.shortName || draft.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player editor"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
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
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Short Name (Pitch Label)</label>
              <input
                type="text"
                maxLength={20}
                value={draft.shortName}
                onChange={(e) => setDraft({ ...draft, shortName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Position</label>
              <div className="grid grid-cols-4 gap-1">
                {POSITIONS.map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setDraft({ ...draft, position: pos })}
                    className={`py-2 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                      draft.position === pos
                        ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                        : 'bg-[#0B0F14] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Shirt #</label>
              <input
                type="number"
                min={1}
                max={99}
                value={draft.number}
                onChange={(e) => setDraft({ ...draft, number: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Age</label>
              <input
                type="number"
                min={14}
                max={55}
                value={draft.age}
                onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Value ($M)</label>
              <input
                type="number"
                min={0}
                max={500}
                value={draft.valueMillions}
                onChange={(e) => setDraft({ ...draft, valueMillions: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Nationality</label>
              <input
                type="text"
                maxLength={32}
                value={draft.nationality}
                onChange={(e) => setDraft({ ...draft, nationality: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>
            {isLinkedMode ? (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center gap-1">
                    <ArrowRightLeft className="w-3 h-3 text-[#3BE477]" />
                    Club
                  </label>
                  <select
                    value={clubId}
                    onChange={(e) => setClubId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#1DB954]"
                  >
                    <option value="">None</option>
                    {allTeams
                      .filter((t) => !t.isNational)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    National Team
                  </label>
                  <select
                    value={nationalTeamId}
                    onChange={(e) => setNationalTeamId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#1DB954]"
                  >
                    <option value="">None</option>
                    {allTeams
                      .filter((t) => t.isNational)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center gap-1">
                  <ArrowRightLeft className="w-3 h-3 text-[#3BE477]" />
                  {currentTeam?.isNational ? 'National Team' : 'Club / Transfer To'}
                </label>
                <select
                  value={targetTeamId}
                  onChange={(e) => setTargetTeamId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                >
                  {allTeams
                    .filter((t) => Boolean(t.isNational) === Boolean(currentTeam?.isNational))
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          {((isLinkedMode && clubId && nationalTeamId) || isLinkedToOtherTeam) && (
            <div className="px-3.5 py-2 rounded-lg bg-[#1DB954]/10 border border-[#1DB954]/30 text-[11px] text-[#86efac]">
              Shared player — stat, name, position, and rating edits automatically sync across club and national team squads.
            </div>
          )}

          {/* Attributes */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Attributes (1–99)</span>
              <button
                type="button"
                onClick={handleAutoOverall}
                className="text-[11px] font-semibold text-[#3BE477] hover:underline cursor-pointer"
              >
                Auto-calc Overall
              </button>
            </div>

            <div className="space-y-3">
              {(
                [
                  { key: 'rating', label: 'Overall Rating', accent: 'text-[#3BE477]' },
                  { key: 'pace', label: 'Pace', accent: 'text-sky-300' },
                  { key: 'shooting', label: 'Shooting', accent: 'text-amber-300' },
                  { key: 'passing', label: 'Passing', accent: 'text-emerald-300' },
                  { key: 'defending', label: 'Defending', accent: 'text-rose-300' },
                ] as const
              ).map(({ key, label, accent }) => (
                <div key={key} className="grid grid-cols-[120px_1fr_54px] items-center gap-3">
                  <span className="text-xs text-slate-300 font-medium">{label}</span>
                  <input
                    type="range"
                    min={1}
                    max={99}
                    value={draft[key]}
                    onChange={(e) => setDraft({ ...draft, [key]: clampStat(e.target.value) })}
                    className="accent-[#1DB954] w-full"
                  />
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={draft[key]}
                    onChange={(e) => setDraft({ ...draft, [key]: clampStat(e.target.value) })}
                    className={`px-2 py-1 rounded bg-[#0B0F14] border border-white/15 text-xs font-mono font-bold text-center tabular-nums ${accent}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-white/10 bg-[#0D1218]">
          <div>
            {!isNew && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-200 text-xs font-semibold transition cursor-pointer"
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
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-bold transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Player
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
