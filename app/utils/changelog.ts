/** Riwayat versi Lajur, dulu SIBOS (terbaru di atas). Tampil di halaman Changelog. */
export interface VersiRilis {
	versi: string
	tanggal: string
	judul: string
	ringkasan: string
	perubahan: { jenis: "baru" | "perbaikan" | "ubah", teks: string }[]
}

export const CHANGELOG: VersiRilis[] = [
	{
		versi: "0.8.4",
		tanggal: "2026-12-23",
		judul: "Arsip dokumen PDF di laptop dan Google Drive",
		ringkasan: "Tombol Simpan ke Arsip di pratinjau cetak menyimpan dokumen sebagai PDF ke folder laptop pilihan sendiri dan ke Google Drive sekolah, tersusun otomatis per tahun, jenis, dan bulan. Folder Arsip Sekolah di Drive dipakai bersama NIDATA.",
		perubahan: [
			{ jenis: "baru", teks: "Simpan ke Arsip di pratinjau cetak: PDF tersusun otomatis di SiLajur/<tahun>/<jenis>/<bulan>, mis. SiLajur/2027/SPJ/01 Januari/BNU17 - Kwitansi.pdf; berkas bernama sama diperbarui" },
			{ jenis: "baru", teks: "Pengaturan > Lainnya > Arsip dokumen: pilih folder arsip di laptop dan nyalakan unggah ke Google Drive" },
			{ jenis: "baru", teks: "Arsip di Drive masuk ke folder Arsip Sekolah (sama dengan NIDATA), atau ke folder sekolah yang dibagikan operator bila bendahara memakai gmail sendiri" },
			{ jenis: "ubah", teks: "Dokumen generator, kwitansi, SI, SPPD, dan Paket SPJ diberi nama berkas dan bulan arsip dari tanggal transaksinya" }
		]
	},
	{
		versi: "0.8.3",
		tanggal: "2026-12-22",
		judul: "Generator IHT, ekskul, lomba, dan Agenda Surat bersama operator",
		ringkasan: "Tiga generator baru (IHT/workshop, ekstrakurikuler, lomba & jambore), notulen rapat otomatis untuk 38 jenis rapat, berkas SIPLah di Kelengkapan SPJ, dan Paket SPJ bulanan yang ikut mencetak dokumen generator. Bendahara kini bisa memakai Agenda Surat milik akun sekolah dengan gmail sendiri.",
		perubahan: [
			{ jenis: "baru", teks: "Generator Konsumsi IHT / Workshop: surat permohonan narasumber, undangan, jadwal acara, daftar hadir peserta & narasumber, berita acara, dan laporan kegiatan; belanja KKG dan ekskul tidak ikut" },
			{ jenis: "baru", teks: "Generator Ekstrakurikuler: daftar hadir pembina dan murid, jurnal pertemuan, dan laporan bulanan; jadwal pertemuan disusun dari hari latihan" },
			{ jenis: "baru", teks: "Generator Lomba & Jambore: surat tugas guru pendamping, daftar peserta, dan laporan hasil lomba" },
			{ jenis: "baru", teks: "Konsumsi Rapat: pilihan 38 jenis rapat sekolah lengkap dengan judul, arahan, pembahasan, dan keputusan yang terisi otomatis" },
			{ jenis: "baru", teks: "Generator Rapat, IHT, Ekskul, dan Lomba bisa diisi manual untuk kegiatan yang belanjanya tidak ada di BKU" },
			{ jenis: "baru", teks: "Kelengkapan SPJ: transaksi SIPLah memakai tujuh berkas dari SIPLah (SP, BAST, Gambar BAST, Surat Hasil Pemeriksaan, Proforma Invoice, Invoice, Kuitansi lunas); dokumen yang sudah dibuat di generator tertaut dan ditandai ada" },
			{ jenis: "baru", teks: "Paket SPJ: cetak sebulan diawali sampul dan daftar isi, dan dokumen generator yang sudah diisi ikut tercetak per transaksi" },
			{ jenis: "baru", teks: "SPPD: lembar rekapitulasi bila pelaksana lebih dari satu orang" },
			{ jenis: "baru", teks: "Penomoran surat: komputer yang login dengan gmail lain (mis. bendahara) bisa memilih Agenda Surat yang dibagikan operator, sehingga nomor tetap satu urutan dengan NIDATA" },
			{ jenis: "ubah", teks: "Generator SI: Uraian debet rekening dipilih dari Belanja Barang dan Jasa, Belanja Modal, atau Honorarium" },
			{ jenis: "ubah", teks: "Halaman Pengaturan dibagi dalam tab agar tidak terlalu panjang" },
			{ jenis: "perbaikan", teks: "SPPD: halaman belakang tidak lagi terpotong ke halaman berikutnya" },
			{ jenis: "perbaikan", teks: "Kelengkapan SPJ: pembelian alat listrik (lampu, kabel, terminal) tidak lagi dianggap tagihan listrik, dan upah tukang dihitung belanja jasa, bukan honor" }
		]
	},
	{
		versi: "0.8.2",
		tanggal: "2026-12-21",
		judul: "Perbaikan jenis belanja SPJ dan rekening penerima SI",
		ringkasan: "Paket belanja barang tidak lagi salah dianggap belanja modal di Kelengkapan SPJ. Di Generator SI, penerima yang pernah diisi langsung bisa dipilih beserta rekeningnya, dan VA SIPLah tidak lagi tersimpan sebagai rekening tetap.",
		perubahan: [
			{ jenis: "perbaikan", teks: "Kelengkapan SPJ: belanja modal ditentukan dari kode rekening 5.2; paket 5.1 yang memuat kata seperti \"peralatan\", \"rak\", atau \"printer\" (mis. papan tulis di rekening Komponen-Komponen Peralatan) kini masuk belanja barang dengan dokumen yang sesuai" },
			{ jenis: "ubah", teks: "Generator SI: daftar penerima terbuka saat kolom Atas Nama Rekening diklik, lengkap dengan bank dan nomor rekening; memilih nama mengisi bank dan nomor rekening" },
			{ jenis: "perbaikan", teks: "Generator SI: Virtual Account SIPLah dari Impor Invoice PDF tidak lagi disimpan sebagai rekening tetap penerima (VA hanya berlaku untuk satu pesanan); VA yang terlanjur tersimpan dibuang otomatis" }
		]
	},
	{
		versi: "0.8.1",
		tanggal: "2026-12-21",
		judul: "Uraian RKAS mengikuti daftar ARKAS dan selalu terbaru",
		ringkasan: "Uraian item RKAS dipilih dari daftar ARKAS tahun anggaran itu dan dicek seperti di ARKAS. Cari Barang hanya menampilkan tahun anggaran, dan data ARKAS yang berubah ikut terbaca otomatis tanpa membuat pencarian tertahan.",
		perubahan: [
			{ jenis: "baru", teks: "Draft RKAS: kolom Uraian memberi pilihan dari daftar uraian ARKAS untuk rekening item itu, lengkap dengan satuan dan batas harga" },
			{ jenis: "baru", teks: "Draft RKAS: item yang uraiannya tidak ada di ARKAS atau harganya di atas batas ARKAS ditandai, dan bisa disaring dengan \"Hanya yang perlu dicek dengan ARKAS\"" },
			{ jenis: "ubah", teks: "Belanja modal (5.2) mengikuti aturan ARKAS: rekening yang tidak punya barang sendiri memakai semua barang berkode rekening kosong, misalnya buku per judul dan peralatan; buku 2027 kini terbaca lengkap" },
			{ jenis: "ubah", teks: "Cari Barang hanya menampilkan daftar tahun anggaran yang dipilih, bukan 2024/2025; kode rekening lengkap menampilkan persis pilihan uraian ARKAS, kode sebagian juga mencari kode barang" },
			{ jenis: "ubah", teks: "Data ARKAS yang berubah (mis. daftar harga baru terunduh) dibaca ulang otomatis di latar belakang; selama itu pencarian tetap memakai data sebelumnya sehingga tidak tertahan" }
		]
	},
	{
		versi: "0.8.0",
		tanggal: "2026-12-19",
		judul: "Laporan Bulanan Dinas, saran rekening SI, dan surat rekening koran",
		ringkasan: "Isian website Laporan Bulanan BOSP SD dihitung dari BKU ARKAS satu bulan dan tinggal disalin. Generator SI mengingat rekening penerima, dan surat permohonan rekening koran bisa dicetak langsung.",
		perubahan: [
			{ jenis: "baru", teks: "Laporan > Laporan Bulanan Dinas: realisasi BOSP Reguler/Kinerja (barang dan jasa, peralatan dan mesin 5.2.02, aset tetap lainnya 5.2.05), pajak per jenis (PPh 21/22/23, PPN, PB1, lainnya; dipungut dan disetor), saldo bank akhir bulan, serta saldo awal dan penerimaan untuk dicocokkan; klik angka untuk menyalin" },
			{ jenis: "baru", teks: "Laporan Bulanan Dinas: rincian belanja modal per barang dengan sumber dana, jenis, kode barang dari kode rekening (5.2.02.AA.BB → 1.3.2.AA.BB, 5.2.05 → 1.3.5), uraian, volume, satuan, dan harga satuan; harga disesuaikan bila volume × harga di BKU tidak sama dengan jumlah belanja, dan total rincian dicek terhadap realisasi" },
			{ jenis: "baru", teks: "Generator SI: kolom Atas Nama Rekening memberi saran dari penerima yang pernah diisi (semua tahun, termasuk draft lama); memilih nama mengisi bank dan nomor rekening otomatis" },
			{ jenis: "baru", teks: "Generator > Permohonan Rekening Koran: surat ke bank (pemohon, nama dan nomor rekening, periode, keperluan) dengan isian awal dari Pengaturan; isian selain tanggal diingat untuk permohonan berikutnya" },
			{ jenis: "ubah", teks: "Buku kas membawa volume, satuan, dan harga satuan belanja dari BKU ARKAS" }
		]
	},
	{
		versi: "0.7.0",
		tanggal: "2026-12-11",
		judul: "Impor RKAS dari Excel, susun bertahap, dan pagu per tahap",
		ringkasan: "Kertas kerja RKAS yang disusun di Excel (seperti template RKAS SD kecamatan) bisa langsung dijadikan draft RKAS, lengkap dengan volume per bulan dan kode kegiatan/rekening yang dicocokkan otomatis. Draft bisa disusun bertahap seperti di Excel (modal, rutin bulanan, lomba PMBK, lainnya) lalu diseimbangkan Tahap I/II terhadap pagu ARKAS.",
		perubahan: [
			{ jenis: "baru", teks: "Penganggaran RKAS > Impor Excel: lembar kertas kerja RKAS dibaca otomatis (judul kegiatan, baris \"Belanja ...\" sebagai rekening, item, harga, dan volume per bulan); kolom bulan berisi volume atau rupiah sama-sama dikenali, file Excel tidak diubah" },
			{ jenis: "baru", teks: "Pratinjau impor: kode kegiatan dicocokkan dari kode yang tertulis di Excel, nama judul kegiatan (atau judul induknya), dan referensi nasional/kabupaten/ARKAS; kode rekening dari nama baris \"Belanja ...\"; yang belum cocok dipilih sekali per kelompok" },
			{ jenis: "baru", teks: "Item bervolume 0 (daftar cadangan) bisa dilewati, item tanpa harga tidak ikut, dan selisih volume per bulan dengan kolom Volume ditandai per item" },
			{ jenis: "baru", teks: "Draft RKAS: kartu Pagu mengikuti pagu anggaran di ARKAS (sama dengan Dashboard); bila ARKAS belum punya anggaran tahun itu, pagu bisa diisi sendiri dan dikembalikan ke pagu ARKAS kapan saja" },
			{ jenis: "baru", teks: "Draft RKAS: belanja Tahap I (Januari-Juni) dan Tahap II (Juli-Desember) dibandingkan dengan 50% pagu, lengkap dengan sisa atau kelebihannya; peringatan muncul untuk BOSP Reguler yang belum seimbang" },
			{ jenis: "baru", teks: "Tombol Tambah penyeimbang membuka item baru berisi sisa tahap (1 paket di bulan terakhir tahap), menggantikan baris \"Balancing angka semester\" di Excel" },
			{ jenis: "baru", teks: "Draft RKAS: data siswa per kelas (kelas 1-6) dan volume item dari jumlah siswa, mis. sampul rapor = siswa kelas 1, buku Romadhon = kelas 3-6, fotokopi ulangan = seluruh siswa × 20; bila data siswa diubah, volume item berumus dihitung ulang dengan pola bulan yang sama" },
			{ jenis: "baru", teks: "Impor Excel: jumlah siswa dari baris \"Kelas 1\"-\"Kelas 6\" dan rumus volume seperti =DATA!C23 atau =DATA!D28*10*2 ikut dibaca menjadi rumus jumlah siswa" },
			{ jenis: "baru", teks: "Aturan Anggaran: tab Lomba berisi cabang lomba PMBK per kelompok (FLSSN, MIPA, PAI, FTBI, OLTRAD, O2SN) dengan peserta dan biaya kegiatan, serta iuran lomba per siswa; diimpor dari lembar PMBK Excel kecamatan atau ditambah, diubah, dan dihapus sendiri" },
			{ jenis: "baru", teks: "Draft RKAS: tab Susun bertahap dengan langkah Belanja modal, Rutin bulanan, Lomba PMBK, Kegiatan lainnya, dan Seimbangkan; tiap langkah menampilkan belanja Tahap I dan Tahap II" },
			{ jenis: "baru", teks: "Rutin bulanan: listrik, internet, air, telepon, koran/majalah, honor guru/tenaga administrasi/penunjang, dan konsumsi KKG ditambahkan sekali isi (harga, jumlah orang/peserta, bulan) dengan kode kegiatan nasional dan rekening ARKAS terpilih otomatis" },
			{ jenis: "baru", teks: "Lomba PMBK: pilih cabang yang diikuti dan jumlah pesertanya; biaya kegiatan (1 paket), transport peserta, dan transport pendamping per kelompok dibuat seperti kertas kerja kecamatan, dibandingkan dengan target iuran siswa × tarif" },
			{ jenis: "baru", teks: "Seimbangkan: usulan tambah (atau kurangi) volume item yang harganya kelipatan pas dari selisih tahap, produk toko SIPLah terdaftar yang harganya kelipatan sisa (mis. sisa Rp100.000, harga Rp10.000 → 10 buah), fotokopi (sisa ÷ harga per lembar, dengan saran harga per lembar yang pas), atau 1 paket penyeimbang" },
			{ jenis: "baru", teks: "Cetak dokumen kelengkapan RKAS seperti template kecamatan, dari draft RKAS maupun Kertas Kerja ARKAS: Lembar Pengesahan (komite, kepala sekolah, bendahara, dan pengesah dinas), Rekapitulasi RKAS per semester (belanja pegawai, barang dan jasa, modal peralatan dan mesin/aset tetap lainnya/gedung), dan Formulir BOS K-1; isian pengesah, tanggal, dan kode rekening daerah diingat untuk cetak berikutnya" },
			{ jenis: "baru", teks: "Layar pembuka saat aplikasi dibuka: menghubungkan ARKAS, memuat data sekolah, dan menyiapkan katalog standar harga dengan progres sampai 100%, supaya setelahnya semua halaman langsung cepat" },
			{ jenis: "ubah", teks: "Cari Barang & Kode jauh lebih cepat: katalog standar harga ARKAS (±80 ribu barang) dibaca sekali lalu dicari di memori, dari ±0,4 detik menjadi beberapa milidetik per pencarian; kata kunci berisi % atau _ kini dicari apa adanya" },
			{ jenis: "ubah", teks: "Form item draft: kode rekening dipilih dari referensi rekening ARKAS (bisa dicari dari nama), tetap bisa diketik sendiri" },
			{ jenis: "perbaikan", teks: "Realisasi: item yang volumenya sudah terbeli tercatat Lunas walau harganya berbeda; tertunda dihitung dari volume yang belum dibeli, dengan badge Hemat/Harga lebih tinggi" }
		]
	},
	{
		versi: "0.6.0",
		tanggal: "2026-11-30",
		judul: "Aturan anggaran, pemetaan RKAS, dan perbandingan semua toko",
		ringkasan: "Draft RKAS kini dicek terhadap aturan porsi (buku min. 10%), kode kegiatan pilihan, dan matriks kegiatan kabupaten yang bisa diimpor dari Excel. Harga bisa dibandingkan di semua toko SIPLah sekaligus, dan isian tanggal/jam memakai kalender.",
		perubahan: [
			{ jenis: "baru", teks: "Menu Penganggaran > Aturan Anggaran: paket Nasional (buku min. 10%, 162 kode kegiatan) dan impor aturan kabupaten/lainnya dari Excel (kode kegiatan pilihan, matriks kegiatan, aturan porsi) atau file paket .json; tersedia template Excel" },
			{ jenis: "baru", teks: "Draft RKAS: tab Pemetaan anggaran dengan peringatan bila porsi belum sesuai, aturan sendiri beserta rinciannya (mis. buku 10% = teks 5% + nonteks 5%), dan peta per komponen BOS" },
			{ jenis: "baru", teks: "Draft RKAS: kegiatan matriks kabupaten yang belum ada di draft ditampilkan dan bisa ditambahkan dengan satu klik (harga dan bulan dari matriks)" },
			{ jenis: "baru", teks: "Draft RKAS baru bisa disalin dari RKAS tahun sebelumnya atau dimulai kosong, untuk menyusun RKAS tahun depan" },
			{ jenis: "baru", teks: "Kertas Kerja: ringkasan pemetaan anggaran RKAS ARKAS per sumber dana" },
			{ jenis: "baru", teks: "Menu Bandingkan Semua Toko: harga setiap toko SIPLah per item, toko termurah, Export Excel sebagai bukti pembanding penyedia, pakai harga termurah ke draft, dan cari produk di semua toko" },
			{ jenis: "baru", teks: "Katalog toko SIPLah: cari nama produk, saring rentang harga, dan urutkan dari termurah/termahal/terlaris" },
			{ jenis: "baru", teks: "Cari Barang & Kode: tab referensi kode kegiatan, kode di daftar pilihan kabupaten ditandai" },
			{ jenis: "baru", teks: "Register Kas: nomor Berita Acara Pemeriksaan Kas dari Agenda Surat atau diketik manual; nomor & tanggal SK terisi dari Pengaturan" },
			{ jenis: "baru", teks: "Surat BOSP: nama diambil dari Pengaturan (anggota Tim BOSP, komite, penerima honor, notulis dan perwakilan guru beserta NIP)" },
			{ jenis: "baru", teks: "Semua isian tanggal bisa diketik atau dipilih dari kalender; isian jam memakai pemilih jam" },
			{ jenis: "ubah", teks: "Toko SIPLah dibuka di daftar item yang ada di toko itu, jadi setiap toko menampilkan daftarnya sendiri" },
			{ jenis: "ubah", teks: "Kode kegiatan item draft dipilih dari referensi nasional, daftar pilihan kabupaten, dan kode ARKAS" },
			{ jenis: "ubah", teks: "Cetakan dan PDF tidak lagi memuat judul dokumen dan nomor halaman di kaki halaman" },
			{ jenis: "perbaikan", teks: "Ikon menu Surat BOSP dan beberapa menu lain yang tidak tampil" },
			{ jenis: "perbaikan", teks: "Pratinjau Surat BOSP tetap terlihat saat isian digulir" }
		]
	},
	{
		versi: "0.5.3",
		tanggal: "2026-11-28",
		judul: "Penomoran surat, SPTJM, dan visum foto",
		ringkasan: "Nomor surat kini urut per jenis dokumen dan tetap bisa diambil tanpa internet. SPTJM sudah bisa diberi nomor, dan foto dokumentasi dicetak lengkap dengan visum.",
		perubahan: [
			{ jenis: "baru", teks: "Nomor urut per jenis dokumen: SI, SPTJM, SPD, surat tugas, undangan, dan berita acara masing-masing mulai dari 1 setiap tahun; nomor agenda tetap satu urutan bersama Ceklis SD" },
			{ jenis: "baru", teks: "Ambil nomor manual saat Google Drive atau internet tidak terhubung: melanjutkan nomor terakhir yang tercatat di komputer ini, tidak pernah mundur atau terulang, lalu dicatat ke Agenda Surat begitu terhubung lagi" },
			{ jenis: "baru", teks: "Laporan > Cetak SPTJM: nomor bisa diambil dari Agenda Surat dan Nomor/Tanggal DPA SKPD bisa diisi; yang dikosongkan tetap dicetak titik-titik" },
			{ jenis: "baru", teks: "Cetak Paket SPJ: foto kegiatan, foto barang, dan foto aset dicetak dalam bingkai dengan tanda tangan kepala sekolah dan bendahara di bawahnya" },
			{ jenis: "perbaikan", teks: "Singkatan unit kerja di nomor surat mengikuti Profil Ceklis SD, jadi nomor dari kedua aplikasi sama" },
			{ jenis: "perbaikan", teks: "Tanda tangan tidak lagi jatuh sendirian di halaman baru pada dokumen panjang; beberapa baris terakhir ikut turun bersamanya" },
			{ jenis: "ubah", teks: "Catatan pembaruan tampil rapi memakai komponen Nuxt UI" }
		]
	},
	{
		versi: "0.5.2",
		tanggal: "2026-11-28",
		judul: "Perbaikan Surat BOSP",
		ringkasan: "Perbaikan kecil pada menu Surat BOSP.",
		perubahan: [
			{ jenis: "perbaikan", teks: "Membuka surat di Administrasi BOSP > Surat BOSP tidak lagi langsung menyimpan isian bawaan; isian baru tersimpan setelah diubah, sehingga surat yang belum pernah diisi tetap mengikuti data terbaru dari Pengaturan" }
		]
	},
	{
		versi: "0.5.1",
		tanggal: "2026-11-28",
		judul: "Kelengkapan SPJ sesuai daftar kabupaten",
		ringkasan: "Cek kelengkapan dokumen SPJ tiap transaksi BKU, unggah scan dari SIPLah dan bukti lain, lalu cetak semuanya sekaligus. Penomoran surat lewat Google Drive kini aktif.",
		perubahan: [
			{ jenis: "baru", teks: "Menu Penatausahaan > Kelengkapan SPJ: daftar dokumen wajib tiap transaksi BKU sesuai daftar Kelengkapan SPJ BOSP Kabupaten Majalengka 2026 (15 kategori belanja), ditambah Standing Instruction" },
			{ jenis: "baru", teks: "Status terisi otomatis dari kwitansi yang sudah dicetak, Generator Konsumsi Rapat, Generator SPPD, dan berkas yang diunggah; dokumen fisik cukup dicentang" },
			{ jenis: "baru", teks: "Unggah scan/foto/PDF per dokumen, termasuk SP, Surat Hasil Pemeriksaan, BAST, invoice, dan kuitansi dari SIPLah; pratinjau PDF di dalam aplikasi" },
			{ jenis: "baru", teks: "Cetak paket SPJ per transaksi atau semua yang lengkap sekaligus: lembar kendali, bukti pengeluaran, kwitansi A2, dan semua lampiran termasuk halaman PDF" },
			{ jenis: "baru", teks: "Ambil nomor surat dari Agenda Surat (bersama Ceklis SD lewat Google Drive) kini aktif" },
			{ jenis: "ubah", teks: "Catatan rilis di jendela pembaruan tampil rapi (judul, bagian, dan daftar), bukan teks Markdown mentah" }
		]
	},
	{
		versi: "0.5.0",
		tanggal: "2026-11-28",
		judul: "Ceklis BOSP, Surat BOSP, dan pengingat tanggal 20",
		ringkasan: "Tugas BOSP kepala sekolah dan bendahara, beserta surat-suratnya, kini ada di SiLajur. Ada juga pengingat bulanan untuk membelanjakan anggaran dan membuat SI.",
		perubahan: [
			{ jenis: "baru", teks: "Menu Administrasi BOSP > Ceklis BOSP: tugas kepala sekolah dan bendahara per tahun anggaran, dengan ringkasan aturan (Juknis BOSP, belanja barang/jasa, ARKAS, pajak) dan tautan ke halaman SiLajur terkait" },
			{ jenis: "baru", teks: "Menu Administrasi BOSP > Surat BOSP: paket rapat RKAS, SK Tim BOSP, dokumen persiapan belanja, BA perbandingan penyedia, pengumuman dana, daftar honor PPh 21, dan SPJ honor; isian otomatis dari Pengaturan, bisa dicetak atau disimpan sebagai .docx" },
			{ jenis: "baru", teks: "Pengingat mulai tanggal 20 tiap bulan bila rencana belanja RKAS bulan itu belum terealisasi atau SI bulan itu belum dibuat; muncul sebagai pemberitahuan dan di Dashboard, bisa ditunda atau diatur di Pengaturan" },
			{ jenis: "baru", teks: "Nomor surat mengikuti SE Bupati Majalengka No. 7/2025 (K/N/S/Y) dengan pilihan kode klasifikasi arsip Perbup Majalengka No. 25/2023; tombol Ambil nomor dari Agenda (bersama Ceklis SD lewat Google Drive) tersedia di generator Rapat, SPPD, SI, Surat BOSP, dan BA Rekonsiliasi, dan akan aktif di rilis berikutnya" },
			{ jenis: "ubah", teks: "Nomor bawaan surat BOSP memakai pola SE Penomoran Naskah Dinas; nomor Berita Acara rapat RKAS kini bisa diisi" }
		]
	},
	{
		versi: "0.4.4",
		tanggal: "2026-11-25",
		judul: "Impor invoice PDF ke SI, SPPD manual",
		ringkasan: "Proforma invoice SIPLah bisa langsung diimpor ke Standing Instruction, dan SPPD kini bisa dibuat manual dengan isi surat tugas yang lebih bebas.",
		perubahan: [
			{ jenis: "baru", teks: "Impor Invoice PDF di Generator SI: pilih satu atau beberapa proforma invoice SIPLah (Toko Ladang, Blibli), setiap invoice langsung jadi satu baris berisi penyedia, bank, nomor Virtual Account, total tagihan, dan keterangan barang" },
			{ jenis: "baru", teks: "Rekening sekolah, bank tujuan, dan NIK kepala sekolah serta bendahara diisi sekali di Pengaturan, lalu otomatis terisi di setiap SI baru" },
			{ jenis: "baru", teks: "SPPD manual: buat SPPD tanpa memilih belanja di BKU, tersimpan dan bisa dibuka atau dihapus kapan saja" },
			{ jenis: "baru", teks: "Pelaksana lain di SPPD untuk orang di luar daftar guru, atau salinan guru dengan jabatan/pangkat khusus" },
			{ jenis: "baru", teks: "Dasar surat tugas boleh lebih dari satu baris dan bisa disusun dari surat undangan; poin Untuk bisa ditulis sendiri, misalnya barang yang harus dibawa" },
			{ jenis: "ubah", teks: "Tabel rincian SI lebih ringkas: nama penerima satu baris dan huruf lebih kecil agar banyak baris tetap muat" }
		]
	},
	{
		versi: "0.4.1",
		tanggal: "2026-11-02",
		judul: "Toko SIPLah dari lima marketplace",
		ringkasan: "Katalog toko SIPLah kini bisa diambil dari Gramedia, Intan Pariwara, Temprina, dan Masmedia, selain Toko Ladang.",
		perubahan: [
			{ jenis: "baru", teks: "Tambah toko SIPLah dari Gramedia, Intan Pariwara, Temprina, dan Masmedia cukup dengan menempel link toko; marketplace dikenali otomatis" },
			{ jenis: "baru", teks: "Harga zona ditampilkan sebagai rentang; perbandingan, perkiraan, dan Pakai harga memakai harga tertinggi agar anggaran tidak kurang" },
			{ jenis: "baru", teks: "Tautan Lihat di situs toko membuka halaman produk di marketplace asalnya" },
			{ jenis: "ubah", teks: "Toko yang sangat besar diambil sampai sekitar 3.000 produk, dengan peringatan bila katalog terpotong" },
			{ jenis: "perbaikan", teks: "Nama barang yang panjang di tabel pencocokan Toko SIPLah tidak lagi menumpuk dengan kolom harga" }
		]
	},
	{
		versi: "0.4.0",
		tanggal: "2026-11-02",
		judul: "Lajur: nama baru, banding harga draft RKAS",
		ringkasan: "SIBOS berganti nama menjadi Lajur. Draft RKAS kini bisa dibandingkan dengan harga toko SIPLah, dan aplikasi lebih responsif serta aman saat backup dan restore.",
		perubahan: [
			{ jenis: "ubah", teks: "SIBOS kini bernama Lajur, dengan logo baru. Data, pengaturan, dan koneksi ARKAS tetap sama; tidak perlu mengatur ulang apa pun" },
			{ jenis: "baru", teks: "Bandingkan harga draft RKAS dengan toko SIPLah (Toko Ladang): perkiraan biaya, selisih per item, ganti produk pasangan, dan tombol Pakai harga untuk memperbarui harga satuan draft" },
			{ jenis: "baru", teks: "Sinkronisasi katalog SIPLah menampilkan progres per halaman dan bisa dibatalkan; katalog tidak berubah bila dibatalkan" },
			{ jenis: "ubah", teks: "Halaman Penganggaran RKAS lebih lega: daftar draft pindah ke pemilih di atas sehingga tabel memakai lebar penuh" },
			{ jenis: "ubah", teks: "Tampilan bersudut siku di seluruh aplikasi" },
			{ jenis: "perbaikan", teks: "Aplikasi tidak lagi membeku saat memuat buku kas, export Excel, atau backup; semua proses berat berjalan di latar belakang" },
			{ jenis: "perbaikan", teks: "Salin database ARKAS kini menyertakan transaksi terakhir yang belum tersimpan permanen oleh ARKAS (file -wal)" },
			{ jenis: "perbaikan", teks: "Restore backup aman bila gagal di tengah jalan: data lama dikembalikan otomatis" },
			{ jenis: "perbaikan", teks: "Angka Hemat di SIPLah dan Belanja hanya membandingkan barang yang ditemukan di toko, tidak lagi terlalu besar" },
			{ jenis: "perbaikan", teks: "Total terpilih di Generator SI sama dengan nominal yang dimasukkan ke rincian" },
			{ jenis: "perbaikan", teks: "Pesan gagal SIPLah lebih jelas: toko tidak ditemukan, tidak ada internet, atau server tidak menjawab" },
			{ jenis: "perbaikan", teks: "Muat ulang koneksi ARKAS tidak lagi menghapus salinan sementara yang sedang dipakai" }
		]
	},
	{
		versi: "0.3.0",
		tanggal: "2026-10-29",
		judul: "Katalog Toko SIPLah & Generator Standing Instruction (SI)",
		ringkasan: "Fitur belanja komparasi katalog toko SIPLah otomatis dan Generator Standing Instruction (SI) Bank untuk pemindahbukuan rekening.",
		perubahan: [
			{ jenis: "baru", teks: "Katalog Toko SIPLah: Simpan toko mitra SIPLah (Toko Ladang) hanya dengan link toko, otomatis sinkronisasi katalog dan foto produk" },
			{ jenis: "baru", teks: "Komparasi Belanja SIPLah: Halaman Belanja dengan tampilan kartu komparasi berdampingan (RKAS vs Produk Toko SIPLah) untuk melihat estimasi dan selisih harga" },
			{ jenis: "baru", teks: "Pencocokan Harga Cerdas: Algoritma tokenisasi pencocokan nama produk fleksibel dengan toleransi perbedaan penamaan kata kunci" },
			{ jenis: "baru", teks: "Filter Belanja Realisasi: Menampilkan hanya barang yang belum dibelanjakan berdasarkan realisasi transaksi BKU ARKAS" },
			{ jenis: "baru", teks: "Generator Standing Instruction (SI): Pembuat surat instruksi pemindahbukuan / transfer bank resmi ke Bank Kas Daerah / BJB" },
			{ jenis: "baru", teks: "Pilihan Belanja dari RKAS Bulanan: Ambil rencana belanja bulanan langsung dari kertas kerja ARKAS dengan filter item yang belum dibelanjakan" },
			{ jenis: "baru", teks: "Dukungan Rekanan Non-SIPLah: Input manual rekening penyedia mamin, fotokopi, atau rekanan lokal lainnya beserta potong pajak" },
			{ jenis: "perbaikan", teks: "Pemuatan gambar produk toko SIPLah Toko Ladang menggunakan host Object Storage (OSS) resmi" }
		]
	},
	{
		versi: "0.2.0",
		tanggal: "2026-10-14",
		judul: "Generator dokumen SPJ",
		ringkasan: "Menu Generator baru untuk membuat bukti SPJ konsumsi rapat dan perjalanan dinas langsung dari belanja di BKU ARKAS.",
		perubahan: [
			{ jenis: "baru", teks: "Generator Konsumsi Rapat: Surat Undangan, Daftar Hadir, Berita Acara, dan Notulen dari belanja konsumsi di BKU" },
			{ jenis: "baru", teks: "Judul rapat diambil dari uraian belanja, bisa diganti atau dipilih dari saran; isi notulen menyesuaikan judul" },
			{ jenis: "baru", teks: "Notulis rapat bergilir otomatis dan bisa dipilih dari daftar guru" },
			{ jenis: "baru", teks: "Generator SPPD: Surat Tugas, SPD, Kuitansi, Rincian Biaya & SPPD Rampung, Daftar Pengeluaran Riil, dan Laporan Pelaksanaan Tugas" },
			{ jenis: "baru", teks: "Belanja yang tercatat di rekening lain bisa dicari dan dipilih sendiri di generator" },
			{ jenis: "baru", teks: "Pengaturan: daftar guru dan tenaga kependidikan (NIP, pangkat/golongan, tugas, wali kelas/mata pelajaran)" },
			{ jenis: "ubah", teks: "Dokumen generator memakai huruf maksimal 12pt, termasuk kop surat" }
		]
	},
	{
		versi: "0.1.0",
		tanggal: "2026-10-05",
		judul: "Rilis pertama SIBOS",
		ringkasan: "Pendamping ARKAS untuk menyusun SPJ BOSP: buku kas, laporan, dokumen belanja, dan RKAS dalam satu aplikasi ringan.",
		perubahan: [
			{ jenis: "baru", teks: "Buku Kas Umum, Buku Pembantu Tunai, Bank, dan Pajak langsung dari database ARKAS (hanya baca)" },
			{ jenis: "baru", teks: "Kertas Kerja RKAS format Tahunan, Triwulan, Bulanan, dan Lembar Kertas Kerja, export Excel & PDF" },
			{ jenis: "baru", teks: "Realisasi belanja, Cari Barang & Rekening, dan penyusun draft RKAS (Perubahan/Pergeseran)" },
			{ jenis: "baru", teks: "Cetak Kwitansi A2, Bukti Pengeluaran, Nota Toko, dan dokumen dari template (SP, Kwitansi, BA Serah Terima)" },
			{ jenis: "baru", teks: "Template kanvas dari foto/scan kwitansi kosong, plus export/import template" },
			{ jenis: "baru", teks: "Laporan BA Rekonsiliasi, Rekonsiliasi Bank, SPTJM, K7/K7a, Register Penutupan Kas & Berita Acara" },
			{ jenis: "baru", teks: "Pajak dicatat manual per nota dan otomatis masuk Buku Pembantu Pajak" },
			{ jenis: "baru", teks: "Kop surat, pejabat penandatangan, dan ketua komite otomatis dari ARKAS, tetap bisa diubah" },
			{ jenis: "baru", teks: "Backup & restore data SIBOS, backup otomatis, dan salin arkas.db" },
			{ jenis: "baru", teks: "Tema warna, mode terang/gelap, dan notifikasi pembaruan otomatis" }
		]
	}
];
