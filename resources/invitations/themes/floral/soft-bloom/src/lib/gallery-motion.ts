export const GALLERY_MOTION_DURATION = 4800;

export function galleryRows(count: number): number[][] {
  const indexes = Array.from({ length: count }, (_, index) => index);
  return count < 4 ? [indexes] : [indexes.slice(0, Math.ceil(count / 2)), indexes.slice(Math.ceil(count / 2))];
}

export function advanceGalleryRow(position: number, direction: number, maximum: number, delta: number, activeTime: number, row: number): { position: number; direction: number } {
  if (maximum <= 0) return { position: 0, direction: 1 };
  if (activeTime >= GALLERY_MOTION_DURATION) return { position, direction };
  if (activeTime < row * 900) return { position, direction };
  const edgeDistance = Math.min(position, maximum - position);
  const settle = Math.min(1, (GALLERY_MOTION_DURATION - activeTime) / 650);
  const speed = 16 * (.35 + .65 * Math.min(1, Math.max(0, edgeDistance) / 48)) * settle;
  const next = position + direction * Math.min(50, Math.max(0, delta)) * speed / 1000;
  if (next >= maximum) return { position: maximum, direction: -1 };
  if (next <= 0) return { position: 0, direction: 1 };
  return { position: next, direction };
}

