const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { isInternalUrl, isAllowedExternalUrl, resolveAssetPath, canWriteClipboard } = require('../desktop/security.cjs');

test('bundled game pages, scripts and encoded asset names resolve only below the asset root', () => {
  const root = path.resolve('test-game-assets');
  assert.equal(resolveAssetPath('glasshouse://game/', root), path.join(root, 'index.html'));
  assert.equal(resolveAssetPath('glasshouse://game/assets/game.js?v=1', root), path.join(root, 'assets', 'game.js'));
  assert.equal(resolveAssetPath('glasshouse://game/assets/a%20font.woff2', root), path.join(root, 'assets', 'a font.woff2'));
});

test('asset handling rejects encoded traversal, Windows separators, invalid hosts and filesystem URLs', () => {
  const root = path.resolve('test-game-assets');
  for (const url of [
    'glasshouse://game/%2e%2e%2fprivate.txt',
    'glasshouse://game/assets/%5c..%5cprivate.txt',
    'glasshouse://game/assets/a%00.js',
    'glasshouse://other/index.html',
    'glasshouse://user@game/index.html',
    'file:///C:/Windows/system.ini',
    'https://github.com/index.html',
  ]) assert.throws(() => resolveAssetPath(url, root), undefined, url);
});

test('external links require approved HTTPS hosts without credentials or alternate ports', () => {
  assert.equal(isAllowedExternalUrl('https://learn.microsoft.com/en-us/security/'), true);
  assert.equal(isAllowedExternalUrl('https://github.com/WardStarbird/Perception-SOC-Game/fork'), true);
  for (const url of [
    'javascript:alert(1)', 'file:///C:/Windows/system.ini', 'http://github.com/',
    'https://github.com.evil.example/', 'https://github.com:444/',
    'https://user:secret@github.com/', 'not a URL',
  ]) assert.equal(isAllowedExternalUrl(url), false, url);
  assert.equal(isInternalUrl('glasshouse://game/?review=1'), true);
  assert.equal(isInternalUrl('glasshouse://game:80/'), false);
});

test('feedback may write sanitized text only from the game; clipboard reads and other permissions remain denied', () => {
  assert.equal(canWriteClipboard('clipboard-sanitized-write', 'glasshouse://game/'), true);
  assert.equal(canWriteClipboard('clipboard-read', 'glasshouse://game/'), false);
  assert.equal(canWriteClipboard('media', 'glasshouse://game/'), false);
  assert.equal(canWriteClipboard('clipboard-sanitized-write', 'https://github.com/'), false);
  assert.equal(canWriteClipboard('clipboard-sanitized-write', undefined), false);
});
