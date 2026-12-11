### SiLajur 0.7.0 - Susun RKAS seperti kertas kerja Excel kecamatan

Kertas kerja RKAS dari Excel bisa langsung dijadikan draft, lalu disusun bertahap seperti di Excel: belanja modal, belanja rutin bulanan, lomba PMBK, dan kegiatan lainnya, sampai Tahap I dan Tahap II pas dengan pagu ARKAS. Dokumen pengesahan, rekap per semester, dan Formulir BOS K-1 bisa dicetak, dan pencarian barang jauh lebih cepat.

#### Baru:
- **Impor RKAS dari Excel.** Di Penganggaran RKAS, tombol Impor Excel membaca kertas kerja RKAS: judul kegiatan, baris "Belanja ..." sebagai rekening, item, harga, dan volume per bulan. Kode kegiatan dan rekening dicocokkan otomatis; yang belum cocok dipilih sekali per kelompok. File Excel tidak diubah.
- **Pagu dan keseimbangan tahap.** Pagu draft mengikuti anggaran di ARKAS (bisa diisi sendiri bila ARKAS belum punya anggaran tahun itu). Belanja Tahap I (Januari-Juni) dan Tahap II (Juli-Desember) dibandingkan dengan 50% pagu, lengkap dengan sisa atau kelebihannya.
- **Volume dari jumlah siswa.** Isi siswa per kelas, lalu volume item bisa mengikuti jumlah siswa (misalnya sampul rapor = siswa kelas 1, fotokopi = seluruh siswa × 3). Rumus seperti =DATA!C23 di Excel ikut terbaca.
- **Susun bertahap.** Tab baru di draft RKAS: Belanja modal, Rutin bulanan (listrik, internet, air, telepon, koran, honor, konsumsi KKG), Lomba PMBK, Kegiatan lainnya, dan Seimbangkan.
- **Lomba PMBK.** Daftar cabang lomba per kelompok (FLSSN, MIPA, PAI, FTBI, OLTRAD, O2SN) diimpor dari lembar PMBK Excel atau diisi sendiri di Aturan Anggaran. Di draft, pilih cabang yang diikuti; biaya kegiatan, transport peserta, dan transport pendamping dibuat otomatis.
- **Seimbangkan Tahap I dan II.** Usulan tambah atau kurangi volume item yang harganya kelipatan pas dari selisih, produk toko SIPLah terdaftar yang harganya kelipatan sisa (sisa Rp100.000, harga Rp10.000 → 10 buah), fotokopi (sisa ÷ harga per lembar), atau 1 paket penyeimbang.
- **Cetak dokumen RKAS.** Lembar Pengesahan, Rekapitulasi RKAS per semester, dan Formulir BOS K-1, dari draft RKAS maupun Kertas Kerja ARKAS.
- **Layar pembuka.** Saat aplikasi dibuka, ARKAS dihubungkan, data sekolah dimuat, dan katalog standar harga disiapkan dengan progres sampai 100%.

#### Perubahan:
- **Cari Barang & Kode jauh lebih cepat.** Katalog standar harga (±80 ribu barang) dibaca sekali lalu dicari di memori: dari ±0,4 detik menjadi beberapa milidetik per pencarian.
- Kode rekening di form item draft dipilih dari referensi rekening ARKAS dan bisa dicari dari nama.

#### Perbaikan:
- Realisasi: item yang volumenya sudah terbeli tercatat Lunas walau harganya berbeda; tertunda dihitung dari volume yang belum dibeli.
