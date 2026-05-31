// ===================================
// MONTRA - script.js
// Aplikasi keuangan mahasiswa
// Dibuat untuk project web semester 4
// ===================================

// --- Data global ---
let transaksiList = [];
let budgetData = {};
let currentJenis = 'pemasukan';
let currentFilter = 'semua';
let currentChart = null;
let pieChartInstance = null;

// Kategori beserta emoji-nya
const kategoriEmoji = {
  'Makan': '🍔',
  'Kos': '🏠',
  'Transportasi': '🚗',
  'Kuota': '📶',
  'Kuliah': '📚',
  'Nongkrong': '☕',
  'Tabungan': '🐷',
  'Lainnya': '📦',
  'Pemasukan': '💰'
};

// Daftar kategori buat budget
const kategoriList = ['Makan', 'Kos', 'Transportasi', 'Kuota', 'Kuliah', 'Nongkrong', 'Tabungan'];

// ===================================
// INIT - pas halaman pertama dibuka
// ===================================
window.addEventListener('DOMContentLoaded', () => {
  // Cek apakah user sudah ada
  const namaUser = localStorage.getItem('montra_nama');

  if (namaUser) {
    // Langsung ke dashboard
    document.getElementById('onboarding').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    initApp();
  } else {
    // Tampilkan onboarding
    document.getElementById('onboarding').classList.remove('hidden');
  }

  // Setup dark mode dari localStorage
  if (localStorage.getItem('montra_dark') === 'true') {
    document.body.classList.add('dark');
    document.getElementById('darkModeIcon').textContent = '☀️';
  }

  // Set tanggal default di form tambah
  setDefaultDate();
});

// Tombol mulai di onboarding
document.getElementById('btnMulai').addEventListener('click', () => {
  const nama = document.getElementById('inputNama').value.trim();
  if (!nama) {
    // Kasih feedback kalau kosong
    document.getElementById('inputNama').focus();
    document.getElementById('inputNama').style.borderColor = 'var(--red)';
    setTimeout(() => {
      document.getElementById('inputNama').style.borderColor = '';
    }, 1500);
    return;
  }

  // Simpan nama ke localStorage
  localStorage.setItem('montra_nama', nama);

  // Animasi fade out onboarding
  const ob = document.getElementById('onboarding');
  ob.classList.add('fade-out');

  setTimeout(() => {
    ob.classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    initApp();
  }, 400);
});

// Tombol ganti nama (logout)
document.getElementById('btnLogout').addEventListener('click', () => {
  if (confirm('Reset nama pengguna? Data transaksi tidak akan dihapus.')) {
    localStorage.removeItem('montra_nama');
    location.reload();
  }
});

// Dark mode toggle
document.getElementById('btnDarkMode').addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  localStorage.setItem('montra_dark', isDark);
  document.getElementById('darkModeIcon').textContent = isDark ? '☀️' : '🌙';
});

// ===================================
// INIT APP
// ===================================
function initApp() {
  // Load data dari localStorage
  const savedTrx = localStorage.getItem('montra_transaksi');
  if (savedTrx) {
    transaksiList = JSON.parse(savedTrx);
  }

  const savedBudget = localStorage.getItem('montra_budget');
  if (savedBudget) {
    budgetData = JSON.parse(savedBudget);
  }

  updateDashboard();
  renderBudgetForm();
  renderBudgetProgress();
}

