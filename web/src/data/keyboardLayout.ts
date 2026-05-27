import type { KeyboardKey } from "@/types/keyboard";

export type KeyboardLayoutMode = "compact75" | "tkl87";

export const keyboardLayoutOptions: Array<{
  id: KeyboardLayoutMode;
  label: string;
  description: string;
}> = [
  {
    id: "compact75",
    label: "75%",
    description: "更紧凑，适合手机横屏和小屏操作。",
  },
  {
    id: "tkl87",
    label: "87键",
    description: "标准 TKL 结构，保留独立导航区和方向键区。",
  },
];

export const functionKeyGroups: KeyboardKey[][] = [
  [{ keyCode: "Escape", label: "Esc", width: 1 }],
  [
    { keyCode: "F1", label: "F1", width: 1 },
    { keyCode: "F2", label: "F2", width: 1 },
    { keyCode: "F3", label: "F3", width: 1 },
    { keyCode: "F4", label: "F4", width: 1 },
  ],
  [
    { keyCode: "F5", label: "F5", width: 1 },
    { keyCode: "F6", label: "F6", width: 1 },
    { keyCode: "F7", label: "F7", width: 1 },
    { keyCode: "F8", label: "F8", width: 1 },
  ],
  [
    { keyCode: "F9", label: "F9", width: 1 },
    { keyCode: "F10", label: "F10", width: 1 },
    { keyCode: "F11", label: "F11", width: 1 },
    { keyCode: "F12", label: "F12", width: 1 },
  ],
];

export const systemKeyGroup: KeyboardKey[] = [
  { keyCode: "PrintScreen", label: "PrtSc", width: 1 },
  { keyCode: "ScrollLock", label: "ScrLk", width: 1 },
  { keyCode: "Pause", label: "Pause", width: 1 },
];

export const mainKeyboardRows: KeyboardKey[][] = [
  [
    { keyCode: "Backquote", label: "`", secondaryLabel: "~", width: 1 },
    { keyCode: "Digit1", label: "1", secondaryLabel: "!", width: 1 },
    { keyCode: "Digit2", label: "2", secondaryLabel: "@", width: 1 },
    { keyCode: "Digit3", label: "3", secondaryLabel: "#", width: 1 },
    { keyCode: "Digit4", label: "4", secondaryLabel: "￥", width: 1 },
    { keyCode: "Digit5", label: "5", secondaryLabel: "%", width: 1 },
    { keyCode: "Digit6", label: "6", secondaryLabel: "^", width: 1 },
    { keyCode: "Digit7", label: "7", secondaryLabel: "&", width: 1 },
    { keyCode: "Digit8", label: "8", secondaryLabel: "*", width: 1 },
    { keyCode: "Digit9", label: "9", secondaryLabel: "（", width: 1 },
    { keyCode: "Digit0", label: "0", secondaryLabel: "）", width: 1 },
    { keyCode: "Minus", label: "-", secondaryLabel: "_", width: 1 },
    { keyCode: "Equal", label: "=", secondaryLabel: "+", width: 1 },
    { keyCode: "Backspace", label: "Backspace", width: 2 },
  ],
  [
    { keyCode: "Tab", label: "Tab", width: 1.5 },
    { keyCode: "KeyQ", label: "Q", width: 1 },
    { keyCode: "KeyW", label: "W", width: 1 },
    { keyCode: "KeyE", label: "E", width: 1 },
    { keyCode: "KeyR", label: "R", width: 1 },
    { keyCode: "KeyT", label: "T", width: 1 },
    { keyCode: "KeyY", label: "Y", width: 1 },
    { keyCode: "KeyU", label: "U", width: 1 },
    { keyCode: "KeyI", label: "I", width: 1 },
    { keyCode: "KeyO", label: "O", width: 1 },
    { keyCode: "KeyP", label: "P", width: 1 },
    { keyCode: "BracketLeft", label: "[", secondaryLabel: "{", width: 1 },
    { keyCode: "BracketRight", label: "]", secondaryLabel: "}", width: 1 },
    { keyCode: "Backslash", label: "\\", secondaryLabel: "|", width: 1.5 },
    { keyCode: "End", label: "End", width: 1 },
  ],
  [
    { keyCode: "CapsLock", label: "Caps", width: 1.75 },
    { keyCode: "KeyA", label: "A", width: 1 },
    { keyCode: "KeyS", label: "S", width: 1 },
    { keyCode: "KeyD", label: "D", width: 1 },
    { keyCode: "KeyF", label: "F", width: 1 },
    { keyCode: "KeyG", label: "G", width: 1 },
    { keyCode: "KeyH", label: "H", width: 1 },
    { keyCode: "KeyJ", label: "J", width: 1 },
    { keyCode: "KeyK", label: "K", width: 1 },
    { keyCode: "KeyL", label: "L", width: 1 },
    { keyCode: "Semicolon", label: ";", secondaryLabel: ":", width: 1 },
    { keyCode: "Quote", label: "'", secondaryLabel: "\"", width: 1 },
    { keyCode: "Enter", label: "Enter", width: 2.25 },
  ],
  [
    { keyCode: "ShiftLeft", label: "Shift", width: 2.25 },
    { keyCode: "KeyZ", label: "Z", width: 1 },
    { keyCode: "KeyX", label: "X", width: 1 },
    { keyCode: "KeyC", label: "C", width: 1 },
    { keyCode: "KeyV", label: "V", width: 1 },
    { keyCode: "KeyB", label: "B", width: 1 },
    { keyCode: "KeyN", label: "N", width: 1 },
    { keyCode: "KeyM", label: "M", width: 1 },
    { keyCode: "Comma", label: ",", secondaryLabel: "<", width: 1 },
    { keyCode: "Period", label: ".", secondaryLabel: ">", width: 1 },
    { keyCode: "Slash", label: "/", secondaryLabel: "?", width: 1 },
    { keyCode: "ShiftRight", label: "Shift", width: 2.75 },
  ],
  [
    { keyCode: "ControlLeft", label: "Ctrl", width: 1.25 },
    { keyCode: "MetaLeft", label: "Win", width: 1.25 },
    { keyCode: "AltLeft", label: "Alt", width: 1.25 },
    { keyCode: "Space", label: "Space", width: 6.25 },
    { keyCode: "AltRight", label: "Alt", width: 1.25 },
    { keyCode: "MetaRight", label: "Win", width: 1.25 },
    { keyCode: "ContextMenu", label: "Menu", width: 1.25 },
    { keyCode: "ControlRight", label: "Ctrl", width: 1.25 },
  ],
];

