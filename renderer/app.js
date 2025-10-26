// Konfigurasi untuk setiap halaman
const pageConfigs = {
    barang: {
        kodeField: 'kode_barang',
        namaField: 'nama_barang',
        api: window.api.barang
    },
    supplier: {
        kodeField: 'kode_supplier',
        namaField: 'nama_supplier',
        api: window.api.supplier
    },
    transporter: {
        kodeField: 'kode_transporter',
        namaField: 'nama_transporter',
        api: window.api.transporter
    },
    penimbangan: {
        kodeField: 'no_record',
        namaField: 'nama_operator',
        api: window.api.penimbangan
    },
    company: {
        kodeField: 'company_name',
        namaField: 'province',
        api: window.api.company
    }
};

let currentPage = 'penimbangan';

document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();

  // Load data sesuai halaman aktif
  loadData(currentPage);

  // ====== TIMBANGAN (Real-time display) ======
  const indicatorDisplay = document.getElementById('indicator-display');
  const timbangButton = document.getElementById('btn-timbang');

  // Update berat dari indikator
  window.api.onScaleData((data) => {
    const berat = parseFloat(data.replace(/[^\d.]/g, '')) || 0;
    indicatorDisplay.textContent = berat.toFixed(2);
  });

  // Reset display jika koneksi terputus
  window.api.onScaleStatus((status) => {
    indicatorDisplay.textContent = status.connected
      ? indicatorDisplay.textContent
      : '0.00';
  });

  // Aksi tombol timbang
  timbangButton.addEventListener('click', () => {
    const beratSekarang = indicatorDisplay.textContent;
    alert(`Berat direkam: ${beratSekarang} kg`);
    // TODO: window.api.penimbangan.insert({ berat: parseFloat(beratSekarang) })
  });
});



// Setup event listeners untuk semua form dan search
function setupEventListeners() {
  Object.keys(pageConfigs).forEach(pageName => {
    // Form submit listener
    const form = document.getElementById(`form-${pageName}`);
    if (form) {
      form.addEventListener('submit', (e) => handleSubmit(e, pageName));
    }

    // Search input listener
    const searchInput = document.getElementById(`search-${pageName}`);
    if (searchInput) {
      searchInput.addEventListener('input', (e) => handleSearch(e, pageName));
    }

    // Khusus halaman penimbangan
    if (pageName === 'penimbangan') {
      const timbangButton = document.getElementById('btn-timbang');
      const indicatorDisplay = document.getElementById('indicator-display');

      if (timbangButton && indicatorDisplay) {
        timbangButton.addEventListener('click', () => {
          const beratSekarang = indicatorDisplay.textContent;
          alert(`Berat direkam: ${beratSekarang} kg`);
          // TODO: window.api.penimbangan.insert({ berat: parseFloat(beratSekarang) })
        });
      }
    }
  });
}


// Fungsi untuk show page
function showPage(pageName, event = null) {
  // 🔹 1. Sembunyikan semua halaman
  document.querySelectorAll('.page').forEach(page => {
    page.classList.remove('active');
  });

  // 🔹 2. Hilangkan status aktif di semua tombol navigasi
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('active');
  });

  // 🔹 3. Tampilkan halaman yang dipilih
  const pageElement = document.getElementById(`page-${pageName}`);
  if (pageElement) {
    pageElement.classList.add('active');
  }

  // 🔹 4. Tandai tombol navigasi aktif (jika ada event)
  if (event && event.target) {
    event.target.classList.add('active');
  }

  // 🔹 5. Perbarui halaman aktif sekarang
  currentPage = pageName;

  // 🔹 6. Muat data untuk halaman tersebut
  loadData(pageName);

  // 🔹 7. Penyesuaian khusus untuk halaman penimbangan
  if (pageName === 'penimbangan') {
    const indicatorDisplay = document.getElementById('indicator-display');
    const timbangButton = document.getElementById('btn-timbang');

    if (indicatorDisplay && timbangButton) {
      // Update data berat real-time dari indikator
      window.api.onScaleData((data) => {
        const berat = parseFloat(data.replace(/[^\d.]/g, '')) || 0;
        indicatorDisplay.textContent = berat.toFixed(2);
      });

      window.api.onScaleStatus((status) => {
        if (!status.connected) {
          indicatorDisplay.textContent = '0.00';
        }
      });

      // Tombol timbang klik
      timbangButton.addEventListener('click', () => {
        const beratSekarang = indicatorDisplay.textContent;
        alert(`Berat direkam: ${beratSekarang} kg`);
        // TODO: Simpan ke database (window.api.penimbangan.tambah(...))
      });
    }
  }
}


