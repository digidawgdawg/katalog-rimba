export function isOriginalThemeImageFailure(target) {
    if (target?.tagName !== 'IMG') return false;
    try {
        return new URL(target.currentSrc || target.src).origin === 'https://assets-themes.rimba.io';
    } catch {
        return false;
    }
}