// ===================================
// DASHBOARD
// ===================================
function updateDashboard() {
  const nama = localStorage.getItem('montra_nama') || 'User';
  const now = new Date();
  const jam = now.getHours();

  // Sapaan berdasarkan jam
  let sapa = 'Selamat pagi';
  if (jam >= 11 && jam < 15) sapa = 'Selamat siang';
  else if (jam >= 15 && jam < 18) sapa = 'Selamat sore';
  else if (jam >= 18) sapa = 'Selamat malam';

  // Kalau sudah ada riwayat, ganti sapaan
  const sudahPernah = transaksiList.length > 0;
  if (sudahPernah) {
    document.getElementById('greetText').textContent = 'Selamat datang kembali,';
  } else {
    document.getElementById('greetText').textContent = sapa + ',';
  }

  document.getElementById('greetName').textContent = nama + ' 👋';

  // Tanggal hari ini
  const hariList = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const bulanList = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const tglStr = `${hariList[now.getDay()]},<br>${now.getDate()} ${bulanList[now.getMonth()]} ${now.getFullYear()}`;
  document.getElementById('greetDate').innerHTML = tglStr;

  // Hitung saldo, pemasukan, pengeluaran bulan ini
  const bulanIni = now.getMonth();
  const tahunIni = now.getFullYear();

  let totalPemasukan = 0;
  let totalPengeluaran = 0;

  transaksiList.forEach(trx => {
    const tglTrx = new Date(trx.tanggal);
    if (tglTrx.getMonth() === bulanIni && tglTrx.getFullYear() === tahunIni) {
      if (trx.jenis === 'pemasukan') {
        totalPemasukan += trx.nominal;
      } else {
        totalPengeluaran += trx.nominal;
      }
    }
  });

  const saldo = totalPemasukan - totalPengeluaran;

  // Update tampilan
  document.getElementById('totalSaldo').textContent = formatRupiah(saldo);
  document.getElementById('totalPemasukan').textContent = formatRupiah(totalPemasukan);
  document.getElementById('totalPengeluaran').textContent = formatRupiah(totalPengeluaran);

  // Render transaksi terbaru (5 aja)
  renderRecentTransactions();

  // Analisis otomatis
  generateAnalisis(totalPemasukan, totalPengeluaran);
}

// ===================================
// RENDER TRANSAKSI TERBARU (buat home)
// ===================================
function renderRecentTransactions() {
  const container = document.getElementById('recentList');
  const recent = [...transaksiList].slice(-5).reverse();

  if (recent.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">💸</span>
        <p>Belum ada transaksi nih</p>
        <small>Tap tombol + untuk mulai mencatat</small>
      </div>
    `;
    return;
  }

  container.innerHTML = '';
  recent.forEach(trx => {
    container.appendChild(buatCardTrx(trx, false)); // false = tidak ada tombol hapus
  });
}

// ===================================
// BUAT ELEMENT CARD TRANSAKSI
// ===================================
function buatCardTrx(trx, bisaHapus = true) {
  const card = document.createElement('div');
  card.className = 'trx-card';
  card.id = 'trx-' + trx.id;

  const emoji = kategoriEmoji[trx.kategori] || '📦';
  const tglFormatted = formatTanggal(trx.tanggal);
  const isIn = trx.jenis === 'pemasukan';

  card.innerHTML = `
    <div class="trx-icon ${isIn ? 'in' : 'out'}">${emoji}</div>
    <div class="trx-info">
      <div class="trx-name">${trx.nama}</div>
      <div class="trx-meta">${trx.kategori} • ${tglFormatted}</div>
    </div>
    <div class="trx-right">
      <span class="trx-amount ${isIn ? 'in' : 'out'}">
        ${isIn ? '+' : '-'}${formatRupiah(trx.nominal)}
      </span>
      ${bisaHapus ? `<button class="trx-del" onclick="hapusTrx('${trx.id}')">🗑️</button>` : ''}
    </div>
  `;

  return card;
}

// ===================================
// RENDER HISTORY (dengan filter)
// ===================================
function renderHistory(filter = 'semua') {
  const container = document.getElementById('historyList');

  // Filter data
  let filtered = [...transaksiList].reverse();

  if (filter === 'pemasukan') {
    filtered = filtered.filter(t => t.jenis === 'pemasukan');
  } else if (filter === 'pengeluaran') {
    filtered = filtered.filter(t => t.jenis === 'pengeluaran');
  } else if (filter !== 'semua') {
    // Filter berdasarkan kategori
    filtered = filtered.filter(t => t.kategori === filter);
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📋</span>
        <p>Tidak ada transaksi</p>
      </div>
    `;
    return;
  }

  container.innerHTML = '';
  filtered.forEach(trx => {
    container.appendChild(buatCardTrx(trx, true));
  });
}

