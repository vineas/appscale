const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

const dbPath = path.join(app.getPath('userData'), 'gudang.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS barang (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kode_barang TEXT NOT NULL UNIQUE,
    nama_barang TEXT NOT NULL,
    tanggal_masuk TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS supplier (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kode_supplier TEXT NOT NULL UNIQUE,
    nama_supplier TEXT NOT NULL,
    alamat TEXT,
    kota TEXT,
    pic TEXT,
    telepon TEXT,
    facsimile TEXT
  );

  CREATE TABLE IF NOT EXISTS transporter (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kode_transporter TEXT NOT NULL UNIQUE,
    nama_transporter TEXT NOT NULL,
    tanggal_masuk TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS company (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    address TEXT,
    province TEXT,
    telephone TEXT,
    fax TEXT,
    maintenance DATE,
    url TEXT,
    tanggal_masuk TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS penimbangan (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    no_record TEXT NOT NULL UNIQUE,
    no_kendaraan TEXT NOT NULL,
    nama_sopir TEXT NOT NULL,
    nama_operator TEXT NOT NULL,
    berat_timbang_masuk INTEGER,
    waktu_timbang_masuk TEXT DEFAULT CURRENT_TIMESTAMP,
    berat_timbang_keluar INTEGER,
    waktu_timbang_keluar TEXT DEFAULT CURRENT_TIMESTAMP,
    no_do_po TEXT,
    id_barang INTEGER,
    id_supplier INTEGER,
    id_transporter INTEGER,
    reflaksipersen INTEGER,
    reflaksiberat INTEGER,
    hargasatuan INTEGER,
    netto INTEGER,
    jumlahharga INTEGER,
    FOREIGN KEY (id_barang) REFERENCES barang(id),
    FOREIGN KEY (id_supplier) REFERENCES supplier(id),
    FOREIGN KEY (id_transporter) REFERENCES transporter(id)
  );
`);

function createCRUD(tableName, kodeField, namaField) {
  return {
    tambah: (data) => {
      const stmt = db.prepare(`
        INSERT INTO ${tableName} (${kodeField}, ${namaField})
        VALUES (?, ?)
      `);
      return stmt.run(data[kodeField], data[namaField]);
    },
    getAll: () => db.prepare(`SELECT * FROM ${tableName} ORDER BY id ASC`).all(),
    getById: (id) => db.prepare(`SELECT * FROM ${tableName} WHERE id = ?`).get(id),
    cari: (keyword) => db.prepare(`
      SELECT * FROM ${tableName} 
      WHERE ${kodeField} LIKE ? OR ${namaField} LIKE ?
      ORDER BY id DESC
    `).all(`%${keyword}%`, `%${keyword}%`),
    update: (id, data) => db.prepare(`
      UPDATE ${tableName} 
      SET ${kodeField} = ?, ${namaField} = ?
      WHERE id = ?
    `).run(data[kodeField], data[namaField], id),
    hapus: (id) => db.prepare(`DELETE FROM ${tableName} WHERE id = ?`).run(id),
  };
}

// Export CRUD untuk setiap tabel
module.exports = {
  penimbangan: createCRUD("penimbangan", "no_record", "no_kendaraan", "nama_sopir", "nama_operator", "berat_timbang_masuk", "waktu_timbang_masuk", "berat_timbang_keluar", "waktu_timbang_keluar", "no_do_po", "id_barang", "id_supplier", "id_transporter", "reflaksipersen", "reflaksiberat", "hargasatuan", "netto", "jumlahharga"),
  barang: createCRUD("barang", "kode_barang", "nama_barang"),
  supplier: createCRUD("supplier", "kode_supplier", "nama_supplier", "alamat", "kota", "pic", "telepon", "facsimile"),
  transporter: createCRUD(
    "transporter",
    "kode_transporter",
    "nama_transporter"
  ),
};
