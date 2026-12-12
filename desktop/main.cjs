const { app, BrowserWindow, ipcMain, safeStorage } = require('electron');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const API_KEY_FILE = 'gemini-api-key.bin';

function getApiKeyFilePath() {
  return path.join(app.getPath('userData'), API_KEY_FILE);
}

function requireSecureStorage() {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows güvenli depolama özelliği kullanılamıyor.');
  }
}

ipcMain.handle('appai:api-key:get', async () => {
  requireSecureStorage();
  try {
    const encryptedKey = await fs.promises.readFile(getApiKeyFilePath());
    return safeStorage.decryptString(encryptedKey);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw new Error('Gemini API anahtarı güvenli depodan okunamadı.');
  }
});

ipcMain.handle('appai:api-key:set', async (_event, apiKey) => {
  if (typeof apiKey !== 'string' || apiKey.length === 0) {
    throw new Error('Geçerli bir Gemini API anahtarı gir.');
  }
  requireSecureStorage();
  const encryptedKey = safeStorage.encryptString(apiKey);
  const filePath = getApiKeyFilePath();
  const temporaryPath = `${filePath}.tmp`;
  await fs.promises.writeFile(temporaryPath, encryptedKey);
  await fs.promises.rename(temporaryPath, filePath);
});

ipcMain.handle('appai:api-key:delete', async () => {
  try {
    await fs.promises.unlink(getApiKeyFilePath());
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw new Error('Gemini API anahtarı güvenli depodan silinemedi.');
    }
  }
});

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function startAppServer() {
  const webRoot = app.isPackaged
    ? path.join(process.resourcesPath, 'dist')
    : path.join(__dirname, '..', 'dist');

  const server = http.createServer((request, response) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    } catch {
      response.writeHead(400).end('Bad request');
      return;
    }

    const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    let filePath = path.resolve(webRoot, relativePath);
    if (filePath !== webRoot && !filePath.startsWith(`${webRoot}${path.sep}`)) {
      response.writeHead(403).end('Forbidden');
      return;
    }

    fs.stat(filePath, (error, stats) => {
      if (!error && stats.isDirectory()) filePath = path.join(filePath, 'index.html');
      fs.readFile(filePath, (readError, contents) => {
        if (readError) {
          response.writeHead(404).end('Not found');
          return;
        }
        response.writeHead(200, {
          'Content-Type': contentTypes[path.extname(filePath)] || 'application/octet-stream',
          'X-Content-Type-Options': 'nosniff',
        });
        response.end(contents);
      });
    });
  });

  server.listen(0, '127.0.0.1');
  return server;
}

async function createWindow(server) {
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const address = server.address();
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  await window.loadURL(`http://127.0.0.1:${address.port}`);
}

app.whenReady().then(async () => {
  const server = startAppServer();
  try {
    await createWindow(server);
  } catch (error) {
    console.error('Unable to start AppAI:', error);
    server.close();
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