// ===================================
// TAMBAH TRANSAKSI
// ===================================
function tambahTransaksi() {
  const nama = document.getElementById('namaTrx').value.trim();
  const nominal = parseFloat(document.getElementById('nominalTrx').value);
  const kategori = document.getElementById('kategoriTrx').value;
  const tanggal = document.getElementById('tanggalTrx').value;

  // Validasi
  if (!nama) {
    showToast('⚠️ Nama transaksi harus diisi!');
    document.getElementById('namaTrx').focus();
    return;
  }

  if (!nominal || nominal <= 0) {
    showToast('⚠️ Nominal harus lebih dari 0!');
    document.getElementById('nominalTrx').focus();
    return;
  }

  if (!tanggal) {
    showToast('⚠️ Tanggal harus diisi!');
    return;
  }

  // Buat objek transaksi baru
  const trxBaru = {
    id: Date.now().toString(),
    nama: nama,
    nominal: nominal,
    jenis: currentJenis,
    kategori: kategori,
    tanggal: tanggal
  };

  // Tambahin ke list
  transaksiList.push(trxBaru);
  simpanData();

  // Reset form
  document.getElementById('namaTrx').value = '';
  document.getElementById('nominalTrx').value = '';
  setDefaultDate();

  // Update tampilan
  updateDashboard();
  renderBudgetProgress();

  showToast('✅ Transaksi berhasil ditambahkan!');

  // Pindah ke halaman home
  switchPage('home');
}

// ===================================
// HAPUS TRANSAKSI
// ===================================
function hapusTrx(id) {
  const card = document.getElementById('trx-' + id);

  if (card) {
    // Animasi hapus
    card.classList.add('removing');
    setTimeout(() => {
      transaksiList = transaksiList.filter(t => t.id !== id);
      simpanData();
      updateDashboard();
      renderHistory(currentFilter);
      renderBudgetProgress();
    }, 300);
  }
}

// ===================================
// FILTER TRANSAKSI
// ===================================
function filterTrx(filter, btnEl) {
  currentFilter = filter;

  // Update tombol aktif
  document.querySelectorAll('.filter-chip').forEach(btn => btn.classList.remove('active'));
  btnEl.classList.add('active');

  renderHistory(filter);
}

// ===================================
// SET JENIS TRANSAKSI
// ===================================
function setJenis(jenis) {
  currentJenis = jenis;

  document.getElementById('btnPemasukan').classList.toggle('active', jenis === 'pemasukan');
  document.getElementById('btnPengeluaran').classList.toggle('active', jenis === 'pengeluaran');

  // Ubah kategori kalau pemasukan
  const select = document.getElementById('kategoriTrx');
  if (jenis === 'pemasukan') {
    // Tambah opsi pemasukan
    select.innerHTML = `
      <option value="Pemasukan">💰 Uang Kiriman</option>
      <option value="Tabungan">🐷 Dari Tabungan</option>
      <option value="Lainnya">📦 Lainnya</option>
    `;
  } else {
    select.innerHTML = `
      <option value="Makan">🍔 Makan</option>
      <option value="Kos">🏠 Kos</option>
      <option value="Transportasi">🚗 Transportasi</option>
      <option value="Kuota">📶 Kuota/Internet</option>
      <option value="Kuliah">📚 Kuliah</option>
      <option value="Nongkrong">☕ Nongkrong</option>
      <option value="Tabungan">🐷 Tabungan</option>
      <option value="Lainnya">📦 Lainnya</option>
    `;
  }
}

// ===================================
// BUDGET
// ===================================
function renderBudgetForm() {
  const grid = document.getElementById('budgetFormGrid');
  grid.innerHTML = '';

  kategoriList.forEach(kat => {
    const row = document.createElement('div');
    row.className = 'budget-input-row';

    const savedVal = budgetData[kat] || '';
    row.innerHTML = `
      <span class="budget-input-label">${kategoriEmoji[kat]} ${kat}</span>
      <input
        type="number"
        id="budget-${kat}"
        placeholder="Rp 0"
        value="${savedVal}"
        min="0"
      />
    `;
    grid.appendChild(row);
  });
}

function saveBudget() {
  kategoriList.forEach(kat => {
    const val = document.getElementById('budget-' + kat).value;
    budgetData[kat] = parseFloat(val) || 0;
  });

  localStorage.setItem('montra_budget', JSON.stringify(budgetData));
  renderBudgetProgress();
  showToast('💾 Budget berhasil disimpan!');
}