// Fungsi generic untuk load data
async function loadData(pageName) {
    const config = pageConfigs[pageName];
    try {
        const result = await config.api.getAll();
        if (result.success) {
            renderTable(pageName, result.data);
        } else {
            console.error('Gagal memuat data:', result.error);
        }
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

// Fungsi untuk render tabel
function renderTable(pageName, data) {
    const tbody = document.getElementById(`table-body-${pageName}`);
    const config = pageConfigs[pageName];
    
    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="no-data">Tidak ada data</td></tr>';
        return;
    }

    tbody.innerHTML = data.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${item[config.kodeField]}</td>
            <td>${item[config.namaField]}</td>
            <td>
                <button class="btn-edit" onclick="editData('${pageName}', ${item.id})">Edit</button>
                <button class="btn-delete" onclick="hapusData('${pageName}', ${item.id})">Hapus</button>
            </td>
        </tr>
    `).join('');
}

// Fungsi untuk handle submit form
async function handleSubmit(e, pageName) {
    e.preventDefault();
    
    const config = pageConfigs[pageName];
    const editId = document.getElementById(`edit-id-${pageName}`).value;
    
    // Ambil data dari form - Sesuaikan dengan ID di HTML
    const data = {
        [config.kodeField]: getInputValue(pageName, config.kodeField),
        [config.namaField]: getInputValue(pageName, config.namaField),
        alamat: getInputValue(pageName, 'alamat'),
        kota: getInputValue(pageName, 'kota'),
        pic: getInputValue(pageName, 'pic'),
        telepon: getInputValue(pageName, 'telepon'),
        facsimile: getInputValue(pageName, 'facsimile'),
        // kategori: document.getElementById(`kategori-${pageName}`).value,
    };

    try {
        if (editId) {
            // Update
            const result = await config.api.update(parseInt(editId), data);
            if (result.success) {
                alert('Data berhasil diupdate!');
                resetForm(pageName);
                loadData(pageName);
            } else {
                alert('Gagal update data: ' + result.error);
            }
        } else {
            // Tambah baru
            const result = await config.api.tambah(data);
            if (result.success) {
                alert('Data berhasil ditambahkan!');
                document.getElementById(`form-${pageName}`).reset();
                loadData(pageName);
            } else {
                alert('Gagal menambah data: ' + result.error);
            }
        }
    } catch (error) {
        alert('Error: ' + error.message);
        console.error('Submit error:', error);
    }
}

// Helper function untuk ambil value input dengan mapping yang benar
function getInputValue(pageName, fieldName) {
    // Mapping khusus untuk field yang berbeda
    const mappings = {
        'barang': {
            'kode_barang': 'kode_barang',
            'nama_barang': 'nama_barang'
        },
        'supplier': {
            'kode_supplier': 'kode_supplier',
            'nama_supplier': 'nama_supplier',
            'alamat': 'alamat',
            'kota': 'kota',
            'pic': 'pic',
            'telepon': 'telepon',
            'facsimile': 'facsimile'

        },
        'transporter': {
            'kode_transporter': 'kode_transporter',
            'nama_transporter': 'nama_transporter'
        },
        'transaksiMasuk': {
            'kode_transaksi': 'kode_transaksi_masuk',
            'nama_transaksi': 'nama_transaksi_masuk'
        },
        'transaksiKeluar': {
            'kode_transaksi': 'kode_transaksi_keluar',
            'nama_transaksi': 'nama_transaksi_keluar'
        },
        'laporan': {
            'kode_laporan': 'kode_laporan',
            'nama_laporan': 'nama_laporan'
        }
    };

    const inputId = mappings[pageName][fieldName];
    const element = document.getElementById(inputId);
    return element ? element.value : '';
}

// Fungsi untuk handle search
async function handleSearch(e, pageName) {
    const keyword = e.target.value;
    const config = pageConfigs[pageName];
    
    try {
        if (keyword.trim() === '') {
            loadData(pageName);
            return;
        }

        const result = await config.api.cari(keyword);
        if (result.success) {
            renderTable(pageName, result.data);
        }
    } catch (error) {
        console.error('Search error:', error);
    }
}

// Fungsi untuk edit data
async function editData(pageName, id) {
    const config = pageConfigs[pageName];
    
    try {
        const result = await config.api.getAll();
        if (result.success) {
            const item = result.data.find(d => d.id === id);
            if (item) {
                // Isi form dengan data
                setInputValue(pageName, config.kodeField, item[config.kodeField]);
                setInputValue(pageName, config.namaField, item[config.namaField]);
                // document.getElementById(`kategori-${pageName}`).value = item.kategori || '';
                // document.getElementById(`jumlah-${pageName}`).value = item.jumlah;
                // document.getElementById(`satuan-${pageName}`).value = item.satuan || '';
                // document.getElementById(`harga-${pageName}`).value = item.harga;
                // document.getElementById(`lokasi-${pageName}`).value = item.lokasi || '';
                // document.getElementById(`keterangan-${pageName}`).value = item.keterangan || '';
                document.getElementById(`edit-id-${pageName}`).value = id;

                // Ubah tampilan form
                document.getElementById(`form-title-${pageName}`).textContent = 'Edit Data';
                document.getElementById(`btn-cancel-${pageName}`).style.display = 'block';
            }
        }
    } catch (error) {
        console.error('Edit error:', error);
    }
}

// Helper function untuk set value input
function setInputValue(pageName, fieldName, value) {
    const mappings = {
        'penimbangan': {
            'no_record': 'no_record',
            'no_kendaraan': 'no_kendaraan',
            'nama_sopir': 'nama_sopir',
            'nama_operator': 'nama_operator',
            'berat_timbang_masuk': 'berat_timbang_masuk',
            'waktu_timbang_masuk': 'waktu_timbang_masuk',
            'berat_timbang_keluar': 'berat_timbang_keluar',
            'waktu_timbang_keluar': 'waktu_timbang_keluar',
            'no_do_po': 'no_do_po',
            'id_barang': 'id_barang',
            'id_supplier': 'id_supplier',
            'id_transporter': 'id_transporter',
            'reflaksipersen': 'reflaksipersen',
            'reflaksiberat': 'reflaksiberat',
            'hargasatuan': 'hargasatuan',
            'netto': 'netto',
            'jumlahharga': 'jumlahharga'
        },
        'barang': {
            'kode_barang': 'kode_barang',
            'nama_barang': 'nama_barang'
        },
        'supplier': {
            'kode_supplier': 'kode_supplier',
            'nama_supplier': 'nama_supplier',
            'alamat': 'alamat',
            'kota': 'kota',
            'pic': 'pic',
            'telepon': 'telepon',
            'facsimile': 'facsimile'
        },
        'transporter': {
            'kode_transporter': 'kode_transporter',
            'nama_transporter': 'nama_transporter'
        },
        'transaksiMasuk': {
            'kode_transaksi': 'kode_transaksi_masuk',
            'nama_transaksi': 'nama_transaksi_masuk'
        },
        'transaksiKeluar': {
            'kode_transaksi': 'kode_transaksi_keluar',
            'nama_transaksi': 'nama_transaksi_keluar'
        },
        'laporan': {
            'kode_laporan': 'kode_laporan',
            'nama_laporan': 'nama_laporan'
        }
    };

    const inputId = mappings[pageName][fieldName];
    const element = document.getElementById(inputId);
    if (element) {
        element.value = value;
    }
}

// Fungsi untuk hapus data
async function hapusData(pageName, id) {
    if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) {
        return;
    }

    const config = pageConfigs[pageName];
    
    try {
        const result = await config.api.hapus(id);
        if (result.success) {
            alert('Data berhasil dihapus!');
            loadData(pageName);
        } else {
            alert('Gagal menghapus data: ' + result.error);
        }
    } catch (error) {
        alert('Error: ' + error.message);
        console.error('Delete error:', error);
    }
}

// Fungsi untuk reset form
function resetForm(pageName) {
    document.getElementById(`form-${pageName}`).reset();
    document.getElementById(`edit-id-${pageName}`).value = '';
    document.getElementById(`form-title-${pageName}`).textContent = 
        pageName === 'barang' ? 'Tambah Barang Baru' :
        pageName === 'supplier' ? 'Tambah Supplier Baru' :
        pageName === 'transporter' ? 'Tambah Transporter Baru' :
        pageName === 'transaksiMasuk' ? 'Tambah Transaksi Masuk' :
        pageName === 'transaksiKeluar' ? 'Tambah Transaksi Keluar' :
        'Tambah Laporan';
    document.getElementById(`btn-cancel-${pageName}`).style.display = 'none';
}

// Fungsi helper untuk format rupiah
function formatRupiah(angka) {
    return angka.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Expose fungsi ke global scope
window.showPage = showPage;
window.editData = editData;
window.hapusData = hapusData;
window.resetForm = resetForm;