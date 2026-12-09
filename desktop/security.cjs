const path = require('node:path');

const EXTERNAL_HOSTS = new Set([
  'github.com', 'wardstarbird.github.io', 'www.microsoft.com', 'microsoft.com',
  'learn.microsoft.com', 'attack.mitre.org', 'cloud.google.com',
]);

function isInternalUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'glasshouse:' && url.hostname === 'game'
      && !url.port && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isAllowedExternalUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password
      && (!url.port || url.port === '443') && EXTERNAL_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function resolveAssetPath(value, root) {
  if (!isInternalUrl(value)) throw new Error('Unapproved application URL.');
  const decoded = decodeURIComponent(new URL(value).pathname);
  if (decoded.includes('\\') || decoded.includes('\0')) throw new Error('Invalid asset path.');
  const name = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const filename = path.resolve(root, name);
  const relative = path.relative(root, filename);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error('Asset path escapes the application.');
  }
  return filename;
}

function canWriteClipboard(permission, url) {
  return permission === 'clipboard-sanitized-write' && isInternalUrl(url);
}

module.exports = { isInternalUrl, isAllowedExternalUrl, resolveAssetPath, canWriteClipboard };
