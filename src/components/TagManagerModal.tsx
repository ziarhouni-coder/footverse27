import React, { useEffect, useMemo, useState } from 'react';
import { X, Crown, Gem, FlaskConical, RefreshCw, Search, Copy, Check, UserPlus } from 'lucide-react';
import type { PublicUserTags } from '../shared/types';
import { listAllPublicTags, setUserTagsByOwner } from '../lib/firebase';
import { PlayerTagBadges } from './PlayerTagBadges';

interface TagManagerModalProps {
  currentOwnerUid: string;
  onTagsChanged?: (updated: PublicUserTags) => void;
  onClose: () => void;
}

const VALID_UID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export const TagManagerModal: React.FC<TagManagerModalProps> = ({
  currentOwnerUid,
  onTagsChanged,
  onClose,
}) => {
  const [players, setPlayers] = useState<PublicUserTags[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  const [manualUid, setManualUid] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualVip, setManualVip] = useState(true);
  const [manualTester, setManualTester] = useState(false);

  const loadPlayers = async () => {
    setLoading(true);
    setNotice(null);
    try {
      const list = await listAllPublicTags();
      setPlayers(list);
    } catch {
      setNotice({ kind: 'err', text: 'Could not load player tags. Check your connection and try again.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPlayers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...players].sort((a, b) => {
      if (a.isOwner !== b.isOwner) return a.isOwner ? -1 : 1;
      if (a.isVip !== b.isVip) return a.isVip ? -1 : 1;
      if (a.isTester !== b.isTester) return a.isTester ? -1 : 1;
      return a.displayName.localeCompare(b.displayName);
    });
    if (!q) return sorted;
    return sorted.filter(
      (p) => p.displayName.toLowerCase().includes(q) || p.ownerId.toLowerCase().includes(q)
    );
  }, [players, search]);

  const handleToggle = async (player: PublicUserTags, field: 'isVip' | 'isTester') => {
    setBusyUid(player.ownerId);
    setNotice(null);
    const nextFlags = {
      isVip: field === 'isVip' ? !player.isVip : player.isVip,
      isTester: field === 'isTester' ? !player.isTester : player.isTester,
    };
    try {
      const updated = await setUserTagsByOwner(player.ownerId, player.displayName, nextFlags);
      setPlayers((prev) => prev.map((p) => (p.ownerId === updated.ownerId ? updated : p)));
      onTagsChanged?.(updated);
      const label = field === 'isVip' ? 'VIP' : 'Tester';
      const enabled = nextFlags[field];
      setNotice({
        kind: 'ok',
        text: `${enabled ? 'Granted' : 'Removed'} ${label} for ${updated.displayName}.`,
      });
    } catch {
      setNotice({ kind: 'err', text: 'Failed to update tags. Make sure your account email is verified.' });
    } finally {
      setBusyUid(null);
    }
  };

  const handleGrantManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = manualUid.trim();
    if (!VALID_UID_RE.test(uid)) {
      setNotice({ kind: 'err', text: 'Enter a valid Player ID (letters, numbers, - or _).' });
      return;
    }
    const existing = players.find((p) => p.ownerId === uid);
    const name = manualName.trim() || existing?.displayName || 'Player';
    setBusyUid(uid);
    setNotice(null);
    try {
      const updated = await setUserTagsByOwner(uid, name, {
        isVip: manualVip,
        isTester: manualTester,
      });
      setPlayers((prev) => {
        const has = prev.some((p) => p.ownerId === updated.ownerId);
        return has ? prev.map((p) => (p.ownerId === updated.ownerId ? updated : p)) : [updated, ...prev];
      });
      onTagsChanged?.(updated);
      setManualUid('');
      setManualName('');
      setNotice({ kind: 'ok', text: `Saved tags for ${updated.displayName}.` });
    } catch {
      setNotice({ kind: 'err', text: 'Could not save tags for that Player ID.' });
    } finally {
      setBusyUid(null);
    }
  };

  const copyUid = (uid: string) => {
    navigator.clipboard?.writeText(uid).catch(() => undefined);
    setCopiedUid(uid);
    setTimeout(() => setCopiedUid((prev) => (prev === uid ? null : prev)), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#11161D] border border-amber-400/25 rounded-2xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0D1218]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-500/15 border border-amber-400/40">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg tracking-tight">Tag Manager</h2>
              <p className="text-[11px] text-slate-400">
                Owner-only panel to grant or remove <span className="text-fuchsia-300 font-semibold">VIP</span> and{' '}
                <span className="text-sky-300 font-semibold">Tester</span> tags
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadPlayers()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-200 transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tag manager"
              className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 transition text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {notice && (
            <div
              className={`px-3.5 py-2.5 rounded-xl text-xs border ${
                notice.kind === 'ok'
                  ? 'bg-[#1DB954]/15 border-[#1DB954]/40 text-[#86efac]'
                  : 'bg-red-500/15 border-red-500/40 text-red-200'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Grant by UID */}
          <form onSubmit={handleGrantManual} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <UserPlus className="w-3.5 h-3.5 text-amber-300" />
              Grant Tags by Player ID
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] gap-2.5">
              <input
                type="text"
                value={manualUid}
                onChange={(e) => setManualUid(e.target.value)}
                placeholder="Paste friend's Player ID (from their Profile)"
                className="px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                maxLength={30}
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Display name (optional)"
                className="px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={manualVip}
                    onChange={(e) => setManualVip(e.target.checked)}
                    className="accent-fuchsia-500"
                  />
                  <Gem className="w-3.5 h-3.5 text-fuchsia-300" />
                  <span className="font-semibold text-fuchsia-200">VIP</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={manualTester}
                    onChange={(e) => setManualTester(e.target.checked)}
                    className="accent-sky-400"
                  />
                  <FlaskConical className="w-3.5 h-3.5 text-sky-300" />
                  <span className="font-semibold text-sky-200">Tester</span>
                </label>
              </div>
              <button
                type="submit"
                disabled={busyUid !== null}
                className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#1F1400] text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                Save Tags
              </button>
            </div>
          </form>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search players by name or Player ID..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Registered Players List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-500 font-semibold px-1">
              <span>Players ({filtered.length})</span>
              <span>Toggle Tags</span>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading players…</div>
            ) : filtered.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-white/10 rounded-xl">
                No matching players found yet.
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((p) => {
                  const isSelf = p.ownerId === currentOwnerUid;
                  const busy = busyUid === p.ownerId;
                  return (
                    <div
                      key={p.ownerId}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-[#0D1218] border border-white/10"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-white truncate">
                            {p.displayName} {isSelf ? '(You)' : ''}
                          </span>
                          <PlayerTagBadges tags={p} />
                        </div>
                        <button
                          type="button"
                          onClick={() => copyUid(p.ownerId)}
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 hover:text-slate-200 cursor-pointer"
                          title="Copy Player ID"
                        >
                          <span>{p.ownerId}</span>
                          {copiedUid === p.ownerId ? (
                            <Check className="w-3 h-3 text-[#3BE477]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggle(p, 'isVip')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                            p.isVip
                              ? 'bg-fuchsia-500/25 border-fuchsia-400/60 text-fuchsia-200'
                              : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:border-white/25'
                          }`}
                        >
                          <Gem className="w-3.5 h-3.5" />
                          VIP
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggle(p, 'isTester')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                            p.isTester
                              ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                              : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:border-white/25'
                          }`}
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          Tester
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-white/10 bg-[#0D1218]">
          <span className="text-[11px] text-slate-500">
            Owner tag is permanently locked to the game creator account.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
