export function buildCssVars(theme: { colors: Record<string, string> }): string {
  return ':root{' + Object.entries(theme.colors).filter(([key, value]) => /^[a-z][a-zA-Z0-9]{0,30}$/.test(key) && /^#[a-f\d]{6}$/i.test(value)).map(([key, value]) => `--${key}:${value}`).join(';') + '}';
}