function renderBudgetProgress() {
  const container = document.getElementById('budgetProgressList');
  container.innerHTML = '';

  // Hitung pengeluaran per kategori bulan ini
  const now = new Date();
  const bulanIni = now.getMonth();
  const tahunIni = now.getFullYear();

  const pengeluaranPerKat = {};
  transaksiList.forEach(trx => {
    if (trx.jenis === 'pengeluaran') {
      const tglTrx = new Date(trx.tanggal);
      if (tglTrx.getMonth() === bulanIni && tglTrx.getFullYear() === tahunIni) {
        if (!pengeluaranPerKat[trx.kategori]) pengeluaranPerKat[trx.kategori] = 0;
        pengeluaranPerKat[trx.kategori] += trx.nominal;
      }
    }
  });

  let adaBudget = false;

  kategoriList.forEach(kat => {
    const budget = budgetData[kat] || 0;
    if (budget <= 0) return;

    adaBudget = true;
    const terpakai = pengeluaranPerKat[kat] || 0;
    const sisa = budget - terpakai;
    const pct = Math.min((terpakai / budget) * 100, 100);

    // Tentukan warna progress bar
    let barClass = 'safe';
    if (pct >= 90) barClass = 'over';
    else if (pct >= 70) barClass = 'warn';

    const card = document.createElement('div');
    card.className = 'budget-card';

    card.innerHTML = `
      <div class="budget-card-top">
        <span class="budget-category">${kategoriEmoji[kat]} ${kat}</span>
        <span class="budget-pct">${Math.round(pct)}%</span>
      </div>
      <div class="budget-bar-bg">
        <div class="budget-bar-fill ${barClass}" style="width: ${pct}%"></div>
      </div>
      <div class="budget-nums">
        <span>Terpakai: ${formatRupiah(terpakai)}</span>
        <span class="${sisa < 0 ? 'over-text' : ''}">
          ${sisa < 0 ? 'Lewat: ' + formatRupiah(Math.abs(sisa)) : 'Sisa: ' + formatRupiah(sisa)}
        </span>
      </div>
    `;

    container.appendChild(card);
  });

  if (!adaBudget) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🎯</span>
        <p>Belum ada budget</p>
        <small>Atur budget di atas dulu ya</small>
      </div>
    `;
  }
}

// ===================================
// GRAFIK / CHART
// ===================================
function renderChart(mode = 'bar') {
  const ctx = document.getElementById('mainChart').getContext('2d');
  const isDark = document.body.classList.contains('dark');
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const textColor = isDark ? '#94a3b8' : '#6b7280';

  // Destroy chart lama kalau ada
  if (currentChart) {
    currentChart.destroy();
    currentChart = null;
  }

  // Data 7 hari terakhir
  const labels = [];
  const pemasukanData = [];
  const pengeluaranData = [];
  const saldoData = [];

  const now = new Date();
  let saldoKumulatif = 0;

  // Hitung dulu semua saldo sebelum 7 hari lalu
  const batas = new Date(now);
  batas.setDate(batas.getDate() - 6);
  batas.setHours(0, 0, 0, 0);

  transaksiList.forEach(trx => {
    const tgl = new Date(trx.tanggal);
    if (tgl < batas) {
      if (trx.jenis === 'pemasukan') saldoKumulatif += trx.nominal;
      else saldoKumulatif -= trx.nominal;
    }
  });

  for (let i = 6; i >= 0; i--) {
    const tgl = new Date(now);
    tgl.setDate(tgl.getDate() - i);

    const tglStr = `${tgl.getDate()}/${tgl.getMonth() + 1}`;
    labels.push(tglStr);

    let p = 0, k = 0;
    transaksiList.forEach(trx => {
      const tglTrx = new Date(trx.tanggal);
      const samaTgl =
        tglTrx.getDate() === tgl.getDate() &&
        tglTrx.getMonth() === tgl.getMonth() &&
        tglTrx.getFullYear() === tgl.getFullYear();

      if (samaTgl) {
        if (trx.jenis === 'pemasukan') p += trx.nominal;
        else k += trx.nominal;
      }
    });

    pemasukanData.push(p);
    pengeluaranData.push(k);
    saldoKumulatif += p - k;
    saldoData.push(saldoKumulatif);
  }

  // Config chart berdasarkan mode
  let config;

  if (mode === 'bar') {
    config = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Pemasukan',
            data: pemasukanData,
            backgroundColor: 'rgba(34,197,94,0.7)',
            borderRadius: 6,
          },
          {
            label: 'Pengeluaran',
            data: pengeluaranData,
            backgroundColor: 'rgba(239,68,68,0.7)',
            borderRadius: 6,
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 12 } }
          }
        },
        scales: {
          x: {
            ticks: { color: textColor },
            grid: { color: gridColor }
          },
          y: {
            ticks: { color: textColor, callback: v => 'Rp ' + (v/1000).toFixed(0) + 'k' },
            grid: { color: gridColor }
          }
        }
      }
    };
  } else {
    config = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Tren Saldo',
            data: saldoData,
            borderColor: '#4f7cff',
            backgroundColor: 'rgba(79,124,255,0.1)',
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#4f7cff',
            pointRadius: 4,
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 12 } }
          }
        },
        scales: {
          x: {
            ticks: { color: textColor },
            grid: { color: gridColor }
          },
          y: {
            ticks: { color: textColor, callback: v => 'Rp ' + (v/1000).toFixed(0) + 'k' },
            grid: { color: gridColor }
          }
        }
      }
    };
  }

  currentChart = new Chart(ctx, config);

  // Pie chart pengeluaran per kategori
  renderPieChart();
}

function renderPieChart() {
  const ctx = document.getElementById('pieChart').getContext('2d');
  const isDark = document.body.classList.contains('dark');
  const textColor = isDark ? '#94a3b8' : '#6b7280';

  if (pieChartInstance) {
    pieChartInstance.destroy();
    pieChartInstance = null;
  }

  // Hitung pengeluaran per kategori
  const dataPerKat = {};
  transaksiList.forEach(trx => {
    if (trx.jenis === 'pengeluaran') {
      if (!dataPerKat[trx.kategori]) dataPerKat[trx.kategori] = 0;
      dataPerKat[trx.kategori] += trx.nominal;
    }
  });

  const labels = Object.keys(dataPerKat).map(k => `${kategoriEmoji[k] || '📦'} ${k}`);
  const vals = Object.values(dataPerKat);

  if (vals.length === 0) return;

  const colors = [
    '#4f7cff', '#22c55e', '#ef4444', '#f59e0b',
    '#8b5cf6', '#06b6d4', '#f43f5e', '#84cc16'
  ];

  pieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: vals,
        backgroundColor: colors.slice(0, vals.length),
        borderWidth: 0,
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: textColor,
            padding: 12,
            font: { family: 'Plus Jakarta Sans', size: 11 }
          }
        }
      }
    }
  });
}

function switchChart(mode, btnEl) {
  document.querySelectorAll('.chart-tab').forEach(b => b.classList.remove('active'));
  btnEl.classList.add('active');
  renderChart(mode);
}

// ===================================
// ANALISIS KEUANGAN OTOMATIS
// ===================================
function generateAnalisis(totalPemasukan, totalPengeluaran) {
  const container = document.getElementById('analisisContainer');

  if (transaksiList.length === 0) {
    container.innerHTML = '<p class="analysis-empty">Belum ada transaksi. Yuk mulai catat! 💰</p>';
    return;
  }

  const analisisList = [];
  const now = new Date();
  const bulanIni = now.getMonth();
  const tahunIni = now.getFullYear();

  // 1. Cek pengeluaran terbesar bulan ini
  const pengeluaranPerKat = {};
  transaksiList.forEach(trx => {
    if (trx.jenis === 'pengeluaran') {
      const tglTrx = new Date(trx.tanggal);
      if (tglTrx.getMonth() === bulanIni && tglTrx.getFullYear() === tahunIni) {
        if (!pengeluaranPerKat[trx.kategori]) pengeluaranPerKat[trx.kategori] = 0;
        pengeluaranPerKat[trx.kategori] += trx.nominal;
      }
    }
  });

  const katTerbesar = Object.keys(pengeluaranPerKat).sort((a, b) => pengeluaranPerKat[b] - pengeluaranPerKat[a])[0];
  if (katTerbesar) {
    analisisList.push({
      icon: '📊',
      teks: `Pengeluaran terbesar bulan ini ada di kategori ${katTerbesar} (${formatRupiah(pengeluaranPerKat[katTerbesar])}).`
    });
  }

  // 2. Cek apakah bisa nabung bulan ini
  if (totalPemasukan > totalPengeluaran && totalPemasukan > 0) {
    const sisanya = totalPemasukan - totalPengeluaran;
    const pctSisa = (sisanya / totalPemasukan) * 100;

    if (pctSisa >= 20) {
      analisisList.push({
        icon: '🎉',
        teks: `Bagus! Kamu berhasil menyisakan ${formatRupiah(sisanya)} bulan ini. Lumayan buat nabung!`
      });
    } else {
      analisisList.push({
        icon: '⚠️',
        teks: `Sisa uang bulan ini cuma ${formatRupiah(sisanya)}. Coba lebih hemat ya!`
      });
    }
  } else if (totalPemasukan > 0 && totalPengeluaran > totalPemasukan) {
    analisisList.push({
      icon: '🚨',
      teks: `Pengeluaran melebihi pemasukan bulan ini! Kurangi pengeluaran yang nggak penting.`
    });
  }

  // 3. Bandingkan minggu ini vs minggu lalu
  const tujuhHariLalu = new Date(now);
  tujuhHariLalu.setDate(tujuhHariLalu.getDate() - 7);
  const empatBelasHariLalu = new Date(now);
  empatBelasHariLalu.setDate(empatBelasHariLalu.getDate() - 14);

  let mingguIni = 0, mingguLalu = 0;
  transaksiList.forEach(trx => {
    if (trx.jenis === 'pengeluaran') {
      const tgl = new Date(trx.tanggal);
      if (tgl >= tujuhHariLalu) mingguIni += trx.nominal;
      else if (tgl >= empatBelasHariLalu) mingguLalu += trx.nominal;
    }
  });

  if (mingguLalu > 0) {
    if (mingguIni > mingguLalu * 1.2) {
      analisisList.push({
        icon: '📈',
        teks: `Pengeluaran minggu ini naik dibanding minggu lalu. Cek lagi pengeluaranmu ya.`
      });
    } else if (mingguIni < mingguLalu * 0.8) {
      analisisList.push({
        icon: '📉',
        teks: `Pengeluaran minggu ini turun dibanding minggu lalu. Good job! 💪`
      });
    }
  }

  // 4. Cek budget yang sudah hampir habis
  Object.keys(budgetData).forEach(kat => {
    const budget = budgetData[kat];
    if (budget > 0 && pengeluaranPerKat[kat]) {
      const pct = (pengeluaranPerKat[kat] / budget) * 100;
      if (pct >= 90 && pct <= 100) {
        analisisList.push({
          icon: '⚡',
          teks: `Budget ${kat} hampir habis! Sisa ${formatRupiah(budget - pengeluaranPerKat[kat])} lagi.`
        });
      } else if (pct > 100) {
        analisisList.push({
          icon: '❌',
          teks: `Budget ${kat} sudah terlewati ${formatRupiah(pengeluaranPerKat[kat] - budget)}!`
        });
      }
    }
  });

  // Tampilkan analisis
  if (analisisList.length === 0) {
    container.innerHTML = '<p class="analysis-empty">Data masih sedikit, catat lebih banyak transaksi untuk analisis lebih akurat.</p>';
    return;
  }

  container.innerHTML = '';
  analisisList.forEach(item => {
    const el = document.createElement('div');
    el.className = 'analysis-item';
    el.innerHTML = `<span class="analysis-icon">${item.icon}</span><span>${item.teks}</span>`;
    container.appendChild(el);
  });
}

// ===================================
// SWITCH PAGE
// ===================================
function switchPage(page) {
  // Sembunyikan semua page
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Tampilkan page yang dipilih
  document.getElementById('page-' + page).classList.add('active');

  // Update nav active (kecuali halaman add)
  const navEl = document.getElementById('nav-' + page);
  if (navEl) navEl.classList.add('active');

  // Jalankan fungsi khusus tiap halaman
  if (page === 'history') {
    renderHistory(currentFilter);
  } else if (page === 'chart') {
    // Timeout biar canvas kerender dulu
    setTimeout(() => renderChart('bar'), 100);
  } else if (page === 'budget') {
    renderBudgetProgress();
  }

  // Scroll ke atas
  document.querySelector('.page-container').scrollTop = 0;
}

// ===================================
// EXPORT DATA
// ===================================
function exportJSON() {
  if (transaksiList.length === 0) {
    showToast('❌ Belum ada data untuk diexport!');
    return;
  }

  const dataExport = {
    nama: localStorage.getItem('montra_nama'),
    exportedAt: new Date().toLocaleString('id-ID'),
    totalTransaksi: transaksiList.length,
    transaksi: transaksiList
  };

  const blob = new Blob([JSON.stringify(dataExport, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `montra-${new Date().toLocaleDateString('id-ID').replace(/\//g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('📄 Data berhasil diexport!');
}

function exportTXT() {
  if (transaksiList.length === 0) {
    showToast('❌ Belum ada data untuk diexport!');
    return;
  }

  const nama = localStorage.getItem('montra_nama') || 'User';
  let teks = `============================\n`;
  teks += `MONTRA - Laporan Keuangan\n`;
  teks += `Nama: ${nama}\n`;
  teks += `Tanggal Export: ${new Date().toLocaleString('id-ID')}\n`;
  teks += `============================\n\n`;

  // Hitung total
  let totalPemasukan = 0, totalPengeluaran = 0;

  transaksiList.forEach(trx => {
    const tanda = trx.jenis === 'pemasukan' ? '+' : '-';
    teks += `[${tanda}] ${trx.nama}\n`;
    teks += `    Nominal  : ${formatRupiah(trx.nominal)}\n`;
    teks += `    Kategori : ${trx.kategori}\n`;
    teks += `    Tanggal  : ${formatTanggal(trx.tanggal)}\n\n`;

    if (trx.jenis === 'pemasukan') totalPemasukan += trx.nominal;
    else totalPengeluaran += trx.nominal;
  });

  teks += `============================\n`;
  teks += `Total Pemasukan  : ${formatRupiah(totalPemasukan)}\n`;
  teks += `Total Pengeluaran: ${formatRupiah(totalPengeluaran)}\n`;
  teks += `Saldo Akhir      : ${formatRupiah(totalPemasukan - totalPengeluaran)}\n`;
  teks += `============================\n`;

  const blob = new Blob([teks], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `montra-${new Date().toLocaleDateString('id-ID').replace(/\//g, '-')}.txt`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('📝 Data berhasil diexport!');
}

// ===================================
// HELPER FUNCTIONS
// ===================================

// Format angka jadi rupiah
function formatRupiah(angka) {
  if (isNaN(angka)) return 'Rp 0';
  return 'Rp ' + Math.abs(angka).toLocaleString('id-ID');
}

// Format tanggal ke string
function formatTanggal(tanggalStr) {
  const tgl = new Date(tanggalStr);
  const bulanList = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const jam = tgl.getHours().toString().padStart(2, '0');
  const menit = tgl.getMinutes().toString().padStart(2, '0');
  return `${tgl.getDate()} ${bulanList[tgl.getMonth()]} • ${jam}:${menit}`;
}

// Set tanggal default di form (sekarang)
function setDefaultDate() {
  const now = new Date();
  // Format: YYYY-MM-DDTHH:MM
  const tglStr = now.toISOString().slice(0, 16);
  document.getElementById('tanggalTrx').value = tglStr;
}

// Simpan data ke localStorage
function simpanData() {
  localStorage.setItem('montra_transaksi', JSON.stringify(transaksiList));
}

// Tampilkan toast notification
function showToast(pesan) {
  const toast = document.getElementById('toast');
  toast.textContent = pesan;
  toast.classList.remove('hidden');

  // Auto hide setelah 2.5 detik
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 2500);
}