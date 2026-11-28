export type InvitationAppearance = {
  accent?: string;
  font?: string;
  fontFamily?: string | null;
  palette?: Record<string, string> | null;
  animation?: boolean | null;
};

const COLORS: Record<string, string> = {
  bg: "--bg", surface: "--surface", surface2: "--surface-2", text: "--text",
  textMuted: "--text-muted", textDim: "--text-dim", gold: "--gold", goldLight: "--gold-light",
  goldDim: "--gold-dim", goldDeep: "--gold-deep", border: "--border",
};

export const APPEARANCE_VARIABLES = [...Object.values(COLORS), "--font-playfair", "--font-display"];

export function appearanceVariables(style: InvitationAppearance): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const [key, property] of Object.entries(COLORS)) {
    const value = style.palette?.[key];
    if (value && /^#[0-9a-fA-F]{6}$/.test(value)) variables[property] = value;
  }
  if (!style.palette && style.accent && /^#[0-9a-fA-F]{6}$/.test(style.accent)) {
    variables["--gold"] = style.accent;
    variables["--gold-light"] = style.accent;
  }
  if (style.fontFamily && style.fontFamily.length < 180 && !/[;{}<>]/.test(style.fontFamily)) {
    variables["--font-playfair"] = style.fontFamily;
    variables["--font-display"] = style.fontFamily;
  } else if (style.font === "modern") {
    variables["--font-playfair"] = "var(--font-inter)";
    variables["--font-display"] = "var(--font-inter), sans-serif";
  }
  return variables;
}
