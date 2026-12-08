'use strict';

// Golden Farm for Windows - a thin Electron shell around the same web game.
// The game files are copied into ./app by prepare-app.js at build time and are
// served from a fixed app:// origin so the game's localStorage save is stable.

const { app, BrowserWindow, Menu, shell, protocol, net, screen } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const SCHEME = 'app';
const HOST = 'game';
const START_URL = SCHEME + '://' + HOST + '/index.html';
const APP_DIR = path.join(__dirname, 'app');
const WINDOW_TITLE = 'المزرعة الذهبية';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.txt': 'text/plain; charset=utf-8'
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
  }
]);

// Some old Windows machines have GPU drivers Chromium refuses; without a
// software WebGL fallback the game would show an empty canvas.
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');

let mainWindow = null;

function fileForRequest(requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl).pathname);
  } catch (err) {
    return null;
  }
  if (!pathname || pathname === '/') pathname = '/index.html';
  const target = path.normalize(path.join(APP_DIR, pathname));
  const root = APP_DIR + path.sep;
  if (target !== APP_DIR && !target.startsWith(root)) return null;
  return target;
}

function registerProtocol() {
  protocol.handle(SCHEME, async (request) => {
    const filePath = fileForRequest(request.url);
    if (!filePath) return new Response('Not found', { status: 404 });
    let response;
    try {
      response = await net.fetch(pathToFileURL(filePath).toString());
    } catch (err) {
      return new Response('Not found', { status: 404 });
    }
    const type = MIME[path.extname(filePath).toLowerCase()];
    if (!type || response.status !== 200) return response;
    const headers = new Headers(response.headers);
    headers.set('content-type', type);
    return new Response(response.body, { status: 200, headers });
  });
}

function buildMenu() {
  const template = [
    {
      label: 'اللعبة',
      submenu: [
        {
          label: 'شاشة كاملة (F11)',
          accelerator: 'F11',
          click: () => {
            if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
          }
        },
        { label: 'إعادة تحميل (F5)', accelerator: 'F5', click: () => mainWindow && mainWindow.reload() },
        { type: 'separator' },
        { label: 'خروج', role: 'quit' }
      ]
    },
    {
      label: 'العرض',
      submenu: [
        { label: 'تكبير', role: 'zoomIn' },
        { label: 'تصغير', role: 'zoomOut' },
        { label: 'الحجم الطبيعي', role: 'resetZoom' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  // The game is built for a phone screen, so the window opens tall and narrow,
  // sized to fit whatever display the machine has.
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.min(560, Math.max(420, workArea.width - 80));
  const height = Math.min(940, Math.max(560, workArea.height - 80));

  mainWindow = new BrowserWindow({
    width: width,
    height: height,
    minWidth: 360,
    minHeight: 480,
    center: true,
    backgroundColor: '#0e170f',
    title: WINDOW_TITLE,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(SCHEME + '://' + HOST + '/')) return;
    event.preventDefault();
    if (/^https?:/i.test(url)) shell.openExternal(url);
  });

  mainWindow.loadURL(START_URL);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.setAppUserModelId('com.adhamsayed.goldenfarm');

  app.whenReady().then(() => {
    registerProtocol();
    buildMenu();
    createWindow();
  });

  app.on('window-all-closed', () => app.quit());
}
