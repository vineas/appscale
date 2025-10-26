const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { SerialPort } = require('serialport');

let mainWindow;
let port; // variabel untuk port RS-232

function createWindow() {
  mainWindow = new BrowserWindow({
    fullscreen: true,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile('renderer/index.html');
  mainWindow.maximize();
}

let serialConfig = {
  path: 'COM1', // Ganti sesuai port timbangan kamu, misal: /dev/ttyUSB0 di Linux
  baudRate: 9600,
  dataBits: 8,
  stopBits: 1,
  parity: 'none'
};

function connectToScale() {
  try {
    port = new SerialPort(serialConfig);

    port.on('open', () => {
      console.log(`✅ Terhubung ke timbangan di ${serialConfig.path}`);
      mainWindow.webContents.send('scale-status', { connected: true });
    });

    port.on('data', (data) => {
      const weightString = data.toString().trim();
      // Kirim data berat ke renderer
      mainWindow.webContents.send('scale-data', weightString);
    });

    port.on('error', (err) => {
      console.error('❌ Error serial port:', err.message);
      mainWindow.webContents.send('scale-status', { connected: false, error: err.message });
    });

    port.on('close', () => {
      console.log('🔌 Port serial tertutup.');
      mainWindow.webContents.send('scale-status', { connected: false });
    });

  } catch (error) {
    console.error('Gagal membuka port serial:', error);
  }
}

// Handler untuk ubah konfigurasi port dari renderer (kalau mau setting manual)
ipcMain.handle('scale-connect', async (event, config) => {
  if (port && port.isOpen) port.close();
  serialConfig = { ...serialConfig, ...config };
  connectToScale();
  return { success: true, config: serialConfig };
});

// Jalankan koneksi otomatis saat app ready


app.whenReady().then(() => {
  const db = require('./database');
  connectToScale(); // otomatis konek ke port default


  // const db = require('./database');
  const tables = ['penimbangan', 'barang', 'supplier', 'transporter', 'company'];

  console.log("Daftar handler yang dibuat:");
  tables.forEach(table => {
    console.log(`${table}-get-all`);

    ipcMain.handle(`${table}-tambah`, async (event, data) => {
      try {
        const result = db[table].tambah(data);
        return { success: true, id: result.lastInsertRowid };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });

    ipcMain.handle(`${table}-get-all`, async () => {
      try {
        const data = db[table].getAll();
        return { success: true, data };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });

    ipcMain.handle(`${table}-cari`, async (event, keyword) => {
      try {
        const data = db[table].cari(keyword);
        return { success: true, data };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });

    ipcMain.handle(`${table}-update`, async (event, id, data) => {
      try {
        db[table].update(id, data);
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });

    ipcMain.handle(`${table}-hapus`, async (event, id) => {
      try {
        db[table].hapus(id);
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });
  });

  // ✅ Tambahkan handler IPC untuk setting port
  ipcMain.handle('serial-connect', async (event, settings) => {
    try {
      connectSerial(settings);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  createWindow();
});
