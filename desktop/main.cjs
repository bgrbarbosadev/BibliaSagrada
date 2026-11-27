// Versão Windows: exibe o mesmo app web (app/dist) em uma janela própria, sem servidor
const { app, BrowserWindow, net, protocol, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const ROOT = app.isPackaged ? path.join(process.resourcesPath, 'www') : path.join(__dirname, '..', 'app', 'dist')
const HOME = 'app://biblia/'

// esquema próprio: mantém os caminhos absolutos do app e guarda notas e marcações
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
])

function serve(request) {
  const { pathname } = new URL(request.url)
  const requested = path.normalize(path.join(ROOT, decodeURIComponent(pathname)))
  const isFile = requested.startsWith(ROOT + path.sep) && fs.existsSync(requested) && fs.statSync(requested).isFile()
  // rotas como /ler/ARC/GEN/1 abrem o index; arquivo inexistente é erro
  if (!isFile && path.extname(pathname)) return new Response('Não encontrado', { status: 404 })
  const file = isFile ? requested : path.join(ROOT, 'index.html')
  return net.fetch(pathToFileURL(file).toString(), { headers: request.headers })
}

// WhatsApp, e-mail e outros links externos abrem no programa padrão do Windows
function openOutside(url) {
  if (/^(https?|mailto):/i.test(url)) shell.openExternal(url)
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 380,
    minHeight: 560,
    title: 'Bíblia Sagrada',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  window.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(HOME)) return
    event.preventDefault()
    openOutside(url)
  })
  window.loadURL(HOME)
}

// abrir de novo apenas traz a janela existente para a frente
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows()
    if (window) {
      if (window.isMinimized()) window.restore()
      window.focus()
    }
  })
  app.whenReady().then(() => {
    protocol.handle('app', serve)
    createWindow()
  })
  app.on('window-all-closed', () => app.quit())
}
