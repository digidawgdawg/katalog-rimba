import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";

const COLORS: Record<string, string> = {
  bg:"--bg", surface:"--surface", surface2:"--surface-2", text:"--text", textMuted:"--text-muted", textDim:"--text-dim",
  gold:"--accent", goldLight:"--gold-light", goldDim:"--leaf", border:"--border",
};
export const APPEARANCE_VARIABLES = [...Object.values(COLORS), "--accent-soft", "--font-display"];
export function appearanceVariables(style: Appearance): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const [key, property] of Object.entries(COLORS)) {
    const value = style.palette?.[key];
    if (value && /^#[0-9a-fA-F]{6}$/.test(value)) variables[property] = value;
  }
  if (variables["--gold-light"]) variables["--accent-soft"] = variables["--gold-light"];
  if (!style.palette && style.accent && /^#[0-9a-fA-F]{6}$/.test(style.accent)) variables["--accent"] = style.accent;
  if (style.fontFamily && style.fontFamily.length < 180 && !/[;{}<>]/.test(style.fontFamily)) variables["--font-display"] = style.fontFamily;
  else if (style.font === "modern") variables["--font-display"] = "Mazzard, Arial, sans-serif";
  return variables;
}
