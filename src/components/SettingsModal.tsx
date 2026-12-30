import React, { useState } from 'react';
import { X, Globe, Volume2, Gamepad2, Keyboard, Monitor, Eye, Database, RotateCcw, Check } from 'lucide-react';
import type { GraphicsQuality, LanguageCode, UserSettings } from '../shared/types';
import { LANGUAGES, t } from '../i18n/translations';
import { ControlBindings, findControlConflicts, formatKeyCode } from '../game/controls';
import { sound } from '../game/sound';

type SettingsTab = 'language' | 'audio' | 'gameplay' | 'controls' | 'graphics' | 'accessibility' | 'data';

interface SettingsModalProps {
  settings: UserSettings;
  controls: ControlBindings;
  onChange: (next: UserSettings) => void;
  onOpenControls: () => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  controls,
  onChange,
  onOpenControls,
  onResetDefaults,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('language');
  const [resetMessage, setResetMessage] = useState(false);

  const lang = settings.language;
  const conflicts = findControlConflicts(controls);

  const update = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    const next = { ...settings, [key]: value };
    onChange(next);
    sound.applyVolumes(next.masterVolume, next.musicVolume, next.sfxVolume, next.muted);
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'language', label: t(lang, 'settings.tab.language'), icon: <Globe className="w-4 h-4" /> },
    { id: 'audio', label: t(lang, 'settings.tab.audio'), icon: <Volume2 className="w-4 h-4" /> },
    { id: 'gameplay', label: t(lang, 'settings.tab.gameplay'), icon: <Gamepad2 className="w-4 h-4" /> },
    { id: 'controls', label: t(lang, 'settings.tab.controls'), icon: <Keyboard className="w-4 h-4" /> },
    { id: 'graphics', label: t(lang, 'settings.tab.graphics'), icon: <Monitor className="w-4 h-4" /> },
    { id: 'accessibility', label: t(lang, 'settings.tab.accessibility'), icon: <Eye className="w-4 h-4" /> },
    { id: 'data', label: t(lang, 'settings.tab.data'), icon: <Database className="w-4 h-4" /> },
  ];

  const handleReset = () => {
    onResetDefaults();
    setResetMessage(true);
    setTimeout(() => setResetMessage(false), 3200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#11161D] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0D1218]">
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl tracking-tight">{t(lang, 'settings.title')}</h2>
            <p className="text-[11px] text-white/45 mt-0.5 flex items-center gap-1.5">
              <Check className="w-3 h-3 text-[#1DB954]" />
              {t(lang, 'settings.data.saved')}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 transition text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          {/* Tab Rail */}
          <nav className="sm:w-48 shrink-0 border-b sm:border-b-0 sm:border-r border-white/10 bg-[#0B0F14] flex sm:flex-col overflow-x-auto sm:overflow-y-auto p-2 gap-1">
            {tabs.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#1DB954]/15 text-[#3BE477] border border-[#1DB954]/30'
                      : 'text-white/65 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {tab === 'language' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white">{t(lang, 'settings.language.title')}</h3>
                  <p className="text-xs text-white/55 mt-1">{t(lang, 'settings.language.hint')}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {LANGUAGES.map((l) => {
                    const selected = settings.language === l.code;
                    return (
                      <button
                        key={l.code}
                        onClick={() => update('language', l.code as LanguageCode)}
                        className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] text-white/80'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm">{l.native}</span>
                          {selected && <Check className="w-4 h-4 text-[#1DB954]" />}
                        </div>
                        <div className="text-xs text-white/45 mt-1 uppercase tracking-wider">{l.code} · {l.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'audio' && (
              <div className="space-y-5">
                <ToggleRow
                  label={t(lang, 'settings.audio.mute')}
                  checked={settings.muted}
                  onLabel={t(lang, 'settings.on')}
                  offLabel={t(lang, 'settings.off')}
                  onChange={(v) => update('muted', v)}
                />
                <SliderRow
                  label={t(lang, 'settings.audio.master')}
                  value={settings.masterVolume}
                  min={0}
                  max={100}
                  unit="%"
                  disabled={settings.muted}
                  onChange={(v) => update('masterVolume', v)}
                />
                <SliderRow
                  label={t(lang, 'settings.audio.music')}
                  value={settings.musicVolume}
                  min={0}
                  max={100}
                  unit="%"
                  disabled={settings.muted}
                  onChange={(v) => update('musicVolume', v)}
                />
                <SliderRow
                  label={t(lang, 'settings.audio.sfx')}
                  value={settings.sfxVolume}
                  min={0}
                  max={100}
                  unit="%"
                  disabled={settings.muted}
                  onChange={(v) => update('sfxVolume', v)}
                />
              </div>
            )}

            {tab === 'gameplay' && (
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-semibold text-white/75 block mb-2">
                    {t(lang, 'settings.gameplay.duration')}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 5].map((m) => (
                      <button
                        key={m}
                        onClick={() => update('defaultMatchMinutes', m)}
                        className={`py-2.5 rounded-xl text-sm font-bold border transition cursor-pointer ${
                          settings.defaultMatchMinutes === m
                            ? 'bg-[#1DB954] text-black border-[#1DB954]'
                            : 'bg-white/[0.04] text-white/80 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {m} {t(lang, 'settings.gameplay.minutes')}
                      </button>
                    ))}
                  </div>
                </div>
                <SliderRow
                  label={t(lang, 'settings.gameplay.sensitivity')}
                  value={Math.round(settings.sensitivity * 100)}
                  min={80}
                  max={120}
                  unit="%"
                  onChange={(v) => update('sensitivity', Math.round(v) / 100)}
                />
                <ToggleRow
                  label={t(lang, 'settings.gameplay.visualFx')}
                  checked={settings.visualEffects}
                  onLabel={t(lang, 'settings.on')}
                  offLabel={t(lang, 'settings.off')}
                  onChange={(v) => update('visualEffects', v)}
                />
              </div>
            )}

            {tab === 'controls' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      ['Move Up', controls.p1.up],
                      ['Move Down', controls.p1.down],
                      ['Move Left', controls.p1.left],
                      ['Move Right', controls.p1.right],
                      ['Kick', controls.p1.kick],
                      ['Alt Kick', controls.p1.altKick],
                      ['Switch', controls.p1.switchPlayer],
                      ['Pause', controls.p1.pause],
                    ] as Array<[string, string]>
                  ).map(([lbl, code]) => (
                    <div key={lbl} className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                      <div className="text-[10px] uppercase tracking-wider text-white/45">{lbl}</div>
                      <div className="font-mono font-bold text-sm text-[#3BE477] mt-0.5">{formatKeyCode(code)}</div>
                    </div>
                  ))}
                </div>
                {conflicts.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs space-y-1">
                    {conflicts.map((c, idx) => (
                      <div key={idx}>• {c}</div>
                    ))}
                  </div>
                )}
                <button
                  onClick={onOpenControls}
                  className="px-4 py-2.5 rounded-xl bg-[#1DB954] hover:bg-[#19a64b] text-black font-bold text-sm transition cursor-pointer"
                >
                  {t(lang, 'nav.customize')} {t(lang, 'nav.controls')}
                </button>
              </div>
            )}

            {tab === 'graphics' && (
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-semibold text-white/75 block mb-2">
                    {t(lang, 'settings.graphics.quality')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['high', 'balanced', 'performance'] as GraphicsQuality[]).map((q) => (
                      <button
                        key={q}
                        onClick={() => update('graphicsQuality', q)}
                        className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                          settings.graphicsQuality === q
                            ? 'bg-[#1DB954] text-black border-[#1DB954]'
                            : 'bg-white/[0.04] text-white/80 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {t(lang, `settings.graphics.${q}` as const)}
                      </button>
                    ))}
                  </div>
                </div>
                <ToggleRow
                  label={t(lang, 'settings.graphics.reducedFx')}
                  hint={t(lang, 'settings.graphics.reducedFxHint')}
                  checked={settings.reducedEffects}
                  onLabel={t(lang, 'settings.on')}
                  offLabel={t(lang, 'settings.off')}
                  onChange={(v) => update('reducedEffects', v)}
                />
                <div>
                  <label className="text-xs font-semibold text-white/75 block mb-2">
                    {t(lang, 'settings.graphics.mobileControls')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['auto', 'always', 'off'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => update('showMobileControls', mode)}
                        className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                          settings.showMobileControls === mode
                            ? 'bg-[#1DB954] text-black border-[#1DB954]'
                            : 'bg-white/[0.04] text-white/80 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {t(lang, `settings.graphics.${mode}` as const)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'accessibility' && (
              <div className="space-y-5">
                <SliderRow
                  label={t(lang, 'settings.a11y.scale')}
                  value={Math.round(settings.uiScale * 100)}
                  min={90}
                  max={110}
                  unit="%"
                  onChange={(v) => update('uiScale', Math.round(v) / 100)}
                />
                <ToggleRow
                  label={t(lang, 'settings.a11y.highContrast')}
                  hint={t(lang, 'settings.a11y.hint')}
                  checked={settings.highContrastIndicators}
                  onLabel={t(lang, 'settings.on')}
                  offLabel={t(lang, 'settings.off')}
                  onChange={(v) => update('highContrastIndicators', v)}
                />
                <ToggleRow
                  label={t(lang, 'settings.a11y.colorFriendly')}
                  checked={settings.colorFriendlyMarkers}
                  onLabel={t(lang, 'settings.on')}
                  offLabel={t(lang, 'settings.off')}
                  onChange={(v) => update('colorFriendlyMarkers', v)}
                />
              </div>
            )}

            {tab === 'data' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white/70 leading-relaxed">
                  {t(lang, 'settings.data.info')}
                </div>
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div>
                    <h4 className="text-sm font-bold text-white">{t(lang, 'settings.data.resetSettings')}</h4>
                    <p className="text-xs text-white/55 mt-1">{t(lang, 'settings.data.resetSettingsHint')}</p>
                  </div>
                  <button
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t(lang, 'settings.data.resetSettings')}
                  </button>
                  {resetMessage && (
                    <p className="text-xs text-[#3BE477] font-medium">{t(lang, 'settings.data.resetDone')}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-5 py-3.5 border-t border-white/10 bg-[#0D1218]">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#1DB954] hover:bg-[#19a64b] text-black font-bold text-sm transition cursor-pointer"
          >
            {t(lang, 'settings.done')}
          </button>
        </div>
      </div>
    </div>
  );
};

function ToggleRow({
  label,
  hint,
  checked,
  onLabel,
  offLabel,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onLabel: string;
  offLabel: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
      <div>
        <div className="text-sm font-semibold text-white">{label}</div>
        {hint && <p className="text-xs text-white/50 mt-0.5">{hint}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
          checked ? 'bg-[#1DB954] text-black' : 'bg-white/10 text-white/70 hover:bg-white/15'
        }`}
      >
        {checked ? onLabel : offLabel}
      </button>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  unit,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  disabled?: boolean;
  onChange: (next: number) => void;
}) {
  return (
    <div className={`space-y-2 ${disabled ? 'opacity-45' : ''}`}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white/80">{label}</span>
        <span className="font-mono font-bold text-[#3BE477]">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#1DB954] cursor-pointer"
      />
    </div>
  );
}
