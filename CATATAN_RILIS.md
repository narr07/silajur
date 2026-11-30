### SiLajur 0.6.0 - Aturan anggaran, pemetaan RKAS, dan perbandingan semua toko

Draft RKAS kini dicek terhadap aturan porsi (buku minimal 10%), kode kegiatan pilihan, dan matriks kegiatan kabupaten yang bisa diimpor dari Excel. Harga bisa dibandingkan di semua toko SIPLah sekaligus, dan isian tanggal/jam memakai kalender.

#### Baru:
- **Aturan Anggaran.** Menu baru di Penganggaran. Paket **Nasional** sudah tersedia (buku minimal 10% dan 162 kode kegiatan). Aturan kabupaten atau lainnya diimpor dari Excel: daftar kode kegiatan pilihan, matriks kegiatan per bulan, dan aturan porsi. Template Excel bisa diunduh, dan paket bisa dibagikan sebagai file .json.
- **Pemetaan anggaran di draft RKAS.** Tab baru yang memberi peringatan bila porsi belum sesuai, misalnya buku masih di bawah 10%. Aturan sendiri bisa ditambah lengkap dengan rinciannya (buku 10% = teks 5% + nonteks 5%), dan ada peta per komponen BOS.
- **Matriks kegiatan kabupaten.** Kegiatan dari matriks yang belum ada di draft ditampilkan dan bisa ditambahkan dengan satu klik, harga dan bulan belanjanya ikut terisi.
- **Draft RKAS tahun depan.** Draft baru bisa disalin dari RKAS tahun sebelumnya atau dimulai kosong, tanpa menunggu RKAS disahkan di ARKAS.
- **Pemetaan di Kertas Kerja.** RKAS yang sudah disahkan di ARKAS juga dicek per sumber dana.
- **Bandingkan Semua Toko.** Harga setiap toko SIPLah per item RKAS, toko termurah, dan total hemat. Hasilnya bisa diekspor ke Excel sebagai bukti pembanding penyedia, dan harga termurah bisa langsung dipakai ke draft. Ada juga pencarian produk di semua toko.
- **Saring katalog toko.** Cari nama produk, batasi rentang harga, dan urutkan dari termurah, termahal, atau terlaris.
- **Referensi kode kegiatan** di menu Cari Barang & Kode. Kode yang masuk daftar pilihan kabupaten ditandai.
- **Nomor BA Pemeriksaan Kas.** Di Register Kas, nomor bisa diambil dari Agenda Surat atau diketik manual. Nomor dan tanggal SK terisi dari Pengaturan.
- **Nama dari Pengaturan di Surat BOSP.** Anggota Tim BOSP, komite, penerima honor, serta notulis dan perwakilan guru (lengkap dengan NIP) dipilih dari daftar guru dan pejabat.
- **Kalender dan pemilih jam.** Semua isian tanggal bisa diketik atau dipilih dari kalender, dan isian jam memakai pemilih jam.

#### Perubahan:
- Toko SIPLah dibuka di daftar item yang ada di toko itu, jadi setiap toko menampilkan daftarnya sendiri.
- Kode kegiatan item draft dipilih dari referensi nasional, daftar pilihan kabupaten, dan kode ARKAS.
- Cetakan dan PDF tidak lagi memuat judul dokumen dan nomor halaman di kaki halaman.

#### Perbaikan:
- Ikon menu Surat BOSP dan beberapa menu lain yang tidak tampil.
- Pratinjau Surat BOSP tetap terlihat saat isian digulir.
