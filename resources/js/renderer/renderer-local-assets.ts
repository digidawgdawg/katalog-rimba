export const ASSET_BASE = process.env.NEXT_PUBLIC_THEME_ASSET_BASE || '/images';
export const asset = (file: string) => `${ASSET_BASE}/${file}`;
