export function readingProgress(scrollTop, scrollHeight, clientHeight) {
  const range = scrollHeight - clientHeight;
  return range > 0 ? Math.min(1, Math.max(0, scrollTop / range)) : 0;
}

export function activeSection(offsets, scrollTop, viewport) {
  let active = offsets[0]?.id ?? '';
  for (const section of offsets) {
    if (section.top <= scrollTop + viewport * .3) active = section.id;
    else break;
  }
  return active;
}

export function sectionFromHash(hash, ids, prefix = 'iv') {
  if (!/^[a-z]{1,8}$/.test(prefix)) return null;
  const match = new RegExp('^#' + prefix + '-([a-z][a-z0-9-]{0,39})$').exec(hash);
  return match && ids.includes(match[1]) ? match[1] : null;
}

