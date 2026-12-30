export type P1Action = 'up' | 'down' | 'left' | 'right' | 'kick' | 'altKick' | 'switchPlayer' | 'pause';
export type P2Action = 'up' | 'down' | 'left' | 'right' | 'kick' | 'altKick';

export interface ControlBindings {
  p1: Record<P1Action, string>;
  p2: Record<P2Action, string>;
  allowArrowsForP1: boolean;
}

export const DEFAULT_CONTROLS: ControlBindings = {
  p1: {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    kick: 'Space',
    altKick: 'KeyX',
    switchPlayer: 'KeyQ',
    pause: 'KeyP',
  },
  p2: {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    kick: 'Enter',
    altKick: 'Slash',
  },
  allowArrowsForP1: true,
};

export interface ControlPreset {
  id: string;
  label: string;
  description: string;
  bindings: Partial<ControlBindings['p1']>;
  allowArrowsForP1: boolean;
}

export const CONTROL_PRESETS: ControlPreset[] = [
  {
    id: 'classic',
    label: 'WASD + Space',
    description: 'Standard modern football layout',
    bindings: {
      up: 'KeyW',
      down: 'KeyS',
      left: 'KeyA',
      right: 'KeyD',
      kick: 'Space',
      altKick: 'KeyX',
      switchPlayer: 'KeyQ',
      pause: 'KeyP',
    },
    allowArrowsForP1: true,
  },
  {
    id: 'classic_arcade',
    label: 'Classic Layout',
    description: 'WASD move with X / Shift kick',
    bindings: {
      up: 'KeyW',
      down: 'KeyS',
      left: 'KeyA',
      right: 'KeyD',
      kick: 'KeyX',
      altKick: 'Space',
      switchPlayer: 'KeyQ',
      pause: 'KeyP',
    },
    allowArrowsForP1: true,
  },
  {
    id: 'arrows',
    label: 'Arrows + Z / X',
    description: 'Move with Arrow keys, kick with Z or X',
    bindings: {
      up: 'ArrowUp',
      down: 'ArrowDown',
      left: 'ArrowLeft',
      right: 'ArrowRight',
      kick: 'KeyZ',
      altKick: 'KeyX',
      switchPlayer: 'KeyC',
      pause: 'KeyP',
    },
    allowArrowsForP1: false,
  },
  {
    id: 'esdf',
    label: 'ESDF + Space',
    description: 'Home-row hand position for quick reach',
    bindings: {
      up: 'KeyE',
      down: 'KeyD',
      left: 'KeyS',
      right: 'KeyF',
      kick: 'Space',
      altKick: 'KeyA',
      switchPlayer: 'KeyW',
      pause: 'KeyP',
    },
    allowArrowsForP1: true,
  },
];

const STORAGE_KEY = 'footverse27_controls_v1';
const LEGACY_STORAGE_KEY = 'touchline27_controls_v1';

let controlsPersistenceEnabled = false;

export function setControlsPersistenceEnabled(enabled: boolean): void {
  controlsPersistenceEnabled = enabled;
}

export function loadControls(): ControlBindings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CONTROLS);
    const parsed = JSON.parse(raw) as Partial<ControlBindings>;
    if (!localStorage.getItem(STORAGE_KEY)) {
      localStorage.setItem(STORAGE_KEY, raw);
    }
    return {
      p1: { ...DEFAULT_CONTROLS.p1, ...(parsed.p1 ?? {}) },
      p2: { ...DEFAULT_CONTROLS.p2, ...(parsed.p2 ?? {}) },
      allowArrowsForP1: typeof parsed.allowArrowsForP1 === 'boolean' ? parsed.allowArrowsForP1 : true,
    };
  } catch {
    return structuredClone(DEFAULT_CONTROLS);
  }
}

export function saveControls(bindings: ControlBindings): void {
  if (!controlsPersistenceEnabled) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    // ignore storage errors
  }
}

export function formatKeyCode(code: string): string {
  if (!code) return 'Unbound';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;

  const map: Record<string, string> = {
    Space: 'Space',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Enter: 'Enter',
    NumpadEnter: 'Enter',
    ShiftLeft: 'L Shift',
    ShiftRight: 'R Shift',
    ControlLeft: 'L Ctrl',
    ControlRight: 'R Ctrl',
    AltLeft: 'L Alt',
    AltRight: 'R Alt',
    Slash: '/',
    Backslash: '\\',
    Period: '.',
    Comma: ',',
    Semicolon: ';',
    Quote: "'",
    BracketLeft: '[',
    BracketRight: ']',
    Minus: '-',
    Equal: '=',
    Tab: 'Tab',
    Backspace: 'Bksp',
  };
  return map[code] ?? code;
}

export function findControlConflicts(bindings: ControlBindings): string[] {
  const conflicts: string[] = [];
  const p1Seen = new Map<string, string>();
  for (const [action, code] of Object.entries(bindings.p1)) {
    if (!code) continue;
    const prev = p1Seen.get(code);
    if (prev) conflicts.push(`Player 1: ${formatKeyCode(code)} is assigned to both ${labelForAction(prev)} and ${labelForAction(action)}.`);
    else p1Seen.set(code, action);
  }

  const p2Seen = new Map<string, string>();
  for (const [action, code] of Object.entries(bindings.p2)) {
    if (!code) continue;
    const prev = p2Seen.get(code);
    if (prev) conflicts.push(`Player 2: ${formatKeyCode(code)} is assigned to both ${labelForAction(prev)} and ${labelForAction(action)}.`);
    else p2Seen.set(code, action);
  }

  // Check overlap between P1 and P2 for Local 2P
  for (const [a1, c1] of Object.entries(bindings.p1)) {
    if (a1 === 'pause' || a1 === 'switchPlayer') continue;
    for (const [a2, c2] of Object.entries(bindings.p2)) {
      if (c1 && c1 === c2) {
        conflicts.push(`Local 2P overlap: ${formatKeyCode(c1)} is used by P1 ${labelForAction(a1)} and P2 ${labelForAction(a2)}.`);
      }
    }
  }
  return conflicts.slice(0, 3);
}

function labelForAction(action: string): string {
  const labels: Record<string, string> = {
    up: 'Move Up',
    down: 'Move Down',
    left: 'Move Left',
    right: 'Move Right',
    kick: 'Kick',
    altKick: 'Alt Kick',
    switchPlayer: 'Switch Player',
    pause: 'Pause',
  };
  return labels[action] ?? action;
}
