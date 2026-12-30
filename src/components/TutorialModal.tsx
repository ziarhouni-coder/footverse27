import React, { useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Target,
  Trophy,
  Zap,
  Play,
  Users,
  Settings,
  Shield,
  BookOpen,
  Sparkles,
  CheckCircle2,
  Maximize2,
  Globe,
  Clock,
  Briefcase,
} from 'lucide-react';
import { ControlBindings, formatKeyCode } from '../game/controls';

interface TutorialModalProps {
  controls: ControlBindings;
  onFinish: (goToPractice?: boolean) => void;
}

interface TutorialSection {
  id: string;
  tab: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  content: React.ReactNode;
  tip: string;
}

function KeyBadge({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
      <div className="text-[10px] uppercase tracking-wider text-slate-400">{label}</div>
      <div className="font-mono font-bold text-sm text-[#3BE477] mt-0.5 break-words">{value}</div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  title,
  desc,
  accent = 'text-[#3BE477]',
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  accent?: string;
}) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/10">
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${accent}`} />
      <div className="min-w-0">
        <div className="text-xs font-bold text-white">{title}</div>
        <p className="text-xs text-slate-400 leading-relaxed mt-0.5">{desc}</p>
      </div>
    </div>
  );
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ controls, onFinish }) => {
  const [step, setStep] = useState(0);

  const p1Move = `${formatKeyCode(controls.p1.up)}${formatKeyCode(controls.p1.left)}${formatKeyCode(controls.p1.down)}${formatKeyCode(controls.p1.right)}${controls.allowArrowsForP1 ? ' / Arrows' : ''}`;

  const sections: TutorialSection[] = [
    {
      id: 'overview',
      tab: 'Start',
      icon: Zap,
      title: 'Welcome to FootVerse 27',
      subtitle: 'Complete guide to every mode, control, arena, and feature.',
      content: (
        <div className="space-y-3">
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            FootVerse 27 is a fast, skill-based 2D disc-physics football game. Chain passes off the boards, time crisp shots, dive as goalkeeper, win custom tournaments with unlimited teams, and challenge friends live online.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <InfoRow
              icon={Shield}
              title="84 Real-Style Squads"
              desc="64 European clubs across 11 authentic country leagues plus the top 20 FIFA-ranked national teams."
            />
            <InfoRow
              icon={Users}
              title="Accounts & Guest Mode"
              desc="Signed-in accounts automatically save tournaments, profile, and settings to the cloud. Guest Mode lets you jump right in without saving."
              accent="text-amber-300"
            />
            <InfoRow
              icon={Play}
              title="Instant Quick Match"
              desc="Press Quick Match from the top bar or home screen to launch immediately into a live match against AI."
              accent="text-sky-300"
            />
            <InfoRow
              icon={BookOpen}
              title="Open Anytime"
              desc="Click the Tutorial button right beside Settings in the top bar or footer whenever you want to check anything."
            />
          </div>
        </div>
      ),
      tip: 'Use the tabs above to jump directly to any topic, or click Next to walk through everything step by step.',
    },
    {
      id: 'controls',
      tab: 'Controls',
      icon: Gamepad2,
      title: 'Controls & Camera',
      subtitle: 'Master movement, kicking, switching, camera modes, and mobile touch controls.',
      content: (
        <div className="space-y-3.5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Keyboard Controls</div>
            <div className="grid grid-cols-2 gap-2">
              <KeyBadge label="Move (8-Way)" value={p1Move} />
              <KeyBadge label="Kick / Dive / Power" value={`${formatKeyCode(controls.p1.kick)} / ${formatKeyCode(controls.p1.altKick)}`} />
              <KeyBadge label="Switch Teammate" value={formatKeyCode(controls.p1.switchPlayer)} />
              <KeyBadge label="Pause / Reset (Practice)" value={`${formatKeyCode(controls.p1.pause)} / R`} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <InfoRow
              icon={Maximize2}
              title="Camera: Full vs Follow"
              desc="Toggle camera at the top of the match screen. Full shows the entire pitch; Follow zooms in and smoothly tracks the ball (great for 4v4 and 5v5)."
              accent="text-sky-300"
            />
            <InfoRow
              icon={Gamepad2}
              title="Mobile & Tablet"
              desc="On touch devices, an on-screen directional pad, Switch button, and Kick button appear automatically during matches."
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Want custom keys? Open <strong className="text-white">Settings → Controls</strong> to rebind any key with automatic conflict detection.
          </p>
        </div>
      ),
      tip: 'Press Switch Player often in 2v2–5v5 to grab whichever defender is closest to the ball.',
    },
    {
      id: 'gameplay',
      tab: 'Gameplay',
      icon: Target,
      title: 'Match Physics, Shooting & Penalties',
      subtitle: 'How matches, goals, shooting, extra time, shootouts, and practice work.',
      content: (
        <div className="space-y-2.5">
          <InfoRow
            icon={Zap}
            title="Tap Kick vs Power Charge"
            desc="Tap Kick right beside the ball for an instant crisp pass or snap shot. Hold Kick briefly to charge a stronger strike (shown around your ring) for rockets and long clears."
          />
          <InfoRow
            icon={Target}
            title="Passing, Walls & Positioning"
            desc="Your disc angle relative to the ball sets the shot direction—always step behind the ball facing the target. Use touchline rebounds and rounded corners to bypass defenders."
            accent="text-sky-300"
          />
          <InfoRow
            icon={Clock}
            title="Kickoff, Extra Time & Golden Goal"
            desc="At kickoff the match clock stays paused until the first touch. If a knockout or timed match with Extra Time enabled ends tied, it enters Golden Goal Extra Time—next goal wins!"
            accent="text-amber-300"
          />
          <InfoRow
            icon={Trophy}
            title="Penalty Shootouts"
            desc="When enabled (or launched directly from Home/Kick Off), matches tied after Extra Time go to penalties. Line up behind the ball, aim toward a corner, and kick to shoot—or pick left, center, or right to dive as GK."
            accent="text-amber-300"
          />
          <InfoRow
            icon={Play}
            title="Practice Mode (Inside Kick Off)"
            desc="Train solo with no timer or score limit. Choose Open Goal or With Keeper, and press R (or click Reset Ball) anytime to restart the ball at center."
            accent="text-sky-300"
          />
        </div>
      ),
      tip: 'The best defenders stay goal-side (between the ball and their own net) instead of chasing blindly past the ball.',
    },
    {
      id: 'modes',
      tab: 'Modes & Pitches',
      icon: Maximize2,
      title: 'Game Modes, Team Sizes & Arenas',
      subtitle: 'Every pitch size, squad format, difficulty level, and mode explained.',
      content: (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <InfoRow
              icon={Play}
              title="Kick Off (1v1 to 5v5)"
              desc="Pick any two clubs or nations, swap home/away, play vs Computer, Practice, or Penalties. Supports 1v1, 2v2, 3v3, 4v4, and 5v5."
            />
            <InfoRow
              icon={Briefcase}
              title="Career Mode (Coming Soon)"
              desc="Both Manager Career and Player Career are currently paused for a full rebuild and will return in a future update."
              accent="text-amber-300"
            />
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/10 overflow-hidden">
            <div className="px-3.5 py-2 border-b border-white/10 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Stadium Arenas (Bigger Pitches for 4v4 & 5v5)
            </div>
            <div className="divide-y divide-white/5 text-xs">
              {[
                { name: 'Futsal Court', size: '900 × 460', rec: '2v2', note: 'Fast, tight rounded indoor court' },
                { name: 'Classic', size: '1040 × 520', rec: '2v2', note: 'Balanced arena with wide goals' },
                { name: 'Rounded', size: '1120 × 560', rec: '2v2', note: 'Curved corners for nonstop play' },
                { name: 'Big Stadium', size: '1460 × 760', rec: '4v4', note: 'Spacious pitch auto-picked for 4v4' },
                { name: 'World Cup Arena', size: '1540 × 800', rec: '4v4', note: 'Championship-scale final arena' },
                { name: 'Grand Arena', size: '1680 × 880', rec: '5v5', note: 'Extra-large stadium built for 5v5' },
              ].map((st) => (
                <div key={st.name} className="flex items-center justify-between gap-2 px-3.5 py-2">
                  <div className="min-w-0">
                    <span className="font-semibold text-white">{st.name}</span>
                    <span className="text-slate-500 ml-2 hidden sm:inline">{st.note}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums text-[11px]">
                    <span className="text-slate-400">{st.size}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#1DB954]/15 text-[#3BE477] font-bold">{st.rec}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            <strong className="text-white">Match Options:</strong> Choose from 5 Pitch Surfaces (Classic Turf, Floodlight Night, Champions Turf, Indoor Futsal, Winter Derby), Match Clock (2m, 3m, 5m, Off), Score Limit (3, 5, 7, Off), Penalties after Extra Time, and 4 AI Difficulties (Amateur, Pro, World Class, Legendary).
          </p>
        </div>
      ),
      tip: 'Selecting 4v4 or 5v5 in Kick Off or Multiplayer automatically switches to Big Stadium or Grand Arena so everyone has space.',
    },
    {
      id: 'tournaments',
      tab: 'Tournaments',
      icon: Trophy,
      title: 'Tournaments & Unlimited Custom Cup',
      subtitle: 'Run brackets, group stages, full leagues, and custom tournaments of any size.',
      content: (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <InfoRow
              icon={Trophy}
              title="Official Competitions"
              desc="Play UEFA Champions League (16 clubs), FIFA World Cup 2026 (top 20 nations), or League Mode (La Liga, Ligue 1, Premier League, or create your own)."
              accent="text-amber-300"
            />
            <InfoRow
              icon={Sparkles}
              title="Custom Tournament (No Cap!)"
              desc="Select ANY number of clubs and national teams with zero 16-team limit. Use Select All, All Clubs, All Nations, or Clear."
            />
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2 text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">4 Tournament Formats</div>
            <p className="text-slate-300 leading-relaxed">
              <strong className="text-[#3BE477]">League Table:</strong> Pure round-robin season (Single Round or Home & Away). No knockouts — the team finishing #1 lifts the trophy.
            </p>
            <p className="text-slate-300 leading-relaxed">
              <strong className="text-[#3BE477]">Bracket (Direct KO):</strong> Single-elimination tree with automatic labels up to Round of 32, 64, and 128. Uneven team counts receive balanced Round 1 BYEs automatically.
            </p>
            <p className="text-slate-300 leading-relaxed">
              <strong className="text-[#3BE477]">Groups → KO:</strong> Draws allowed in group play (3 pts win, 1 pt draw). Top 2 from every group automatically qualify and seed into the knockout bracket.
            </p>
            <p className="text-slate-300 leading-relaxed">
              <strong className="text-[#3BE477]">League → KO:</strong> One shared table before knockouts. Leagues with over 20 teams cap at 10 balanced matchdays so huge custom leagues stay fast.
            </p>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Use <strong className="text-white">Sim Matchday</strong> or <strong className="text-white">Sim Rest of Season</strong> to fast-forward CPU fixtures while playing every match of your own team—or choose a bigger pitch like Grand Arena for 5v5 tournament matches.
          </p>
        </div>
      ),
      tip: 'In Custom Tournament, scroll horizontally inside the Knockout Bracket when running 32, 64, or 84-team tournaments.',
    },
    {
      id: 'multiplayer',
      tab: 'Online',
      icon: Users,
      title: 'Online Multiplayer Rooms',
      subtitle: 'Play live matches with friends or join public lobbies.',
      content: (
        <div className="space-y-2.5">
          <InfoRow
            icon={Globe}
            title="Create, Join & Room Codes"
            desc="Host a new lobby to get a unique 4-letter Room Code, browse open rooms, or enter a friend's code to join instantly. You can also quick-match right into an open game."
          />
          <InfoRow
            icon={Users}
            title="Teams, Spectators & Ready Check"
            desc="Switch freely between Home, Away, and Spectator slots (up to 5 players per side). Toggle Ready when you're set for kickoff."
            accent="text-sky-300"
          />
          <InfoRow
            icon={Settings}
            title="Host Settings"
            desc="The room host controls Team Size (1v1 to 5v5), Stadium Arena (including Big Stadium, World Cup Arena, and Grand Arena), Teams, Time/Score Limits, Bot Fill, and AI Difficulty."
            accent="text-amber-300"
          />
          <InfoRow
            icon={Shield}
            title="Live Chat & Server Roles"
            desc="Chat with everyone in the lobby. Owner and Admin roles moderate chat and rooms server-side; VIP and Beta Tester badges are cosmetic only."
          />
        </div>
      ),
      tip: 'Enable Fill Empty Slots with Bots so even 2 players can enjoy action-packed 3v3, 4v4, or 5v5 matches online.',
    },
    {
      id: 'settings',
      tab: 'Settings & Tips',
      icon: Settings,
      title: 'Settings, Profile & Pro Tips',
      subtitle: 'Personalize your experience and level up your game.',
      content: (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <InfoRow
              icon={Globe}
              title="3 Full Languages"
              desc="Switch anytime between English, Français (French), and Español (Spanish) inside Settings. Everything translates and saves automatically."
            />
            <InfoRow
              icon={Settings}
              title="Audio, Graphics & Accessibility"
              desc="Adjust Master, Music, and SFX volumes, mute audio, toggle visual effects, choose performance mode, adjust UI scale, and enable color-friendly indicators."
              accent="text-sky-300"
            />
            <InfoRow
              icon={Shield}
              title="Profile Customization"
              desc="Click the Profile icon in the top bar to set your Display Name, Avatar style, Favorite Team, and cosmetic Badges."
              accent="text-amber-300"
            />
            <InfoRow
              icon={CheckCircle2}
              title="Quick Reset Safety"
              desc="Resetting settings restores default preferences and controls without deleting your saved tournaments or profile."
            />
          </div>

          <div className="rounded-xl bg-[#1DB954]/10 border border-[#1DB954]/25 p-3.5 space-y-1.5 text-xs">
            <div className="font-bold text-[#3BE477] uppercase tracking-wider text-[11px]">Winning Pro Tips</div>
            <ul className="space-y-1 text-slate-200 list-disc pl-4 leading-relaxed">
              <li>Never stack two players on the same ball—trust your AI teammate or switch back to cover space.</li>
              <li>On 4v4 & 5v5 big pitches, try <strong className="text-white">Follow Camera</strong> and use angled passes instead of solo dribbling.</li>
              <li>Tap Kick close to the net for fast finishes, and hold Kick briefly for clears or cross-pitch switches.</li>
              <li>Use the top & bottom boards around the corner to beat pressing defenders on the wing.</li>
            </ul>
          </div>
        </div>
      ),
      tip: 'Spend 2 minutes in Practice Mode with Keeper to get a feel for shot angles and power timing—you will score way more!',
    },
  ];

  const current = sections[step];
  const CurrentIcon = current.icon;
  const isLast = step === sections.length - 1;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#11161D] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-white">
        {/* Progress bar */}
        <div className="h-1 bg-white/10 flex shrink-0">
          {sections.map((s, i) => (
            <div
              key={s.id}
              className={`flex-1 transition-colors ${i <= step ? 'bg-[#1DB954]' : 'bg-transparent'}`}
            />
          ))}
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#0D1218] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-[#3BE477] shrink-0" />
            <span className="text-xs font-bold uppercase tracking-widest text-[#3BE477] truncate">
              Full Game Tutorial · {step + 1} / {sections.length}
            </span>
          </div>
          <button
            onClick={() => onFinish(false)}
            aria-label="Close tutorial"
            className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            Close
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-1 px-4 py-2.5 border-b border-white/10 bg-[#0F151C] overflow-x-auto shrink-0">
          {sections.map((sec, i) => {
            const active = i === step;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setStep(i)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-[#1DB954] text-[#052E16]'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {sec.tab}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0">
              <CurrentIcon className="w-6 h-6 text-[#3BE477]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white leading-tight">
                {current.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">{current.subtitle}</p>
            </div>
          </div>

          {current.content}

          <div className="p-3.5 rounded-xl bg-[#1DB954]/10 border border-[#1DB954]/25 text-xs text-slate-200 leading-relaxed">
            <strong className="text-[#3BE477]">Tip:</strong> {current.tip}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-white/10 bg-[#0D1218] shrink-0">
          <button
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-35 text-xs font-semibold transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          <div className="flex items-center gap-2">
            {isLast && (
              <button
                onClick={() => onFinish(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Try Practice
              </button>
            )}
            {isLast ? (
              <button
                onClick={() => onFinish(false)}
                className="px-5 py-2 rounded-xl bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-extrabold transition cursor-pointer"
              >
                Done
              </button>
            ) : (
              <button
                onClick={() => setStep((s) => Math.min(sections.length - 1, s + 1))}
                className="inline-flex items-center gap-1 px-5 py-2 rounded-xl bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] text-xs font-extrabold transition cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
