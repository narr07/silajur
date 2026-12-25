---
seo:
  title: Aplikasi SPJ BOSP dari data ARKAS
  description: Aplikasi Windows gratis untuk bendahara BOSP. Buku kas, laporan, kwitansi, dan dokumen SPJ langsung dari database ARKAS, tanpa mengubah data ARKAS.
---

::u-page-hero
---
orientation: horizontal
---
#title
SPJ BOSP tersusun [langsung dari ARKAS]{.text-primary}

#description
SiLajur membaca data ARKAS di komputer sekolah, lalu menyiapkan kwitansi, buku kas, laporan, dan surat yang dibutuhkan bendahara. Data ARKAS tidak pernah diubah.

#links
  :download-button

  :::u-button
  ---
  color: neutral
  size: xl
  to: /mulai/pengenalan
  trailing-icon: i-lucide-arrow-right
  variant: outline
  ---
  Baca panduan
  :::

#default
  :adegan-spj
::

::u-page-section
#default
  :::versi-baru{nama="SiLajur" catatan="https://github.com/narr07/silajur/releases"}
  :::
::

::u-page-section
#title
Satu bulan SPJ, empat langkah

#description
Gambar disederhanakan dan memakai data contoh.

#default
  :::cara-kerja
  ---
  langkah:
    - ikon: i-lucide-plug
      judul: Hubungkan ARKAS
      teks: Sekali saja. SiLajur menemukan database ARKAS di komputer dan hanya membacanya.
      to: /mulai/menghubungkan-arkas
      layar:
        jenis: formulir
        judul: Koneksi ARKAS
        isian:
          - { label: File database, nilai: arkas.db }
          - { label: Tahun anggaran, nilai: "2026" }
          - { label: Sumber dana, nilai: BOS Reguler }
        tombol: Hubungkan
        hasil: Terhubung ke ARKAS
    - ikon: i-lucide-clipboard-check
      judul: Cek yang kurang
      teks: Setiap belanja menampilkan dokumen apa saja yang wajib ada dan mana yang belum.
      to: /penatausahaan/kelengkapan-spj
      layar:
        jenis: tabel
        judul: Kelengkapan SPJ September
        kolom: [Belanja, Dokumen, Status]
        baris:
          - [ATK kantor, "4/4", "ok:Lengkap"]
          - [Konsumsi rapat, "3/6", "tunggu:Kurang 3"]
          - [Transport bimtek, "0/6", "salah:Belum ada"]
    - ikon: i-lucide-files
      judul: Buat dokumennya
      teks: Generator menyusun undangan, daftar hadir, notulen, SPPD, dan SI dari belanja di BKU.
      to: /generator/konsumsi-rapat
      layar:
        jenis: dokumen
        kop: SD Negeri Contoh
        judul: SURAT UNDANGAN
        isian:
          - { label: Perihal, nilai: Rapat dinas }
          - { label: Hari, nilai: "Senin, 14 September 2026" }
          - { label: Tempat, nilai: Ruang Guru }
          - { label: Peserta, nilai: 12 orang }
        ttd: Kepala Sekolah
    - ikon: i-lucide-archive
      judul: Cetak dan arsipkan
      teks: Satu klik menyimpan PDF ke folder yang tepat, di laptop dan di Google Drive.
      to: /lainnya/arsip
      layar:
        jenis: folder
        judul: Arsip Sekolah
        butir:
          - { teks: SiLajur }
          - { teks: "2026", tingkat: 1 }
          - { teks: SPJ, tingkat: 2 }
          - { teks: 09 September, tingkat: 3 }
          - { teks: BNU17 - Kwitansi.pdf, tingkat: 4, ikon: i-lucide-file-text }
  ---
  :::
::

::u-page-section
#title
Yang bisa dikerjakan

#features
  :::u-page-feature
  ---
  icon: i-lucide-book-open
  to: /penatausahaan/buku-kas
  ---
  #title
  Buku kas & pajak

  #description
  Buku Kas Umum, Tunai, Bank, dan Pajak per bulan, dengan saldo yang dicocokkan ke ARKAS.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-printer
  to: /penatausahaan/kwitansi
  ---
  #title
  Kwitansi & nota

  #description
  Bukti Pengeluaran, Kwitansi A2, Nota, SP, dan BA Serah Terima, termasuk gabungan transaksi.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-send
  to: /laporan/laporan-bulanan-dinas
  ---
  #title
  Laporan bulanan

  #description
  BA Rekonsiliasi, SPTJM, K7, Register Kas, dan angka siap salin untuk Laporan Bulanan Dinas.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-users-round
  to: /generator/konsumsi-rapat
  ---
  #title
  Generator kegiatan

  #description
  Rapat, IHT, ekskul, lomba, dan perjalanan dinas, dari belanja di BKU atau isian manual.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-file-spreadsheet
  to: /penganggaran/realisasi
  ---
  #title
  Penyusun RKAS

  #description
  Impor dari Excel, seimbangkan Tahap I dan II, lalu cek dengan daftar uraian ARKAS.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-store
  to: /penganggaran/siplah
  ---
  #title
  Banding harga SIPLah

  #description
  Harga item RKAS dibandingkan di semua toko yang disimpan. Yang termurah ditandai.
  :::
::

::u-page-section
#title
Satu keluarga aplikasi sekolah

#description
Masing-masing gratis dan bisa dipakai sendiri-sendiri.

#default
  :::keluarga-aplikasi{ini="SiLajur"}
  :::
::
