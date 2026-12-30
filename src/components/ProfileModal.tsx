import React, { useState } from 'react';
import { X, Trophy, Save, Copy, Check, Crown } from 'lucide-react';
import type { LanguageCode, LifetimeProfile, PublicUserTags } from '../shared/types';
import { TEAMS } from '../shared/teamsData';
import { t } from '../i18n/translations';
import { TeamCrest } from './TeamCrest';
import { PlayerTagBadges } from './PlayerTagBadges';

const AVATAR_COLORS = ['#1DB954', '#2563EB', '#E11D48', '#F59E0B', '#8B5CF6', '#06B6D4'];
const AVATAR_EMOJIS = ['⚽', '🏆', '🔥', '⭐', '⚡', '🧤', '🎯', '🦁'];
const BADGES: Array<{ id: LifetimeProfile['badge']; label: string }> = [
  { id: 'starter', label: 'Starter' },
  { id: 'striker', label: 'Striker' },
  { id: 'playmaker', label: 'Playmaker' },
  { id: 'champion', label: 'Champion' },
  { id: 'founder', label: 'Founder' },
];

interface ProfileModalProps {
  profile: LifetimeProfile;
  lang: LanguageCode;
  uid?: string;
  tags?: PublicUserTags | null;
  isAppOwner?: boolean;
  onOpenTagManager?: () => void;
  onSave: (next: LifetimeProfile) => void;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  lang,
  uid,
  tags,
  isAppOwner,
  onOpenTagManager,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<LifetimeProfile>({ ...profile });
  const [copiedUid, setCopiedUid] = useState(false);
  const preferredTeam = TEAMS.find((tm) => tm.id === draft.preferredTeamId) ?? TEAMS[0];

  const handleCopyUid = () => {
    if (!uid) return;
    navigator.clipboard?.writeText(uid).catch(() => undefined);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 1600);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      displayName: draft.displayName.trim().slice(0, 20) || 'Player',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#11161D] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-white"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0D1218]">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-inner border border-white/15 shrink-0"
              style={{ backgroundColor: draft.avatarColor }}
            >
              {draft.avatarEmoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-lg tracking-tight">{t(lang, 'profile.title')}</h2>
                <PlayerTagBadges tags={tags} size="sm" />
              </div>
              <p className="text-[11px] uppercase tracking-wider text-[#3BE477] font-semibold">
                {BADGES.find((b) => b.id === draft.badge)?.label}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 transition text-white/70 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {(uid || (isAppOwner && onOpenTagManager)) && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              {uid ? (
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-white/45 font-semibold">
                    Player ID (Share with Owner for VIP / Tester)
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="text-xs font-mono text-slate-200 truncate max-w-[260px] sm:max-w-[360px]">
                      {uid}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyUid}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white transition cursor-pointer shrink-0"
                    >
                      {copiedUid ? <Check className="w-3 h-3 text-[#3BE477]" /> : <Copy className="w-3 h-3" />}
                      {copiedUid ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              ) : (
                <div />
              )}
              {isAppOwner && onOpenTagManager && (
                <button
                  type="button"
                  onClick={onOpenTagManager}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-xs font-bold transition cursor-pointer shrink-0"
                >
                  <Crown className="w-3.5 h-3.5" />
                  Manage Tags
                </button>
              )}
            </div>
          )}

          {/* Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-white/70">{t(lang, 'profile.displayName')}</label>
              <input
                type="text"
                maxLength={20}
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-white/70">{t(lang, 'profile.preferredTeam')}</label>
              <div className="flex items-center gap-2.5">
                {preferredTeam && <TeamCrest team={preferredTeam} size={32} />}
                <select
                  value={draft.preferredTeamId}
                  onChange={(e) => setDraft({ ...draft, preferredTeamId: e.target.value })}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-[#0B0F14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                >
                  {TEAMS.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.name} ({tm.rating})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Avatar & Badge */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-white/70">{t(lang, 'profile.avatar')}</label>
            <div className="flex flex-wrap items-center gap-2">
              {AVATAR_COLORS.map((hex) => (
                <button
                  type="button"
                  key={hex}
                  onClick={() => setDraft({ ...draft, avatarColor: hex })}
                  className={`w-8 h-8 rounded-lg transition cursor-pointer ${
                    draft.avatarColor === hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <div className="w-px h-6 bg-white/15 mx-1" />
              {AVATAR_EMOJIS.map((em) => (
                <button
                  type="button"
                  key={em}
                  onClick={() => setDraft({ ...draft, avatarEmoji: em })}
                  className={`w-8 h-8 rounded-lg text-base flex items-center justify-center border transition cursor-pointer ${
                    draft.avatarEmoji === em
                      ? 'bg-white/15 border-[#1DB954]'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/10'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {BADGES.map((b) => (
                <button
                  type="button"
                  key={b.id}
                  onClick={() => setDraft({ ...draft, badge: b.id })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    draft.badge === b.id
                      ? 'bg-[#1DB954]/20 border-[#1DB954] text-[#3BE477]'
                      : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lifetime Stats */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/55">{t(lang, 'profile.stats')}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <StatCard label={t(lang, 'profile.matches')} value={String(profile.matchesPlayed)} />
              <StatCard label={t(lang, 'profile.record')} value={`${profile.wins}/${profile.draws}/${profile.losses}`} />
              <StatCard label={t(lang, 'profile.goals')} value={String(profile.goals)} />
              <StatCard label={t(lang, 'profile.assists')} value={String(profile.assists)} />
              <StatCard label={t(lang, 'profile.penWins')} value={String(profile.penaltiesWon)} />
            </div>
          </div>

          {/* Trophies */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/55 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              {t(lang, 'profile.trophies')} ({profile.trophies.length})
            </h3>
            {profile.trophies.length === 0 ? (
              <p className="text-xs text-white/45 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                {t(lang, 'profile.noTrophies')}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {profile.trophies.map((tr) => (
                  <span
                    key={tr}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-semibold"
                  >
                    <Trophy className="w-3 h-3" />
                    {tr}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-white/10 bg-[#0D1218]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium transition cursor-pointer"
          >
            {t(lang, 'credits.close')}
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1DB954] hover:bg-[#19a64b] text-black font-bold text-sm transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t(lang, 'profile.save')}
          </button>
        </div>
      </form>
    </div>
  );
};

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-center">
      <div className="font-mono font-bold text-lg text-white tabular-nums">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-white/45 mt-0.5">{label}</div>
    </div>
  );
}
