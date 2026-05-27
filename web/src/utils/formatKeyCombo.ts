export function formatKeyCombo(keyCode: string, modifiers: string[]) {
  return [...modifiers, keyCode].join(" + ");
}