export const navigationRows: KeyboardKey[][] = [
  [
    { keyCode: "Insert", label: "Ins", width: 1 },
    { keyCode: "Home", label: "Home", width: 1 },
    { keyCode: "PageUp", label: "PgUp", width: 1 },
  ],
  [
    { keyCode: "Delete", label: "Del", width: 1 },
    { keyCode: "End", label: "End", width: 1 },
    { keyCode: "PageDown", label: "PgDn", width: 1 },
  ],
];

export const arrowCluster = {
  up: [{ keyCode: "ArrowUp", label: "Up", width: 1 }],
  down: [
    { keyCode: "ArrowLeft", label: "Left", width: 1 },
    { keyCode: "ArrowDown", label: "Down", width: 1 },
    { keyCode: "ArrowRight", label: "Right", width: 1 },
  ],
};

export const compact75FunctionKeyGroups: KeyboardKey[][] = [
  [{ keyCode: "Escape", label: "Esc", width: 1 }],
  [
    { keyCode: "F1", label: "F1", width: 1 },
    { keyCode: "F2", label: "F2", width: 1 },
    { keyCode: "F3", label: "F3", width: 1 },
    { keyCode: "F4", label: "F4", width: 1 },
  ],
  [
    { keyCode: "F5", label: "F5", width: 1 },
    { keyCode: "F6", label: "F6", width: 1 },
    { keyCode: "F7", label: "F7", width: 1 },
    { keyCode: "F8", label: "F8", width: 1 },
  ],
  [
    { keyCode: "F9", label: "F9", width: 1 },
    { keyCode: "F10", label: "F10", width: 1 },
    { keyCode: "F11", label: "F11", width: 1 },
    { keyCode: "F12", label: "F12", width: 1 },
  ],
  [
    { keyCode: "Delete", label: "Del", width: 1 },
  ],
];

