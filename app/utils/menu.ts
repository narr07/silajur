import type { NavigationMenuItem } from "@nuxt/ui";

export interface MenuPage {
	label: string
	icon: string
	to: string
	/** Fase rilis saat menu ini dikerjakan. */
	phase: number
	description: string
	redesign?: boolean
}

export interface MenuGroup {
	title: string
	pages: MenuPage[]
}

/** Susunan menu aplikasi, dikelompokkan per bagian. */
export const menuGroups: MenuGroup[] = [
	{
		title: "",
		pages: [
			{ label: "Dashboard", icon: "i-lucide-layout-dashboard", to: "/", phase: 4, description: "Ringkasan keuangan, status RKAS dan BKU, grafik, dan peringatan." }
		]
	},
	{
		title: "Penganggaran",
		pages: [
			{ label: "Kertas Kerja (RKAS)", icon: "i-lucide-file-spreadsheet", to: "/penganggaran/kertas-kerja", phase: 4, description: "RKAS per program, kegiatan, rekening, dan item dengan distribusi bulanan." },
			{ label: "Penganggaran RKAS", icon: "i-lucide-pencil-ruler", to: "/penganggaran/rkas", phase: 5, description: "Penyusun draft RKAS lokal: versi Awal, Perubahan, Pergeseran." },
			{ label: "Aturan Anggaran", icon: "i-lucide-scale", to: "/penganggaran/aturan", phase: 5, description: "Aturan porsi (buku min. 10%), kode kegiatan pilihan, dan matriks kegiatan: nasional bawaan, kabupaten/lainnya diimpor dari Excel." },
			{ label: "Cari Barang & Kode", icon: "i-lucide-search", to: "/penganggaran/standar-harga", phase: 5, description: "Cari katalog standar harga ARKAS, kode rekening, dan referensi kode kegiatan." },
			{ label: "Belanja", icon: "i-lucide-shopping-cart", to: "/penganggaran/belanja", phase: 5, description: "Rencana belanja RKAS per bulan dan perbandingan kecocokan produk toko SIPLah." },
			{ label: "Toko SIPLah", icon: "i-lucide-store", to: "/penganggaran/siplah", phase: 5, description: "Kelola toko dan katalog produk SIPLah." },
			{ label: "Bandingkan Semua Toko", icon: "i-lucide-columns-3", to: "/penganggaran/siplah-semua", phase: 5, description: "Satu item RKAS dibandingkan di semua toko SIPLah sekaligus: harga per toko, toko termurah, dan total hemat." },
			{ label: "Realisasi Belanja", icon: "i-lucide-chart-column", to: "/penganggaran/realisasi", phase: 4, description: "Rencana RKAS dibandingkan realisasi BKU per item dan per bulan." }
		]
	},
	{
		title: "Penatausahaan",
		pages: [
			{ label: "Buku Kas Umum", icon: "i-lucide-book-open", to: "/penatausahaan/bku", phase: 1, description: "Transaksi BKU per bulan dan sumber dana dengan saldo berjalan." },
			{ label: "Buku Pembantu Tunai", icon: "i-lucide-wallet", to: "/penatausahaan/tunai", phase: 1, description: "BKU difilter mutasi tunai." },
			{ label: "Buku Pembantu Bank", icon: "i-lucide-landmark", to: "/penatausahaan/bank", phase: 1, description: "BKU difilter mutasi bank." },
			{ label: "Buku Pembantu Pajak", icon: "i-lucide-receipt", to: "/penatausahaan/pajak", phase: 1, description: "Pungutan dan setoran pajak per jenis.", redesign: true },
			{ label: "Cetak Kwitansi A2", icon: "i-lucide-printer", to: "/penatausahaan/kwitansi", phase: 2, description: "Kelompok nota, gabungan bukti, foto nota, cetak Bukti Pengeluaran dan Kwitansi A2.", redesign: true },
			{ label: "Kelengkapan SPJ", icon: "i-lucide-clipboard-check", to: "/penatausahaan/spj", phase: 7, description: "Cek dokumen SPJ tiap transaksi BKU, unggah scan (SIPLah, kwitansi, foto), dan cetak paket SPJ." }
		]
	},
	{
		title: "Laporan",
		pages: [
			{ label: "BA Rekonsiliasi", icon: "i-lucide-file-check", to: "/laporan/ba-rekon", phase: 3, description: "Berita Acara Rekonsiliasi BOSP format dinas." },
			{ label: "Rekonsiliasi Bank", icon: "i-lucide-scale", to: "/laporan/rekon-bank", phase: 3, description: "Saldo bank BKU dibandingkan rekening koran per bulan." },
			{ label: "Cetak SPTJM", icon: "i-lucide-stamp", to: "/laporan/sptjm", phase: 3, description: "Surat Pernyataan Tanggung Jawab Mutlak per semester atau bulan." },
			{ label: "Laporan K7 / K7a", icon: "i-lucide-table", to: "/laporan/k7", phase: 5, description: "Rekap realisasi per standar nasional pendidikan." },
			{ label: "Register Kas", icon: "i-lucide-coins", to: "/laporan/register-kas", phase: 3, description: "Hitung fisik uang, BA Pemeriksaan Kas, dan tutup kas." },
			{ label: "Laporan Bulanan Dinas", icon: "i-lucide-send", to: "/laporan/dinas-bulanan", phase: 3, description: "Angka siap salin untuk website Laporan Bulanan BOSP SD: realisasi, pajak, saldo bank, dan rincian belanja modal." }
		]
	},
	{
		title: "Generator",
		pages: [
			{ label: "Konsumsi Rapat", icon: "i-lucide-users-round", to: "/generator/rapat", phase: 6, description: "Surat Undangan, Daftar Hadir, Berita Acara, dan Notulen rapat dari belanja konsumsi di BKU." },
			{ label: "Konsumsi IHT / Workshop", icon: "i-lucide-presentation", to: "/generator/iht", phase: 6, description: "Permohonan Narasumber, Undangan, Jadwal, Daftar Hadir, Berita Acara, dan Laporan kegiatan IHT/workshop dari belanja konsumsi di BKU." },
			{ label: "Ekstrakurikuler", icon: "i-lucide-tent", to: "/generator/ekskul", phase: 6, description: "Daftar hadir pembina & murid, jurnal, dan laporan bulanan ekskul dari belanja konsumsi/honor pembina." },
			{ label: "Lomba & Jambore", icon: "i-lucide-trophy", to: "/generator/lomba", phase: 6, description: "Surat tugas pendamping, daftar peserta, dan laporan hasil lomba/jambore." },
			{ label: "SPPD / Transport", icon: "i-lucide-car", to: "/generator/sppd", phase: 6, description: "Surat Tugas, SPD, Kuitansi, Rincian Biaya, Pengeluaran Riil, dan Laporan dari belanja transport di BKU." },
			{ label: "Standing Instruction (SI)", icon: "i-lucide-landmark", to: "/generator/si", phase: 6, description: "Surat pemindahbukuan / transfer bank untuk belanja non-SIPLah (mamin, fotokopi, penyedia lokal)." },
			{ label: "Permohonan Rekening Koran", icon: "i-lucide-file-text", to: "/generator/rekening-koran", phase: 6, description: "Surat ke bank untuk mencetak rekening koran per periode." }
		]
	},
	{
		title: "Administrasi BOSP",
		pages: [
			{ label: "Ceklis BOSP", icon: "i-lucide-list-checks", to: "/bosp/ceklis", phase: 7, description: "Tugas BOSP kepala sekolah dan bendahara per tahun anggaran, dengan tautan ke surat, laporan, dan dasar aturan." },
			{ label: "Surat BOSP", icon: "i-lucide-file-pen-line", to: "/bosp/surat", phase: 7, description: "Paket rapat RKAS, SK Tim BOSP, dokumen pengadaan, honorarium, dan pengumuman dana: cetak atau simpan .docx." }
		]
	},
	{
		title: "Lainnya",
		pages: [
			{ label: "Backup & Restore", icon: "i-lucide-database-backup", to: "/lainnya/backup", phase: 5, description: "Backup data Lajur, restore, salin arkas.db, export semua laporan." },
			{ label: "Template Dokumen", icon: "i-lucide-layout-template", to: "/lainnya/template", phase: 6, description: "Buat dan atur format SP, Nota, Kwitansi, BA Serah Terima." },
			{ label: "Data Penyedia", icon: "i-lucide-store", to: "/lainnya/penyedia", phase: 6, description: "Penanggung jawab, kop, dan logo toko untuk dokumen." },
			{ label: "Pengaturan", icon: "i-lucide-settings", to: "/lainnya/pengaturan", phase: 1, description: "Pejabat penandatangan, kop surat, nomor BA." },
			{ label: "Changelog", icon: "i-lucide-history", to: "/lainnya/changelog", phase: 0, description: "Riwayat versi dan perubahan aplikasi." },
			{ label: "Tentang Aplikasi", icon: "i-lucide-info", to: "/lainnya/tentang", phase: 0, description: "Fitur, pembuat, versi, dan pembaruan aplikasi." }
		]
	}
];

export const allPages = menuGroups.flatMap((g) => g.pages);

export const findPage = (path: string) => allPages.find((p) => p.to === path);

/** Item untuk UNavigationMenu: satu array per grup. Grup "Lainnya" ada di menu Pengaturan (LayoutSettingsMenu). */
export const navigationItems = (): NavigationMenuItem[][] =>
	menuGroups.filter((group) => group.title !== "Lainnya").map((group) => [
		...(group.title ? [{ label: group.title, type: "label" as const }] : []),
		...group.pages.map((p) => ({ label: p.label, icon: p.icon, to: p.to }))
	]);
