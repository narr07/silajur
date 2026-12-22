// Katalog jenis rapat SD: judul, tujuan undangan, dan isi notulen otomatis.
// Disusun dari rapat yang lazim di SD: siklus BOSP (RKAS, perubahan, laporan), kalender
// tahun pelajaran (awal tahun, asesmen, kenaikan kelas, kelulusan, SPMB, MPLS), program
// sekolah (kokurikuler, literasi, UKS, TPPK, lingkungan), serta rapat komite dan orang tua.

import type { RapatData } from "./rapat";

export const KEPADA_GURU = "Bapak/Ibu Dewan Guru dan Tenaga Kependidikan";
export const KEPADA_KOMITE = "Bapak/Ibu Pengurus Komite Sekolah, Dewan Guru, dan Tenaga Kependidikan";
export const KEPADA_ORTU = "Bapak/Ibu Orang Tua/Wali Murid";

export interface JenisRapat {
	judul: string
	kelompok: string
	/** Dicocokkan ke judul (tanpa kata "Rapat"). Urutan katalog = prioritas, jadi yang khusus lebih dulu. */
	cocok: RegExp
	kepada?: string
	arahan: string
	pembahasan: string
	keputusan: string[]
}

const BOSP = "Anggaran & BOSP";
const KURIKULUM = "Kurikulum & pembelajaran";
const PENILAIAN = "Penilaian & kenaikan kelas";
const MURID = "Kemuridan & program sekolah";
const SARPRAS = "Sarana & administrasi";
const KOMITE = "Komite & orang tua";
const UMUM = "Umum";