export const compact75KeyboardRows: KeyboardKey[][] = [
  [
    { keyCode: "Backquote", label: "`", secondaryLabel: "~", width: 1 },
    { keyCode: "Digit1", label: "1", secondaryLabel: "!", width: 1 },
    { keyCode: "Digit2", label: "2", secondaryLabel: "@", width: 1 },
    { keyCode: "Digit3", label: "3", secondaryLabel: "#", width: 1 },
    { keyCode: "Digit4", label: "4", secondaryLabel: "￥", width: 1 },
    { keyCode: "Digit5", label: "5", secondaryLabel: "%", width: 1 },
    { keyCode: "Digit6", label: "6", secondaryLabel: "^", width: 1 },
    { keyCode: "Digit7", label: "7", secondaryLabel: "&", width: 1 },
    { keyCode: "Digit8", label: "8", secondaryLabel: "*", width: 1 },
    { keyCode: "Digit9", label: "9", secondaryLabel: "（", width: 1 },
    { keyCode: "Digit0", label: "0", secondaryLabel: "）", width: 1 },
    { keyCode: "Minus", label: "-", secondaryLabel: "_", width: 1 },
    { keyCode: "Equal", label: "=", secondaryLabel: "+", width: 1 },
    { keyCode: "Backspace", label: "Backspace", width: 2 },
    { keyCode: "Home", label: "Home", width: 1 },
  ],
  [
    { keyCode: "Tab", label: "Tab", width: 1.5 },
    { keyCode: "KeyQ", label: "Q", width: 1 },
    { keyCode: "KeyW", label: "W", width: 1 },
    { keyCode: "KeyE", label: "E", width: 1 },
    { keyCode: "KeyR", label: "R", width: 1 },
    { keyCode: "KeyT", label: "T", width: 1 },
    { keyCode: "KeyY", label: "Y", width: 1 },
    { keyCode: "KeyU", label: "U", width: 1 },
    { keyCode: "KeyI", label: "I", width: 1 },
    { keyCode: "KeyO", label: "O", width: 1 },
    { keyCode: "KeyP", label: "P", width: 1 },
    { keyCode: "BracketLeft", label: "[", secondaryLabel: "{", width: 1 },
    { keyCode: "BracketRight", label: "]", secondaryLabel: "}", width: 1 },
    { keyCode: "Backslash", label: "\\", secondaryLabel: "|", width: 1.5 },
    { keyCode: "End", label: "End", width: 1 },
  ],
  [
    { keyCode: "CapsLock", label: "Caps", width: 1.75 },
    { keyCode: "KeyA", label: "A", width: 1 },
    { keyCode: "KeyS", label: "S", width: 1 },
    { keyCode: "KeyD", label: "D", width: 1 },
    { keyCode: "KeyF", label: "F", width: 1 },
    { keyCode: "KeyG", label: "G", width: 1 },
    { keyCode: "KeyH", label: "H", width: 1 },
    { keyCode: "KeyJ", label: "J", width: 1 },
    { keyCode: "KeyK", label: "K", width: 1 },
    { keyCode: "KeyL", label: "L", width: 1 },
    { keyCode: "Semicolon", label: ";", secondaryLabel: ":", width: 1 },
    { keyCode: "Quote", label: "'", secondaryLabel: "\"", width: 1 },
    { keyCode: "Enter", label: "Enter", width: 2.5 },
    { keyCode: "PageUp", label: "PgUp", width: 1 },
  ],
  [
    { keyCode: "ShiftLeft", label: "Shift", width: 2.25 },
    { keyCode: "KeyZ", label: "Z", width: 1 },
    { keyCode: "KeyX", label: "X", width: 1 },
    { keyCode: "KeyC", label: "C", width: 1 },
    { keyCode: "KeyV", label: "V", width: 1 },
    { keyCode: "KeyB", label: "B", width: 1 },
    { keyCode: "KeyN", label: "N", width: 1 },
    { keyCode: "KeyM", label: "M", width: 1 },
    { keyCode: "Comma", label: ",", secondaryLabel: "<", width: 1 },
    { keyCode: "Period", label: ".", secondaryLabel: ">", width: 1 },
    { keyCode: "Slash", label: "/", secondaryLabel: "?", width: 1 },
    { keyCode: "ShiftRight", label: "Shift", width: 2 },
    { keyCode: "ArrowUp", label: "Up", width: 1 },
    { keyCode: "PageDown", label: "PgDn", width: 1 },
  ],
  [
    { keyCode: "ControlLeft", label: "Ctrl", width: 1.25 },
    { keyCode: "MetaLeft", label: "Win", width: 1.25 },
    { keyCode: "AltLeft", label: "Alt", width: 1.25 },
    { keyCode: "Space", label: "Space", width: 5.10 },
    { keyCode: "AltRight", label: "Alt", width: 1.25 },
    { keyCode: "MetaRight", label: "Win", width: 1.25 },
    { keyCode: "ContextMenu", label: "Menu", width: 1.25 },
    { keyCode: "ControlRight", label: "Ctrl", width: 1.25 },
    { keyCode: "ArrowLeft", label: "Left", width: 1 },
    { keyCode: "ArrowDown", label: "Down", width: 1 },
    { keyCode: "ArrowRight", label: "Right", width: 1 },
  ],
];

export const keyboardLayout: KeyboardKey[] = [
  ...functionKeyGroups.flat(),
  ...systemKeyGroup,
  ...mainKeyboardRows.flat(),
  ...navigationRows.flat(),
  ...arrowCluster.up,
  ...arrowCluster.down,
];

export const modifierKeyCodes = new Set([
  "ControlLeft",
  "ControlRight",
  "ShiftLeft",
  "ShiftRight",
  "AltLeft",
  "AltRight",
  "MetaLeft",
  "MetaRight",
]);
