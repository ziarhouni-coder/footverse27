import React, { useState } from 'react';
import { ArrowLeftRight, Play, Users, Keyboard, Target } from 'lucide-react';
import { BotDifficulty, MatchSettings, PitchThemeId, StadiumId } from '../shared/types';
import { getTeamById } from '../shared/teamsData';
import { STADIUM_LIST, THEME_LIST } from '../shared/pitchPhysics';
import { ControlBindings, formatKeyCode } from '../game/controls';
import { KitDiscPreview, TeamCrest } from './TeamCrest';
import { TeamPickerModal } from './TeamPicker';

interface KickOffViewProps {
  controls: ControlBindings;
  onOpenControls: () => void;
  onStartMatch: (
    homeTeamId: string,
    awayTeamId: string,
    settings: MatchSettings,
    mode: 'kickoff' | 'penalties' | 'practice',
    practiceWithKeeper?: boolean
  ) => void;
}

export const KickOffView: React.FC<KickOffViewProps> = ({ controls, onOpenControls, onStartMatch }) => {
  const [homeId, setHomeId] = useState('real_madrid');
  const [awayId, setAwayId] = useState('barcelona');
  const [pickerSide, setPickerSide] = useState<'home' | 'away' | null>(null);
  const [opponentType, setOpponentType] = useState<'cpu' | 'penalties' | 'practice'>('cpu');
  const [practiceWithKeeper, setPracticeWithKeeper] = useState(true);
  const [stadiumId, setStadiumId] = useState<StadiumId>('classic');
  const [themeId, setThemeId] = useState<PitchThemeId>('night_stadium');
  const [teamSize, setTeamSize] = useState<number>(2);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState<number>(180);
  const [scoreLimit, setScoreLimit] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<BotDifficulty>('pro');
  const [penaltiesAfterExtraTime, setPenaltiesAfterExtraTime] = useState<boolean>(true);

  const homeTeam = getTeamById(homeId);
  const awayTeam = getTeamById(awayId);

  const swapTeams = () => {
    setHomeId(awayId);
    setAwayId(homeId);
  };

  const handlePlay = () => {
    const isPractice = opponentType === 'practice';
    onStartMatch(
      homeId,
      awayId,
      {
        stadiumId,
        themeId,
        teamSize: isPractice ? 1 : teamSize,
        timeLimitSeconds: isPractice ? 0 : timeLimitSeconds,
        scoreLimit: isPractice ? 0 : scoreLimit,
        difficulty,
        extraTimeGoldenGoal: !isPractice,
        penaltiesAfterExtraTime: isPractice ? false : penaltiesAfterExtraTime,
      },
      isPractice
        ? 'practice'
        : opponentType === 'penalties'
          ? 'penalties'
          : 'kickoff',
      practiceWithKeeper
    );
  };

  return (
    <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 py-8 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium text-slate-400">2026/27 Season · Exhibition Match</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mt-1">Kick Off</h1>
        </div>

        {/* Opponent Mode Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-[#141B23] border border-white/10 rounded-lg self-start overflow-x-auto max-w-full">
          <button
            onClick={() => setOpponentType('cpu')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              opponentType === 'cpu' ? 'bg-[#1DB954] text-[#052E16]' : 'text-slate-400 hover:text-white'
            }`}
          >
            vs Computer
          </button>
          <button
            onClick={() => setOpponentType('practice')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 ${
              opponentType === 'practice' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            Practice
          </button>
          <button
            onClick={() => setOpponentType('penalties')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              opponentType === 'penalties' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Penalties
          </button>
        </div>
      </div>

      {/* Home vs Away Matchup Stage */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch gap-5">
        <TeamStageCard
          label="Home Team"
          team={homeTeam}
          onChange={() => setPickerSide('home')}
        />

        <div className="flex md:flex-col items-center justify-center gap-3 py-2">
          <span className="font-display text-2xl font-bold text-slate-500">VS</span>
          <button
            onClick={swapTeams}
            title="Swap Home and Away"
            className="p-2.5 rounded-lg bg-[#141B23] border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        <TeamStageCard
          label="Away Team"
          team={awayTeam}
          onChange={() => setPickerSide('away')}
        />
      </div>

      {/* Match Settings Panel */}
      <div className="mt-8 bg-[#141B23] border border-white/10 rounded-xl p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">Stadium Arena</label>
            <div className="grid grid-cols-1 gap-1.5">
              {STADIUM_LIST.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setStadiumId(s.id);
                    setTeamSize(s.recommendedSize);
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs transition-colors text-left cursor-pointer ${
                    stadiumId === s.id
                      ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                      : 'bg-[#0E141B] border-white/5 text-slate-400 hover:text-white hover:border-white/15'
                  }`}
                >
                  <span className="font-medium truncate">
                    {s.name}
                    <span className="text-[10px] opacity-55 ml-1.5 font-mono tabular-nums">{s.fieldWidth}×{s.fieldHeight}</span>
                  </span>
                  <span className="text-[11px] opacity-75 tabular-nums shrink-0 ml-2">{s.recommendedSize}v{s.recommendedSize}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Pitch Surface</label>
              <div className="flex flex-wrap gap-1.5">
                {THEME_LIST.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setThemeId(t.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                      themeId === t.id
                        ? 'bg-[#1C2530] border-[#1DB954] text-white'
                        : 'bg-[#0E141B] border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: t.stripeA }} />
                    <span className="whitespace-nowrap">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Squad Size on Pitch</label>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((sz) => (
                  <button
                    key={sz}
                    onClick={() => {
                      setTeamSize(sz);
                      if (sz === 5 && stadiumId !== 'grand') {
                        setStadiumId('grand');
                      } else if (sz === 4 && stadiumId !== 'big' && stadiumId !== 'world_cup' && stadiumId !== 'grand') {
                        setStadiumId('big');
                      }
                    }}
                    className={`py-2 rounded-md border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      teamSize === sz
                        ? 'bg-[#1DB954] border-[#1DB954] text-[#052E16]'
                        : 'bg-[#0E141B] border-white/5 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    {sz}v{sz}
                  </button>
                ))}
              </div>
              {teamSize >= 4 && (
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Large pitch active ({teamSize === 5 ? 'Grand Arena · 1680×880' : stadiumId === 'world_cup' ? 'World Cup Arena · 1540×800' : stadiumId === 'grand' ? 'Grand Arena · 1680×880' : 'Big Stadium · 1460×760'}) for spacious {teamSize}v{teamSize} play.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Match Clock</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '2m', val: 120 },
                  { label: '3m', val: 180 },
                  { label: '5m', val: 300 },
                  { label: 'Off', val: 0 },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setTimeLimitSeconds(opt.val)}
                    className={`py-2 rounded-md border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      timeLimitSeconds === opt.val
                        ? 'bg-[#1C2530] border-[#1DB954] text-white'
                        : 'bg-[#0E141B] border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Score Limit</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '3', val: 3 },
                  { label: '5', val: 5 },
                  { label: '7', val: 7 },
                  { label: 'Off', val: 0 },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setScoreLimit(opt.val)}
                    className={`py-2 rounded-md border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      scoreLimit === opt.val
                        ? 'bg-[#1C2530] border-[#1DB954] text-white'
                        : 'bg-[#0E141B] border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {opponentType === 'practice' && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Practice Setup</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => setPracticeWithKeeper(false)}
                    className={`py-2 px-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                      !practiceWithKeeper
                        ? 'bg-[#1C2530] border-sky-400 text-white'
                        : 'bg-[#0E141B] border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    Open Goal
                  </button>
                  <button
                    onClick={() => setPracticeWithKeeper(true)}
                    className={`py-2 px-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                      practiceWithKeeper
                        ? 'bg-[#1C2530] border-sky-400 text-white'
                        : 'bg-[#0E141B] border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    With Keeper
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  No timer or pressure. Press <span className="font-mono text-slate-300">R</span> anytime to reset the ball.
                </p>
              </div>
            )}

            {opponentType !== 'penalties' && opponentType !== 'practice' && timeLimitSeconds > 0 && (
              <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-md bg-[#0E141B] border border-white/5 cursor-pointer hover:border-white/15 transition-colors">
                <span className="text-xs font-medium text-slate-300">Penalties after Extra Time</span>
                <input
                  type="checkbox"
                  checked={penaltiesAfterExtraTime}
                  onChange={(e) => setPenaltiesAfterExtraTime(e.target.checked)}
                  className="w-4 h-4 accent-[#1DB954] cursor-pointer"
                />
              </label>
            )}

            {(opponentType === 'cpu' || opponentType === 'penalties') && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">AI Difficulty</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {([
                    { id: 'amateur', label: 'Amateur' },
                    { id: 'pro', label: 'Pro' },
                    { id: 'world_class', label: 'World Class' },
                    { id: 'legendary', label: 'Legendary' },
                  ] as Array<{ id: BotDifficulty; label: string }>).map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setDifficulty(d.id)}
                      className={`py-2 px-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                        difficulty === d.id
                          ? 'bg-[#1C2530] border-[#1DB954] text-white'
                          : 'bg-[#0E141B] border-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Launch Row */}
        <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-3">
            <Users className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              {`Move: ${formatKeyCode(controls.p1.up)}${formatKeyCode(controls.p1.left)}${formatKeyCode(controls.p1.down)}${formatKeyCode(controls.p1.right)}${controls.allowArrowsForP1 ? ' / Arrows' : ''} · Kick: ${formatKeyCode(controls.p1.kick)} · Switch: ${formatKeyCode(controls.p1.switchPlayer)}`}
            </span>
            <button
              onClick={onOpenControls}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1DB954] hover:underline cursor-pointer whitespace-nowrap"
            >
              <Keyboard className="w-3.5 h-3.5" />
              Customize
            </button>
          </div>
          <button
            onClick={handlePlay}
            className={`w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 font-display font-bold text-xl tracking-wide rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              opponentType === 'penalties'
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : opponentType === 'practice'
                  ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  : 'bg-[#1DB954] hover:bg-[#17A348] text-[#052E16]'
            }`}
          >
            <Play className="w-5 h-5 fill-current" />
            {opponentType === 'penalties'
              ? 'Start Penalties'
              : opponentType === 'practice'
                ? 'Start Practice'
                : 'Start Match'}
          </button>
        </div>
      </div>

      {pickerSide && (
        <TeamPickerModal
          title={pickerSide === 'home' ? 'Select Home Team' : 'Select Away Team'}
          selectedId={pickerSide === 'home' ? homeId : awayId}
          onSelect={(id) => {
            if (pickerSide === 'home') setHomeId(id);
            else setAwayId(id);
          }}
          onClose={() => setPickerSide(null)}
        />
      )}
    </div>
  );
};

const TeamStageCard: React.FC<{
  label: string;
  team: ReturnType<typeof getTeamById>;
  onChange: () => void;
}> = ({ label, team, onChange }) => (
  <div className="bg-[#141B23] border border-white/10 rounded-xl p-6 flex flex-col justify-between">
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <span className="text-xs text-slate-500">{team.country}</span>
      </div>
      <div className="mt-5 flex items-center gap-5">
        <TeamCrest team={team} size={72} />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-bold text-white leading-tight truncate">{team.name}</h2>
          <p className="text-xs text-slate-400 mt-1 truncate">{team.manager} · {team.stadium}</p>
          <div className="mt-3 flex items-center gap-4 font-mono tabular-nums text-xs">
            <span className="text-[#1DB954] font-bold">{team.rating} OVR</span>
            <span className="text-slate-300">{team.attack} ATT</span>
            <span className="text-slate-300">{team.midfield} MID</span>
            <span className="text-slate-300">{team.defense} DEF</span>
          </div>
        </div>
      </div>
    </div>

    <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <KitDiscPreview kit={team.homeKit} number={team.squad[team.squad.length - 1]?.number ?? 9} size={26} />
        <span className="truncate max-w-[160px]">
          {team.squad
            .slice()
            .sort((a, b) => b.rating - a.rating)
            .slice(0, 2)
            .map((p) => p.shortName)
            .join(' · ')}
        </span>
      </div>
      <button
        onClick={onChange}
        className="px-4 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Change Team
      </button>
    </div>
  </div>
);