export const JENIS_RAPAT: JenisRapat[] = [
	// Anggaran & BOSP
	{
		judul: "Rapat Perubahan RKAS",
		kelompok: BOSP,
		cocok: /perubahan (?:rkas|anggaran)|pergeseran|revisi (?:rkas|anggaran)|rkas perubahan/i,
		kepada: KEPADA_KOMITE,
		arahan: "Pimpinan rapat menyampaikan perlunya penyesuaian RKAS karena adanya perubahan kebutuhan, harga, atau pagu dana BOSP, dan menegaskan bahwa perubahan tetap mengacu pada petunjuk teknis yang berlaku.",
		pembahasan: "Bendahara memaparkan realisasi anggaran sampai saat ini dan kegiatan yang perlu digeser, ditambah, atau dikurangi. Peserta membahas alasan setiap perubahan dan dampaknya terhadap program prioritas sekolah.",
		keputusan: [
			"Perubahan RKAS disetujui sesuai hasil pembahasan dan tetap dalam batas pagu dana BOSP.",
			"Kegiatan yang dikurangi atau digeser dicatat beserta alasannya sebagai lampiran berita acara.",
			"Tim BOSP sekolah memperbarui RKAS di aplikasi ARKAS dan mengajukan pengesahan perubahan."
		]
	},
	{
		judul: "Rapat Pertanggungjawaban Dana BOSP",
		kelompok: BOSP,
		cocok: /pertanggungjawaban|akhir tahun anggaran|tutup buku/i,
		kepada: KEPADA_KOMITE,
		arahan: "Pimpinan rapat menyampaikan bahwa penggunaan dana BOSP wajib dipertanggungjawabkan secara terbuka kepada warga sekolah dan komite.",
		pembahasan: "Bendahara memaparkan penerimaan, penggunaan, dan sisa dana BOSP selama tahun anggaran beserta bukti pendukungnya. Peserta mencermati kesesuaian realisasi dengan RKAS.",
		keputusan: [
			"Laporan pertanggungjawaban penggunaan dana BOSP tahun anggaran berjalan diterima oleh peserta rapat.",
			"Sisa dana, bila ada, dicatat dan digunakan sesuai ketentuan pada tahun anggaran berikutnya.",
			"Ringkasan penggunaan dana diumumkan di papan informasi sekolah."
		]
	},
	{
		judul: "Rapat Evaluasi Penggunaan Dana BOSP",
		kelompok: BOSP,
		cocok: /evaluasi (?:penggunaan|dana|bos)|realisasi|laporan (?:penggunaan|dana|bos|keuangan)|\bspj\b|monitoring/i,
		arahan: "Pimpinan rapat menyampaikan pentingnya keterbukaan dan ketertiban administrasi dalam penggunaan dana BOSP.",
		pembahasan: "Bendahara memaparkan realisasi penerimaan dan penggunaan dana pada periode berjalan. Peserta mencermati kegiatan yang sudah dan belum terlaksana beserta kendalanya.",
		keputusan: [
			"Laporan realisasi penggunaan dana BOSP periode berjalan diterima oleh peserta rapat.",
			"Kegiatan yang belum terlaksana dijadwalkan ulang pada periode berikutnya.",
			"Bukti pengeluaran dilengkapi dan diarsipkan sesuai ketentuan."
		]
	},
	{
		judul: "Rapat Penyusunan RKAS",
		kelompok: BOSP,
		cocok: /rkas|anggaran|rencana kegiatan/i,
		kepada: KEPADA_KOMITE,
		arahan: "Pimpinan rapat menyampaikan pagu dana BOSP yang diterima sekolah dan menekankan agar penyusunan anggaran mengacu pada rapor pendidikan, kebutuhan prioritas sekolah, serta petunjuk teknis yang berlaku.",
		pembahasan: "Peserta menyampaikan usulan kebutuhan tiap kelas dan bidang, menentukan skala prioritas kegiatan, lalu menyesuaikannya dengan pagu anggaran yang tersedia.",
		keputusan: [
			"Rencana kegiatan dan anggaran disusun berdasarkan prioritas kebutuhan sekolah dan disesuaikan dengan pagu dana BOSP.",
			"Usulan kebutuhan yang belum tertampung dicatat untuk dipertimbangkan pada perubahan anggaran berikutnya.",
			"Tim BOSP sekolah menuangkan hasil rapat ke dalam aplikasi ARKAS."
		]
	},
	{
		judul: "Rapat Perencanaan Berbasis Data",
		kelompok: BOSP,
		cocok: /rapor pendidikan|berbasis data|\bpbd\b|evaluasi diri|\beds\b/i,
		arahan: "Pimpinan rapat menyampaikan hasil rapor pendidikan sekolah dan mengajak peserta menjadikannya dasar perencanaan program dan anggaran.",
		pembahasan: "Peserta mencermati indikator rapor pendidikan yang masih rendah, mencari akar masalahnya, lalu menentukan program perbaikan yang dapat dilakukan sekolah.",
		keputusan: [
			"Indikator prioritas yang akan diperbaiki ditetapkan sesuai hasil pembahasan.",
			"Program perbaikan dituangkan ke dalam rencana kerja dan RKAS sekolah.",
			"Pelaksanaan program perbaikan dipantau dan dievaluasi secara berkala."
		]
	},
	{
		judul: "Rapat Penyusunan Rencana Kerja Sekolah",
		kelompok: BOSP,
		cocok: /rencana kerja|\brks\b|\brkjm\b|\brkt\b/i,
		kepada: KEPADA_KOMITE,
		arahan: "Pimpinan rapat menyampaikan visi, misi, dan tujuan sekolah sebagai arah penyusunan rencana kerja jangka menengah dan tahunan.",
		pembahasan: "Peserta membahas hasil evaluasi diri sekolah, menetapkan sasaran program, dan menyusun rencana kegiatan beserta penanggung jawabnya.",
		keputusan: [
			"Rencana kerja sekolah disusun sesuai hasil pembahasan dan selaras dengan visi dan misi sekolah.",
			"Setiap program memiliki penanggung jawab dan jadwal pelaksanaan.",
			"Rencana kerja tahunan menjadi dasar penyusunan RKAS."
		]
	},
	{
		judul: "Rapat Pengadaan Barang dan Jasa",
		kelompok: BOSP,
		cocok: /pengadaan|siplah|belanja barang/i,
		arahan: "Pimpinan rapat menekankan agar pengadaan barang dan jasa dilakukan secara efisien, transparan, dan sesuai ketentuan, termasuk melalui SIPLah.",
		pembahasan: "Peserta membahas daftar kebutuhan barang dan jasa, spesifikasi, perkiraan harga, waktu pengadaan, serta pemeriksaan barang yang diterima.",
		keputusan: [
			"Daftar kebutuhan dan spesifikasi barang/jasa ditetapkan sesuai RKAS.",
			"Pengadaan dilakukan melalui SIPLah atau penyedia sesuai ketentuan yang berlaku.",
			"Barang yang diterima diperiksa dan dicatat sebelum digunakan."
		]
	},

	// Kurikulum & pembelajaran
	{
		judul: "Rapat Persiapan Awal Tahun Pelajaran",
		kelompok: KURIKULUM,
		cocok: /awal tahun|tahun ajaran|tahun pelajaran|pembagian tugas/i,
		arahan: "Pimpinan rapat menyampaikan arah program sekolah dan mengajak seluruh guru menyiapkan pembelajaran dengan baik.",
		pembahasan: "Peserta membahas pembagian tugas mengajar dan tugas tambahan, kalender pendidikan, jadwal pelajaran, serta kesiapan perangkat pembelajaran.",
		keputusan: [
			"Pembagian tugas mengajar dan tugas tambahan ditetapkan sesuai hasil musyawarah.",
			"Setiap guru menyiapkan perangkat pembelajaran sebelum kegiatan belajar dimulai.",
			"Kalender pendidikan dan jadwal pelajaran diberlakukan sesuai kesepakatan rapat."
		]
	},
	{
		judul: "Rapat Penyusunan Kurikulum Operasional Sekolah",
		kelompok: KURIKULUM,
		cocok: /kurikulum|\bkosp\b|\bksp\b/i,
		kepada: KEPADA_KOMITE,
		arahan: "Pimpinan rapat menyampaikan bahwa kurikulum operasional sekolah perlu ditinjau setiap tahun agar sesuai dengan karakteristik murid dan lingkungan sekolah.",
		pembahasan: "Peserta meninjau visi, misi, dan tujuan sekolah, pengorganisasian pembelajaran, muatan lokal, kegiatan kokurikuler dan ekstrakurikuler, serta rencana asesmen.",
		keputusan: [
			"Kurikulum operasional sekolah disempurnakan sesuai hasil pembahasan.",
			"Dokumen kurikulum disahkan oleh kepala sekolah setelah mendapat pertimbangan komite.",
			"Seluruh guru menjadikan kurikulum operasional sekolah sebagai acuan pembelajaran."
		]
	},
	{
		judul: "Rapat Penyusunan Kalender Pendidikan dan Program Semester",
		kelompok: KURIKULUM,
		cocok: /kalender|program (?:semester|tahunan)|\bprota\b|\bpromes\b|jadwal pelajaran/i,
		arahan: "Pimpinan rapat menyampaikan kalender pendidikan dari dinas pendidikan sebagai acuan penyusunan kalender sekolah.",
		pembahasan: "Peserta menyesuaikan hari efektif, libur, dan kegiatan sekolah, lalu menyusun program tahunan, program semester, dan jadwal pelajaran.",
		keputusan: [
			"Kalender pendidikan sekolah ditetapkan sesuai kalender dinas dan kegiatan sekolah.",
			"Guru menyusun program tahunan dan program semester berdasarkan kalender yang ditetapkan.",
			"Jadwal pelajaran diberlakukan mulai awal semester."
		]
	},
	{
		judul: "Rapat Supervisi Akademik",
		kelompok: KURIKULUM,
		cocok: /supervisi/i,
		arahan: "Pimpinan rapat menyampaikan bahwa supervisi akademik bertujuan membantu guru meningkatkan mutu pembelajaran, bukan mencari kesalahan.",
		pembahasan: "Peserta membahas jadwal supervisi, instrumen yang digunakan, perangkat pembelajaran yang perlu disiapkan, serta tindak lanjut hasil supervisi.",
		keputusan: [
			"Jadwal dan instrumen supervisi akademik ditetapkan sesuai hasil rapat.",
			"Guru menyiapkan perangkat pembelajaran sebelum jadwal supervisi.",
			"Hasil supervisi ditindaklanjuti dengan pembinaan dan refleksi bersama."
		]
	},
	{
		judul: "Rapat Komunitas Belajar Guru",
		kelompok: KURIKULUM,
		cocok: /komunitas belajar|kombel|\bkkg\b/i,
		arahan: "Pimpinan rapat mengajak guru saling berbagi praktik baik agar mutu pembelajaran meningkat bersama.",
		pembahasan: "Peserta membahas topik belajar bersama, berbagi pengalaman dan kendala pembelajaran di kelas, serta menyusun rencana penerapan di kelas masing-masing.",
		keputusan: [
			"Topik dan jadwal kegiatan komunitas belajar berikutnya ditetapkan bersama.",
			"Setiap guru menerapkan hasil belajar bersama di kelasnya.",
			"Hasil penerapan dibagikan pada pertemuan berikutnya sebagai bahan refleksi."
		]
	},
	{
		judul: "Rapat Pengelolaan Kinerja Guru",
		kelompok: KURIKULUM,
		cocok: /kinerja|\bskp\b|\bpmm\b|ruang gtk/i,
		arahan: "Pimpinan rapat menyampaikan tahapan pengelolaan kinerja guru dan tenaga kependidikan beserta tenggat waktunya.",
		pembahasan: "Peserta membahas penyusunan rencana hasil kerja, pemilihan praktik kinerja, pengumpulan bukti dukung, serta jadwal observasi kelas.",
		keputusan: [
			"Setiap guru menyusun rencana kinerja sesuai tenggat yang ditetapkan.",
			"Observasi kelas dilaksanakan sesuai jadwal yang disepakati.",
			"Bukti dukung kinerja diunggah tepat waktu di platform yang ditentukan."
		]
	},
	{
		judul: "Rapat Persiapan Kegiatan Kokurikuler",
		kelompok: KURIKULUM,
		cocok: /kokurikuler|\bp5\b|projek|proyek penguatan|profil pelajar/i,
		arahan: "Pimpinan rapat menyampaikan bahwa kegiatan kokurikuler bertujuan menguatkan karakter dan kompetensi murid melalui pengalaman belajar yang bermakna.",
		pembahasan: "Peserta membahas tema kegiatan, pembagian kelas dan fasilitator, jadwal pelaksanaan, kebutuhan bahan, serta bentuk gelar karya murid.",
		keputusan: [
			"Tema dan jadwal kegiatan kokurikuler ditetapkan sesuai hasil rapat.",
			"Setiap fasilitator menyiapkan modul dan bahan kegiatan.",
			"Hasil karya murid ditampilkan dalam gelar karya di akhir kegiatan."
		]
	},
	{
		judul: "Rapat Program Literasi dan Numerasi",
		kelompok: KURIKULUM,
		cocok: /literasi|numerasi|perpustakaan|gemar membaca/i,
		arahan: "Pimpinan rapat menyampaikan hasil literasi dan numerasi murid serta mengajak seluruh guru menjadikannya prioritas.",
		pembahasan: "Peserta membahas kegiatan membaca rutin, pemanfaatan perpustakaan dan pojok baca, pendampingan murid yang belum lancar membaca dan berhitung, serta pelibatan orang tua.",
		keputusan: [
			"Kegiatan literasi dan numerasi rutin dilaksanakan sesuai jadwal yang disepakati.",
			"Murid yang memerlukan pendampingan khusus didata dan dibimbing oleh wali kelas.",
			"Perkembangan literasi dan numerasi murid dipantau setiap bulan."
		]
	},

	// Penilaian & kenaikan kelas
	{
		judul: "Rapat Persiapan Tes Kemampuan Akademik",
		kelompok: PENILAIAN,
		cocok: /\btka\b|tes kemampuan akademik/i,
		arahan: "Pimpinan rapat menekankan agar tes kemampuan akademik dilaksanakan dengan jujur, tertib, dan sesuai petunjuk teknis.",
		pembahasan: "Peserta membahas pendataan peserta, kesiapan sarana, simulasi, susunan panitia dan pengawas, serta jadwal pelaksanaan.",
		keputusan: [
			"Susunan panitia dan jadwal pelaksanaan ditetapkan sesuai petunjuk teknis.",
			"Data peserta diperiksa dan dipastikan benar sebelum batas waktu.",
			"Murid mengikuti simulasi sebelum pelaksanaan."
		]
	},
	{
		judul: "Rapat Persiapan Asesmen Nasional",
		kelompok: PENILAIAN,
		cocok: /\banbk\b|asesmen nasional|\bakm\b/i,
		arahan: "Pimpinan rapat menyampaikan bahwa asesmen nasional menjadi bahan perbaikan mutu sekolah, sehingga harus dilaksanakan dengan jujur dan sungguh-sungguh.",
		pembahasan: "Peserta membahas data peserta, kesiapan perangkat dan jaringan, proktor dan teknisi, jadwal gladi bersih, serta pelaksanaan survei karakter dan lingkungan belajar.",
		keputusan: [
			"Proktor, teknisi, dan pengawas ditetapkan sesuai hasil rapat.",
			"Perangkat dan jaringan diuji sebelum gladi bersih.",
			"Murid peserta diberi pengenalan soal dan tata cara pelaksanaan."
		]
	},
	{
		judul: "Rapat Persiapan Asesmen Sumatif",
		kelompok: PENILAIAN,
		cocok: /asesmen|ujian|penilaian|sumatif|ulangan|\bpts\b|\bpas\b|\bsas\b|\bsts\b|\bpat\b/i,
		arahan: "Pimpinan rapat menekankan agar penilaian dilaksanakan dengan jujur, tertib, dan sesuai jadwal.",
		pembahasan: "Peserta membahas jadwal pelaksanaan, pembagian tugas panitia dan pengawas, penyusunan dan penggandaan naskah soal, serta tata tertib pelaksanaan.",
		keputusan: [
			"Jadwal pelaksanaan dan susunan panitia ditetapkan sesuai hasil rapat.",
			"Guru menyerahkan naskah soal dan kisi-kisi kepada panitia sesuai tenggat yang disepakati.",
			"Hasil penilaian diolah dan dilaporkan kepada orang tua/wali murid."
		]
	},
	{
		judul: "Rapat Kenaikan Kelas",
		kelompok: PENILAIAN,
		cocok: /kenaikan kelas|naik kelas/i,
		arahan: "Pimpinan rapat meminta agar keputusan kenaikan kelas diambil secara objektif berdasarkan data nilai, kehadiran, dan sikap murid.",
		pembahasan: "Wali kelas memaparkan rekap nilai, kehadiran, dan catatan perkembangan murid. Peserta membahas murid yang memerlukan pertimbangan khusus.",
		keputusan: [
			"Kenaikan kelas ditetapkan berdasarkan kriteria yang berlaku di sekolah.",
			"Murid yang memerlukan pertimbangan khusus mendapat program pendampingan.",
			"Hasil keputusan disampaikan kepada orang tua/wali murid saat pembagian rapor."
		]
	},
	{
		judul: "Rapat Penetapan Kelulusan",
		kelompok: PENILAIAN,
		cocok: /kelulusan|\blulus/i,
		arahan: "Pimpinan rapat menyampaikan kriteria kelulusan yang ditetapkan sekolah dan meminta keputusan diambil secara objektif.",
		pembahasan: "Wali kelas 6 memaparkan penyelesaian program pembelajaran, hasil asesmen, dan catatan sikap murid. Peserta mencermati pemenuhan kriteria kelulusan setiap murid.",
		keputusan: [
			"Murid kelas 6 yang memenuhi kriteria dinyatakan lulus sesuai hasil rapat.",
			"Surat keterangan lulus dan ijazah disiapkan sesuai ketentuan.",
			"Pengumuman kelulusan disampaikan kepada orang tua/wali murid sesuai jadwal."
		]
	},
	{
		judul: "Rapat Pembagian Rapor",
		kelompok: PENILAIAN,
		cocok: /rapor/i,
		arahan: "Pimpinan rapat meminta wali kelas menyelesaikan rapor tepat waktu dan menyampaikan perkembangan murid dengan bahasa yang membangun.",
		pembahasan: "Peserta membahas kelengkapan nilai dan deskripsi rapor, jadwal pembagian rapor, serta hal-hal yang perlu disampaikan kepada orang tua.",
		keputusan: [
			"Wali kelas menyelesaikan pengisian rapor sesuai jadwal.",
			"Rapor dibagikan langsung kepada orang tua/wali murid sesuai jadwal yang disepakati.",
			"Catatan perkembangan murid disampaikan sebagai bahan bimbingan di rumah."
		]
	},
	{
		judul: "Rapat Persiapan Pelepasan Murid Kelas 6",
		kelompok: PENILAIAN,
		cocok: /pelepasan|perpisahan|wisuda|purnawiyata/i,
		kepada: KEPADA_KOMITE,
		arahan: "Pimpinan rapat menyampaikan agar kegiatan pelepasan berlangsung sederhana, khidmat, dan tidak memberatkan orang tua.",
		pembahasan: "Peserta membahas susunan acara, panitia, tempat, pengisi acara, serta kebutuhan dan sumber biaya kegiatan.",
		keputusan: [
			"Susunan acara dan panitia pelepasan ditetapkan sesuai hasil rapat.",
			"Kegiatan dilaksanakan secara sederhana dan tidak memberatkan orang tua.",
			"Panitia melaporkan persiapan kepada kepala sekolah secara berkala."
		]
	},

	// Kemuridan & program sekolah
	{
		judul: "Rapat Persiapan MPLS",
		kelompok: MURID,
		cocok: /\bmpls\b|masa pengenalan|pengenalan lingkungan/i,
		arahan: "Pimpinan rapat menyampaikan bahwa masa pengenalan lingkungan sekolah harus ramah anak, menyenangkan, dan bebas dari perundungan.",
		pembahasan: "Peserta membahas jadwal, materi pengenalan, pembagian tugas guru pendamping, serta kesiapan kelas untuk murid baru.",
		keputusan: [
			"Jadwal dan materi MPLS ditetapkan sesuai hasil rapat.",
			"Guru kelas 1 dan guru pendamping menyiapkan kegiatan pengenalan yang ramah anak.",
			"Kegiatan MPLS dilaksanakan tanpa perpeloncoan dalam bentuk apa pun."
		]
	},
	{
		judul: "Rapat Penerimaan Murid Baru",
		kelompok: MURID,
		cocok: /\bppdb\b|\bspmb\b|penerimaan (?:peserta didik|murid|siswa)|murid baru|siswa baru/i,
		arahan: "Pimpinan rapat menekankan agar penerimaan murid baru berjalan objektif, transparan, dan sesuai ketentuan dinas pendidikan.",
		pembahasan: "Peserta membahas daya tampung, jadwal dan jalur pendaftaran, susunan panitia, serta sosialisasi kepada masyarakat.",
		keputusan: [
			"Susunan panitia dan jadwal penerimaan murid baru ditetapkan sesuai hasil rapat.",
			"Daya tampung disesuaikan dengan jumlah rombongan belajar dan ruang kelas yang tersedia.",
			"Sosialisasi dilakukan melalui papan informasi sekolah dan pertemuan dengan masyarakat."
		]
	},
	{
		judul: "Rapat Pembinaan Ekstrakurikuler",
		kelompok: MURID,
		cocok: /ekstrakurikuler|ekskul|pramuka/i,
		arahan: "Pimpinan rapat menyampaikan bahwa ekstrakurikuler menjadi wadah pengembangan minat, bakat, dan karakter murid.",
		pembahasan: "Peserta membahas jenis ekstrakurikuler yang dibuka, pembina, jadwal latihan, serta kebutuhan sarana pendukung.",
		keputusan: [
			"Jenis ekstrakurikuler dan pembinanya ditetapkan sesuai hasil rapat.",
			"Jadwal latihan diumumkan kepada murid dan orang tua.",
			"Pembina melaporkan perkembangan kegiatan setiap akhir semester."
		]
	},
	{
		judul: "Rapat Persiapan Lomba Murid",
		kelompok: MURID,
		cocok: /lomba|\bo2sn\b|\bfls[23]n\b|\bosn\b|olimpiade|porseni|kompetisi/i,
		arahan: "Pimpinan rapat mengajak guru membina murid berprestasi dan menyiapkan peserta lomba dengan sungguh-sungguh.",
		pembahasan: "Peserta membahas cabang lomba yang diikuti, seleksi murid, guru pembimbing, jadwal latihan, serta kebutuhan perlengkapan dan pendaftaran.",
		keputusan: [
			"Peserta dan guru pembimbing setiap cabang lomba ditetapkan sesuai hasil seleksi.",
			"Latihan dilaksanakan sesuai jadwal tanpa mengganggu pembelajaran.",
			"Pendaftaran dan kelengkapan administrasi diselesaikan sebelum batas waktu."
		]
	},
	{
		judul: "Rapat Tim Pencegahan dan Penanganan Kekerasan",
		kelompok: MURID,
		cocok: /kekerasan|\btppk\b|perundungan|bullying|anti ?bully/i,
		arahan: "Pimpinan rapat menegaskan komitmen sekolah untuk menciptakan lingkungan belajar yang aman dan bebas dari kekerasan.",
		pembahasan: "Peserta membahas program pencegahan kekerasan, mekanisme pelaporan dan penanganan kasus, sosialisasi kepada murid dan orang tua, serta peran tim di sekolah.",
		keputusan: [
			"Program pencegahan kekerasan dilaksanakan sesuai rencana yang disepakati.",
			"Mekanisme pelaporan diumumkan kepada murid, guru, dan orang tua.",
			"Setiap laporan ditangani segera dan dijaga kerahasiaannya."
		]
	},
	{
		judul: "Rapat Program Kesehatan Sekolah",
		kelompok: MURID,
		cocok: /\buks\b|kesehatan|\bbias\b|imunisasi|\bgizi\b|makan bergizi|\bmbg\b/i,
		arahan: "Pimpinan rapat menyampaikan pentingnya kesehatan murid sebagai pendukung keberhasilan belajar.",
		pembahasan: "Peserta membahas kegiatan usaha kesehatan sekolah, pemeriksaan kesehatan berkala, kerja sama dengan puskesmas, kebersihan lingkungan, serta pemenuhan gizi murid.",
		keputusan: [
			"Program kesehatan sekolah dilaksanakan sesuai jadwal yang disepakati.",
			"Sekolah berkoordinasi dengan puskesmas untuk pemeriksaan dan imunisasi.",
			"Wali kelas memantau kesehatan dan kebersihan murid di kelasnya."
		]
	},
	{
		judul: "Rapat Program Sekolah Berbasis Lingkungan",
		kelompok: MURID,
		cocok: /adiwiyata|lingkungan hidup|berbasis lingkungan|kebersihan|bank sampah|penghijauan|sekolah sehat/i,
		arahan: "Pimpinan rapat mengajak seluruh warga sekolah membiasakan perilaku peduli dan berbudaya lingkungan.",
		pembahasan: "Peserta membahas kegiatan kebersihan, pemilahan sampah, penghijauan, hemat air dan listrik, serta pembagian tanggung jawab tiap kelas.",
		keputusan: [
			"Program sekolah berbasis lingkungan dilaksanakan sesuai rencana yang disepakati.",
			"Setiap kelas bertanggung jawab atas kebersihan dan tanaman di area masing-masing.",
			"Kegiatan dievaluasi setiap bulan."
		]
	},
	{
		judul: "Rapat Persiapan Peringatan Hari Besar",
		kelompok: MURID,
		cocok: /peringatan|hari besar|\bphb[in]\b|\bhut\b|kemerdekaan|maulid|\bisra\b|ramadh?an|hari guru|hari pendidikan|hardiknas|hari anak|hari santri/i,
		arahan: "Pimpinan rapat menyampaikan bahwa peringatan hari besar menjadi sarana menanamkan nilai keagamaan dan kebangsaan kepada murid.",
		pembahasan: "Peserta membahas bentuk kegiatan, susunan acara, panitia, lomba atau penampilan murid, serta kebutuhan biaya dan perlengkapan.",
		keputusan: [
			"Bentuk kegiatan dan susunan panitia ditetapkan sesuai hasil rapat.",
			"Kegiatan dilaksanakan secara sederhana dan melibatkan seluruh murid.",
			"Panitia melaporkan pelaksanaan kegiatan kepada kepala sekolah."
		]
	},

	// Sarana & administrasi
	{
		judul: "Rapat Pemeliharaan Sarana dan Prasarana",
		kelompok: SARPRAS,
		cocok: /pemeliharaan|perbaikan|rehab|sarana|prasarana|sarpras/i,
		arahan: "Pimpinan rapat menyampaikan pentingnya sarana dan prasarana yang aman dan layak untuk mendukung pembelajaran.",
		pembahasan: "Peserta mendata kerusakan ruang dan perlengkapan sekolah, menentukan prioritas perbaikan, serta memperkirakan kebutuhan bahan dan tenaga.",
		keputusan: [
			"Prioritas pemeliharaan ditetapkan berdasarkan tingkat kerusakan dan keselamatan murid.",
			"Pemeliharaan dilaksanakan sesuai anggaran yang tersedia di RKAS.",
			"Hasil pemeliharaan didokumentasikan sebagai bukti pertanggungjawaban."
		]
	},
	{
		judul: "Rapat Inventarisasi Barang Milik Daerah",
		kelompok: SARPRAS,
		cocok: /inventaris|barang milik|\bbmd\b|\baset\b|stoc?k opname/i,
		arahan: "Pimpinan rapat menyampaikan kewajiban sekolah menatausahakan barang milik daerah secara tertib.",
		pembahasan: "Peserta membahas pencatatan barang baru, pengecekan kondisi barang, pemberian label, serta barang rusak berat yang perlu diusulkan penghapusannya.",
		keputusan: [
			"Inventarisasi barang dilaksanakan sesuai jadwal dan pembagian tugas yang disepakati.",
			"Barang baru dicatat dan diberi label sebelum digunakan.",
			"Barang rusak berat didata untuk diusulkan penghapusannya sesuai ketentuan."
		]
	},
	{
		judul: "Rapat Pemutakhiran Data Dapodik",
		kelompok: SARPRAS,
		cocok: /dapodik|pendataan|validasi data|data pokok/i,
		arahan: "Pimpinan rapat menyampaikan bahwa data pokok pendidikan menjadi dasar penyaluran dana BOSP dan berbagai layanan, sehingga harus benar dan mutakhir.",
		pembahasan: "Peserta membahas data murid, guru, rombongan belajar, dan sarana yang perlu diperbarui, serta jadwal sinkronisasi.",
		keputusan: [
			"Wali kelas memeriksa dan melengkapi data murid di kelasnya.",
			"Operator memperbarui dan menyinkronkan data sebelum batas waktu.",
			"Data yang sudah dimutakhirkan diperiksa kembali oleh kepala sekolah."
		]
	},
	{
		judul: "Rapat Persiapan Akreditasi Sekolah",
		kelompok: SARPRAS,
		cocok: /akreditasi|visitasi/i,
		kepada: KEPADA_KOMITE,
		arahan: "Pimpinan rapat menyampaikan bahwa akreditasi menjadi cermin mutu layanan sekolah dan perlu disiapkan bersama.",
		pembahasan: "Peserta membahas instrumen akreditasi, pembagian tugas penyiapan bukti dan dokumen, serta persiapan wawancara dan observasi saat visitasi.",
		keputusan: [
			"Tim persiapan akreditasi dan pembagian tugasnya ditetapkan sesuai hasil rapat.",
			"Dokumen dan bukti pendukung dilengkapi sesuai jadwal.",
			"Kesiapan akreditasi ditinjau kembali pada rapat berikutnya."
		]
	},

	// Komite & orang tua
	{
		judul: "Rapat Pembentukan Pengurus Komite Sekolah",
		kelompok: KOMITE,
		cocok: /pembentukan (?:pengurus )?komite|pemilihan (?:pengurus )?komite|pengurus komite/i,
		kepada: KEPADA_ORTU,
		arahan: "Pimpinan rapat menyampaikan peran komite sekolah dan masa bakti pengurus sesuai ketentuan yang berlaku.",
		pembahasan: "Peserta membahas tata cara pemilihan, unsur keanggotaan dari orang tua, tokoh masyarakat, dan pakar pendidikan, lalu memilih pengurus.",
		keputusan: [
			"Pengurus komite sekolah terpilih ditetapkan sesuai hasil musyawarah.",
			"Susunan pengurus ditetapkan dengan surat keputusan kepala sekolah.",
			"Pengurus komite menyusun program kerja bersama sekolah."
		]
	},
	{
		judul: "Rapat Orang Tua/Wali Murid",
		kelompok: KOMITE,
		cocok: /orang tua|wali murid|paguyuban|parenting/i,
		kepada: KEPADA_ORTU,
		arahan: "Pimpinan rapat menyampaikan program sekolah dan mengajak orang tua mendukung kegiatan belajar murid di sekolah dan di rumah.",
		pembahasan: "Sekolah memaparkan program, tata tertib, dan perkembangan pembelajaran. Orang tua menyampaikan masukan serta bentuk dukungan yang dapat diberikan.",
		keputusan: [
			"Orang tua mendukung pelaksanaan program sekolah.",
			"Masukan dari orang tua ditampung sebagai bahan perbaikan layanan sekolah.",
			"Komunikasi antara sekolah dan orang tua dilanjutkan melalui wali kelas."
		]
	},
	{
		judul: "Rapat Komite Sekolah",
		kelompok: KOMITE,
		cocok: /komite/i,
		kepada: KEPADA_KOMITE,
		arahan: "Pimpinan rapat menyampaikan program sekolah dan mengajak komite memberi pertimbangan serta dukungan.",
		pembahasan: "Sekolah memaparkan program dan kebutuhan sekolah. Komite menyampaikan masukan serta bentuk dukungan yang dapat diberikan.",
		keputusan: [
			"Komite mendukung pelaksanaan program sekolah.",
			"Masukan komite ditampung sebagai bahan perbaikan layanan sekolah.",
			"Sekolah dan komite melakukan koordinasi secara berkala."
		]
	},

	// Umum
	{
		judul: "Rapat Evaluasi Program Sekolah",
		kelompok: UMUM,
		cocok: /evaluasi|refleksi/i,
		arahan: "Pimpinan rapat mengajak peserta merefleksikan pelaksanaan program sekolah secara jujur sebagai bahan perbaikan.",
		pembahasan: "Peserta membahas program yang sudah berjalan baik, kendala yang dihadapi, serta usulan perbaikan untuk periode berikutnya.",
		keputusan: [
			"Program yang berjalan baik dilanjutkan dan dikembangkan.",
			"Kendala yang ditemukan diperbaiki sesuai usulan yang disepakati.",
			"Hasil evaluasi menjadi bahan perencanaan periode berikutnya."
		]
	},
	{
		judul: "Rapat Dinas Dewan Guru",
		kelompok: UMUM,
		cocok: /\bdinas\b|bulanan|rutin|koordinasi|dewan guru/i,
		arahan: "Pimpinan rapat menyampaikan informasi dari dinas pendidikan dan perkembangan kegiatan sekolah.",
		pembahasan: "Peserta membahas pelaksanaan pembelajaran, kedisiplinan guru dan murid, kegiatan sekolah bulan berjalan, serta rencana kegiatan bulan berikutnya.",
		keputusan: [
			"Informasi dari dinas pendidikan ditindaklanjuti sesuai ketentuan.",
			"Seluruh guru menjaga kedisiplinan dan ketertiban pembelajaran.",
			"Rencana kegiatan bulan berikutnya dilaksanakan sesuai pembagian tugas."
		]
	}
];

