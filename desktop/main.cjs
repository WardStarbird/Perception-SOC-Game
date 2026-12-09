const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, dialog, Menu, net, protocol, screen, session, shell } = require('electron');
const { isInternalUrl, isAllowedExternalUrl, resolveAssetPath, canWriteClipboard } = require('./security.cjs');

protocol.registerSchemesAsPrivileged([{
  scheme: 'glasshouse',
  privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true },
}]);

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'self'; frame-ancestors 'none'";
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};
let window;

async function openSourceLink(url) {
  if (!isAllowedExternalUrl(url)) {
    console.warn('Blocked an unapproved external link.');
    await dialog.showMessageBox(window, {
      type: 'warning', message: 'This link was blocked.',
      detail: 'Only approved HTTPS intelligence and project links open from this preview.',
    });
    return;
  }
  try {
    await shell.openExternal(url);
  } catch (error) {
    console.error('Unable to open the source link.', error);
    dialog.showErrorBox('Link unavailable', 'The source link could not be opened in your default browser.');
  }
}

function createWindow() {
  const area = screen.getPrimaryDisplay().workAreaSize;
  window = new BrowserWindow({
    width: Math.min(1440, area.width), height: Math.min(940, area.height),
    minWidth: Math.min(1024, area.width), minHeight: Math.min(680, area.height),
    title: 'GLASSHOUSE / Signal War', backgroundColor: '#07111f',
    icon: path.join(app.getAppPath(), 'dist', 'brand', 'icon.png'),
    show: false, autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false, contextIsolation: true, sandbox: true,
      webSecurity: true, allowRunningInsecureContent: false,
    },
  });
  window.once('ready-to-show', () => window.show());
  window.on('closed', () => { window = null; });
  window.webContents.setWindowOpenHandler(({ url }) => {
    void openSourceLink(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (isInternalUrl(url)) return;
    event.preventDefault();
    void openSourceLink(url);
  });
  window.webContents.on('will-attach-webview', (event) => {
    event.preventDefault();
    console.warn('Blocked an embedded browser view.');
  });
  window.webContents.on('render-process-gone', (_event, details) => {
    if (details.reason === 'clean-exit') return;
    console.error('The game renderer stopped.', details.reason);
    dialog.showErrorBox('Game renderer stopped', 'Close and reopen the game. If this repeats, check that graphics acceleration is available.');
  });
  window.webContents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    console.error('The bundled game failed to load.', code, description);
    dialog.showErrorBox('Game unavailable', 'The bundled game could not load. Download a fresh copy from the project release page.');
  });
  window.loadURL('glasshouse://game/').catch((error) => {
    console.error('Unable to open the game window.', error);
    dialog.showErrorBox('Game unavailable', 'The game window could not open.');
    app.quit();
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.whenReady().then(() => {
    app.setAppUserModelId('io.github.wardstarbird.glasshouse');
    Menu.setApplicationMenu(null);
    session.defaultSession.setPermissionRequestHandler((contents, permission, callback) => callback(canWriteClipboard(permission, contents?.getURL())));
    session.defaultSession.setPermissionCheckHandler((contents, permission) => canWriteClipboard(permission, contents?.getURL()));
    const root = path.join(app.getAppPath(), 'dist');
    protocol.handle('glasshouse', async (request) => {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        console.warn('Blocked an unsupported asset request method.');
        return new Response('Method not allowed', { status: 405 });
      }
      let filename;
      try {
        filename = resolveAssetPath(request.url, root);
      } catch (error) {
        console.warn('Blocked an invalid local asset request.', error.message);
        return new Response('Not found', { status: 404 });
      }
      try {
        const resource = await net.fetch(pathToFileURL(filename).toString());
        const headers = new Headers(resource.headers);
        headers.set('Content-Security-Policy', CSP);
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('Content-Type', MIME[path.extname(filename)] ?? 'application/octet-stream');
        return new Response(request.method === 'HEAD' ? null : resource.body, { status: resource.status, headers });
      } catch (error) {
        console.error('Unable to read a bundled game asset.', error.message);
        return new Response('Asset unavailable', { status: 404 });
      }
    });
    createWindow();
    app.on('activate', () => { if (!window) createWindow(); });
  }).catch((error) => {
    console.error('Desktop startup failed.', error);
    dialog.showErrorBox('GLASSHOUSE could not start', 'The desktop preview could not initialize. Try the browser version or download a fresh release.');
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
}
