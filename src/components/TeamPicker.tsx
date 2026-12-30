import React, { useMemo, useState } from 'react';
import { X, Users } from 'lucide-react';
import { Team } from '../shared/types';
import { LEAGUES, TEAMS } from '../shared/teamsData';
import { KitDiscPreview, TeamCrest } from './TeamCrest';

interface TeamPickerModalProps {
  title: string;
  selectedId: string;
  filterMode?: 'all' | 'clubs' | 'national';
  allowedLeagueId?: string;
  onSelect: (teamId: string) => void;
  onClose: () => void;
}

export const TeamPickerModal: React.FC<TeamPickerModalProps> = ({
  title,
  selectedId,
  filterMode = 'all',
  allowedLeagueId,
  onSelect,
  onClose,
}) => {
  const [leagueFilter, setLeagueFilter] = useState<string>(
    allowedLeagueId ? allowedLeagueId : filterMode === 'national' ? 'national' : 'all'
  );
  const [inspectedTeamId, setInspectedTeamId] = useState<string>(selectedId);

  const visibleTeams = useMemo(() => {
    let base = TEAMS;
    if (allowedLeagueId) {
      return base.filter((t) => t.leagueId === allowedLeagueId);
    }
    if (filterMode === 'clubs') base = base.filter((t) => !t.isNational);
    if (filterMode === 'national') base = base.filter((t) => t.isNational);
    if (leagueFilter !== 'all') {
      base = base.filter((t) => t.leagueId === leagueFilter);
    }
    return base;
  }, [allowedLeagueId, leagueFilter, filterMode]);

  const inspectedTeam: Team = visibleTeams.find((t) => t.id === inspectedTeamId) ?? visibleTeams[0] ?? TEAMS[0];

  const tabs = useMemo(() => {
    if (allowedLeagueId) {
      const lg = LEAGUES.find((l) => l.id === allowedLeagueId);
      return [{ id: allowedLeagueId, label: lg ? lg.name : 'League' }];
    }
    if (filterMode === 'national') {
      return [{ id: 'national', label: 'National Teams' }];
    }
    const list = [{ id: 'all', label: 'All' }];
    for (const l of LEAGUES) {
      if (filterMode === 'clubs' && l.id === 'national') continue;
      list.push({ id: l.id, label: l.id === 'national' ? 'Nations' : l.name.replace(' EA Sports', '').replace(' McDonald’s', '') });
    }
    return list;
  }, [allowedLeagueId, filterMode]);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[88vh] bg-[#141B23] border border-white/10 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <h3 className="font-display text-2xl font-bold tracking-tight text-white">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close team picker"
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* League Filter Tabs */}
        {tabs.length > 1 && (
          <div className="flex items-center gap-1 px-6 py-3 border-b border-white/10 overflow-x-auto shrink-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setLeagueFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  leagueFilter === tab.id
                    ? 'bg-[#1DB954] text-[#052E16]'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Body Split: Grid + Squad Inspector */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_320px] overflow-hidden">
          <div className="overflow-y-auto p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {visibleTeams.map((team) => {
                const isInspected = team.id === inspectedTeam.id;
                const isCurrent = team.id === selectedId;
                return (
                  <button
                    key={team.id}
                    onClick={() => setInspectedTeamId(team.id)}
                    onDoubleClick={() => {
                      onSelect(team.id);
                      onClose();
                    }}
                    className={`flex items-center gap-3 p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      isInspected
                        ? 'bg-[#1C2530] border-[#1DB954]'
                        : isCurrent
                          ? 'bg-[#1A232D] border-white/25'
                          : 'bg-[#10161D] border-white/5 hover:border-white/15 hover:bg-[#17202A]'
                    }`}
                  >
                    <TeamCrest team={team} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-white truncate">{team.shortName}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 tabular-nums">
                        <span>{team.rating} OVR</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{team.country}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Squad Inspector Side Panel */}
          <div className="hidden lg:flex flex-col border-l border-white/10 bg-[#10161D] overflow-hidden">
            <div className="p-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <TeamCrest team={inspectedTeam} size={48} />
                <div className="min-w-0">
                  <div className="font-display text-2xl font-bold text-white leading-tight truncate">
                    {inspectedTeam.name}
                  </div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">
                    {inspectedTeam.manager} · {inspectedTeam.stadium}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                <RatingBox label="OVR" value={inspectedTeam.rating} accent />
                <RatingBox label="ATT" value={inspectedTeam.attack} />
                <RatingBox label="MID" value={inspectedTeam.midfield} />
                <RatingBox label="DEF" value={inspectedTeam.defense} />
              </div>

              <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <KitDiscPreview kit={inspectedTeam.homeKit} number={10} size={24} />
                  <span>Home</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <KitDiscPreview kit={inspectedTeam.awayKit} number={10} size={24} />
                  <span>Away</span>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mb-2">
                <Users className="w-3.5 h-3.5" />
                <span>2026/27 Squad ({inspectedTeam.squad.length})</span>
              </div>
              <div className="divide-y divide-white/5">
                {inspectedTeam.squad
                  .slice()
                  .sort((a, b) => b.rating - a.rating)
                  .map((pl) => (
                    <div key={pl.id} className="flex items-center justify-between py-2 text-xs">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="font-mono tabular-nums text-slate-500 w-5">{pl.number}</span>
                        <span className="text-slate-200 truncate">{pl.shortName}</span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                        <span className="text-slate-500 text-[11px]">{pl.position}</span>
                        <span className="text-white font-semibold w-5 text-right">{pl.rating}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="p-4 border-t border-white/10">
              <button
                onClick={() => {
                  onSelect(inspectedTeam.id);
                  onClose();
                }}
                className="w-full py-2.5 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                Select {inspectedTeam.shortName}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile select bar */}
        <div className="lg:hidden flex items-center justify-between gap-3 px-4 py-3 border-t border-white/10 bg-[#10161D] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamCrest team={inspectedTeam} size={30} />
            <span className="text-sm font-semibold text-white truncate">{inspectedTeam.shortName}</span>
          </div>
          <button
            onClick={() => {
              onSelect(inspectedTeam.id);
              onClose();
            }}
            className="py-2 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-semibold text-sm rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Select Team
          </button>
        </div>
      </div>
    </div>
  );
};

const RatingBox: React.FC<{ label: string; value: number; accent?: boolean }> = ({ label, value, accent }) => (
  <div className="py-2 rounded-md bg-white/[0.04]">
    <div className={`font-display text-xl font-bold tabular-nums leading-none ${accent ? 'text-[#1DB954]' : 'text-white'}`}>
      {value}
    </div>
    <div className="text-[11px] text-slate-500 mt-1">{label}</div>
  </div>
);