const AWALAN_RAPAT = /^rapat\b/i;

/** Kolom yang isinya mengikuti judul rapat selama belum diubah manual. */
export const KOLOM_ISI = ["agenda", "kepada", "arahan", "pembahasan", "keputusan"] as const;

/** Jenis rapat yang cocok dengan judul, atau undefined bila tidak ada. */
export const jenisDariJudul = (namaKegiatan: string) => {
	const topik = namaKegiatan.trim().replace(AWALAN_RAPAT, "").trim();
	return topik ? JENIS_RAPAT.find((j) => j.cocok.test(topik)) : undefined;
};

/** Agenda, tujuan undangan, dan isi notulen dari judul rapat: memakai jenis yang cocok, atau kalimat umum. */
export const isiRapat = (namaKegiatan: string): Pick<RapatData, typeof KOLOM_ISI[number]> => {
	const topik = namaKegiatan.trim().replace(AWALAN_RAPAT, "").trim() || "kegiatan sekolah";
	const jenis = jenisDariJudul(namaKegiatan);
	const isi = jenis ?? {
		arahan: `Pimpinan rapat menyampaikan maksud dan tujuan rapat ${topik} serta mengajak seluruh peserta berperan aktif dalam pembahasan.`,
		pembahasan: `Peserta membahas rencana, pembagian tugas, jadwal, dan kebutuhan yang berkaitan dengan ${topik}.`,
		keputusan: [
			`Peserta rapat menyepakati hasil pembahasan ${topik}.`,
			"Pelaksanaan kegiatan berpedoman pada ketentuan yang berlaku.",
			"Hasil rapat ditindaklanjuti oleh masing-masing penanggung jawab sesuai tugasnya."
		]
	};
	return {
		agenda: `Pembahasan ${topik}`,
		kepada: jenis?.kepada ?? KEPADA_GURU,
		arahan: isi.arahan,
		pembahasan: isi.pembahasan,
		keputusan: isi.keputusan.join("\n")
	};
};
