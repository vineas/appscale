const { contextBridge, ipcRenderer } = require('electron');

function createAPI(table) {
  return {
    tambah: (data) => ipcRenderer.invoke(`${table}-tambah`, data),
    getAll: () => ipcRenderer.invoke(`${table}-get-all`),
    cari: (keyword) => ipcRenderer.invoke(`${table}-cari`, keyword),
    update: (id, data) => ipcRenderer.invoke(`${table}-update`, id, data),
    hapus: (id) => ipcRenderer.invoke(`${table}-hapus`, id),
  };
}

contextBridge.exposeInMainWorld('api', {
  penimbangan: createAPI('penimbangan'),
  barang: createAPI('barang'),
  supplier: createAPI('supplier'),
  transporter: createAPI('transporter'),
  company: createAPI('company'),
  onScaleData: (callback) => ipcRenderer.on('scale-data', (event, data) => callback(data)),
  onScaleStatus: (callback) => ipcRenderer.on('scale-status', (event, status) => callback(status)),
  connectScale: (config) => ipcRenderer.invoke('scale-connect', config)
});
