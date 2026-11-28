import test from 'node:test';
import assert from 'node:assert/strict';
import { isOriginalThemeImageFailure } from '../resources/js/renderer/source-preview-notice.mjs';

test('the preview reports failure of an original decorative CDN image', () => {
    assert.equal(isOriginalThemeImageFailure({ tagName: 'IMG', currentSrc: 'https://assets-themes.rimba.io/floral/kenangan/pavilion-romance/HeroPavilionFrame.webp' }), true);
});

test('unrelated resources and misleading CDN hostnames do not trigger the decorative-image warning', () => {
    for (const target of [null, { tagName: 'LINK', src: 'https://assets-themes.rimba.io/style.css' }, { tagName: 'IMG', src: '/local.webp' }, { tagName: 'IMG', src: 'https://assets-themes.rimba.io.evil.test/image.webp' }, { tagName: 'IMG', src: 'https://images.unsplash.com/photo.jpg' }]) {
        assert.equal(isOriginalThemeImageFailure(target), false);
    }
});
