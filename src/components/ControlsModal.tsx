import React, { useEffect, useState } from 'react';
import { X, RotateCcw, Keyboard, AlertTriangle } from 'lucide-react';
import {
  CONTROL_PRESETS,
  ControlBindings,
  DEFAULT_CONTROLS,
  findControlConflicts,
  formatKeyCode,
  P1Action,
  P2Action,
  saveControls,
} from '../game/controls';

interface ControlsModalProps {
  bindings: ControlBindings;
  onChange: (next: ControlBindings) => void;
  onClose: () => void;
}

const P1_ROWS: Array<{ action: P1Action; label: string; hint: string }> = [
  { action: 'up', label: 'Move Up', hint: 'Run toward top touchline' },
  { action: 'down', label: 'Move Down', hint: 'Run toward bottom touchline' },
  { action: 'left', label: 'Move Left', hint: 'Run toward left goal' },
  { action: 'right', label: 'Move Right', hint: 'Run toward right goal' },
  { action: 'kick', label: 'Primary Kick / Charge', hint: 'Tap to snap kick, hold to charge power' },
  { action: 'altKick', label: 'Secondary Kick', hint: 'Optional second kick button' },
  { action: 'switchPlayer', label: 'Switch Player', hint: 'Control nearest teammate in 2v2+' },
  { action: 'pause', label: 'Pause Match', hint: 'Open match pause menu (Esc also works)' },
];

const P2_ROWS: Array<{ action: P2Action; label: string; hint: string }> = [
  { action: 'up', label: 'Move Up', hint: 'Local 2P up' },
  { action: 'down', label: 'Move Down', hint: 'Local 2P down' },
  { action: 'left', label: 'Move Left', hint: 'Local 2P left' },
  { action: 'right', label: 'Move Right', hint: 'Local 2P right' },
  { action: 'kick', label: 'Primary Kick / Charge', hint: 'Tap to snap kick, hold to charge power' },
  { action: 'altKick', label: 'Secondary Kick', hint: 'Optional second kick button' },
];

export const ControlsModal: React.FC<ControlsModalProps> = ({ bindings, onChange, onClose }) => {
  const [tab, setTab] = useState<'p1' | 'p2'>('p1');
  const [listening, setListening] = useState<{ player: 'p1' | 'p2'; action: string } | null>(null);

  const conflicts = findControlConflicts(bindings);

  useEffect(() => {
    if (!listening) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape') {
        setListening(null);
        return;
      }

      const code = e.code;
      const next: ControlBindings =
        listening.player === 'p1'
          ? {
              ...bindings,
              p1: { ...bindings.p1, [listening.action]: code },
            }
          : {
              ...bindings,
              p2: { ...bindings.p2, [listening.action]: code },
            };
      saveControls(next);
      onChange(next);
      setListening(null);
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [listening, bindings, onChange]);

  const applyPreset = (presetId: string) => {
    const preset = CONTROL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const next: ControlBindings = {
      ...bindings,
      p1: { ...bindings.p1, ...preset.bindings },
      allowArrowsForP1: preset.allowArrowsForP1,
    };
    saveControls(next);
    onChange(next);
    setListening(null);
  };

  const resetDefaults = () => {
    const fresh = structuredClone(DEFAULT_CONTROLS);
    saveControls(fresh);
    onChange(fresh);
    setListening(null);
  };

  const toggleArrowsAssist = () => {
    const next: ControlBindings = { ...bindings, allowArrowsForP1: !bindings.allowArrowsForP1 };
    saveControls(next);
    onChange(next);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setListening(null);
          onClose();
        }
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] bg-[#141B23] border border-white/10 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-[#1DB954]" />
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">Controls Settings</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close controls settings"
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Presets Bar + Tabs */}
        <div className="px-6 py-3.5 border-b border-white/10 bg-[#10161D] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#141B23] border border-white/10 rounded-lg self-start">
            <button
              onClick={() => {
                setTab('p1');
                setListening(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'p1' ? 'bg-[#1DB954] text-[#052E16]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Player 1
            </button>
          </div>

          {tab === 'p1' && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {CONTROL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset.id)}
                  title={preset.description}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Keybinding Rows */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-1">
          {tab === 'p1'
            ? P1_ROWS.map((row) => {
                const isListening = listening?.player === 'p1' && listening.action === row.action;
                return (
                  <BindingRow
                    key={row.action}
                    label={row.label}
                    hint={row.hint}
                    keyLabel={formatKeyCode(bindings.p1[row.action])}
                    listening={isListening}
                    onClick={() => setListening(isListening ? null : { player: 'p1', action: row.action })}
                  />
                );
              })
            : P2_ROWS.map((row) => {
                const isListening = listening?.player === 'p2' && listening.action === row.action;
                return (
                  <BindingRow
                    key={row.action}
                    label={row.label}
                    hint={row.hint}
                    keyLabel={formatKeyCode(bindings.p2[row.action])}
                    listening={isListening}
                    onClick={() => setListening(isListening ? null : { player: 'p2', action: row.action })}
                  />
                );
              })}

          {tab === 'p1' && (
            <div className="pt-4 mt-2 border-t border-white/10 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Also allow Arrow Keys in solo / online</div>
                <div className="text-xs text-slate-400">Disabled automatically during Local 2-Player matches.</div>
              </div>
              <button
                onClick={toggleArrowsAssist}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bindings.allowArrowsForP1
                    ? 'bg-[#1DB954] text-[#052E16]'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                {bindings.allowArrowsForP1 ? 'On' : 'Off'}
              </button>
            </div>
          )}

          {conflicts.length > 0 && (
            <div className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-1">
              {conflicts.map((msg, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                  <span>{msg}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-white/10 bg-[#10161D] shrink-0">
          <button
            onClick={resetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-slate-500">
              {listening ? 'Press any key to bind · Esc to cancel' : 'Saved automatically'}
            </span>
            <button
              onClick={() => {
                setListening(null);
                onClose();
              }}
              className="px-5 py-2 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const BindingRow: React.FC<{
  label: string;
  hint: string;
  keyLabel: string;
  listening: boolean;
  onClick: () => void;
}> = ({ label, hint, keyLabel, listening, onClick }) => (
  <div className="flex items-center justify-between gap-4 py-2.5 border-b border-white/5 last:border-b-0">
    <div className="min-w-0">
      <div className="text-sm font-medium text-white">{label}</div>
      <div className="text-xs text-slate-400 truncate">{hint}</div>
    </div>
    <button
      onClick={onClick}
      className={`min-w-[128px] px-3.5 py-2 rounded-md border font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        listening
          ? 'bg-[#1DB954]/20 border-[#1DB954] text-[#1DB954]'
          : 'bg-[#0E141B] border-white/15 hover:border-white/35 text-white'
      }`}
    >
      {listening ? 'Press key…' : keyLabel}
    </button>
  </div>
);
