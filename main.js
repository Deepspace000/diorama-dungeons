'use strict';
// Diorama Dungeons: Pocket Quests — desktop shell.
// Opens a dungeon window. Later this process will also own the game simulation,
// so runs carry on whether or not their window is open.

const { app, BrowserWindow, protocol, net, ipcMain } = require('electron');
const os = require('os');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = __dirname;
const arg = (name) => {
  const hit = process.argv.find((s) => s.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};

// Testing aids: --shot=<file.png> saves a picture of the window and quits,
// --shot-delay=<ms> sets how long to wait first, --query=<a=b&c=d> is passed to the page.
const shotPath = arg('shot');
const shotDelay = Number(arg('shot-delay') || 1500);
const query = arg('query');
if (shotPath) app.setPath('userData', path.join(app.getPath('temp'), 'diorama-dungeons-test'));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');     // sound without a first click

// Saved progress lives in the user's home folder, well away from anything Windows may redirect.
// Test runs (--shot) use a throwaway folder so they can never touch a real save.
const saveDir = shotPath ? path.join(os.tmpdir(), 'diorama-dungeons-test') : path.join(os.homedir(), '.diorama-dungeons');
const saveFile = path.join(saveDir, 'save.json');
ipcMain.handle('save:load', () => { try { return JSON.parse(fs.readFileSync(saveFile, 'utf8')); } catch { return null; } });
ipcMain.handle('music:list', () => { try { return fs.readdirSync(path.join(ROOT, 'assets', 'music')); } catch { return []; } });
ipcMain.handle('save:store', (event, data) => {
  fs.mkdirSync(saveDir, { recursive: true });
  fs.writeFileSync(saveFile + '.tmp', JSON.stringify(data, null, 2));
  fs.renameSync(saveFile + '.tmp', saveFile);
  return true;
});

// The game's own files are served under game://app/ so pages can load modules and images.
protocol.registerSchemesAsPrivileged([
  { scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function openDungeonWindow() {
  const win = new BrowserWindow({
    width: Number(arg('width') || 1280),
    height: Number(arg('height') || 720),
    useContentSize: true,
    backgroundColor: '#000000',
    title: 'Diorama Dungeons: Pocket Quests',
    autoHideMenuBar: true,
    show: false,
    webPreferences: { contextIsolation: true, backgroundThrottling: false, preload: path.join(ROOT, 'preload.js') },
  });
  win.webContents.on('console-message', (m) => {
    console.log(`[page:${m.level}] ${m.message} (${path.basename(String(m.sourceId || ''))}:${m.lineNumber})`);
  });
  win.once('ready-to-show', () => (shotPath ? win.showInactive() : win.show()));
  win.loadURL('game://app/' + (arg('page') || 'src/dungeon.html') + (query ? '?' + query : ''));

  if (shotPath) {
    // wait until the page has really drawn some frames, then a little longer, then take the picture
    win.webContents.once('did-finish-load', async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 120; i++) {
        if ((await win.webContents.executeJavaScript('window.__frames || 0')) >= 5) break;
        await sleep(250);
      }
      await sleep(shotDelay);
      const image = await win.webContents.capturePage();
      fs.mkdirSync(path.dirname(path.resolve(shotPath)), { recursive: true });
      fs.writeFileSync(path.resolve(shotPath), image.toPNG());
      app.quit();
    });
  }
  return win;
}

app.whenReady().then(() => {
  protocol.handle('game', (request) => {
    const rel = decodeURIComponent(new URL(request.url).pathname);
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  openDungeonWindow();
});

app.on('window-all-closed', () => app.quit());
