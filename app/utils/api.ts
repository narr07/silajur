import { invoke, isTauri } from "@tauri-apps/api/core";

export type ConnectionState = "connected" | "not_found" | "no_key" | "bad_key" | "busy" | "error" | "disconnected";

export interface SchoolInfo {
	sekolahId: string | null
	npsn: string | null
	nama: string | null
	alamat: string | null
	kepalaSekolah: string | null
	nipKepalaSekolah: string | null
	bendahara: string | null
	nipBendahara: string | null
	komite: string | null
	nipKomite: string | null
	telepon: string | null
	kecamatan: string | null
	kabupaten: string | null
	provinsi: string | null
}

export interface ConnectionStatus {
	state: ConnectionState
	path: string | null
	defaultPath: string | null
	usingSnapshot: boolean
	hasStoredKey: boolean
	message: string | null
	school: SchoolInfo | null
}

export interface FundSource {
	id: number
	name: string
	kode: string | null
}

export interface TableInfo {
	name: string
	columns: string[]
	rowCount: number
}

export interface AppInfo {
	version: string
	schemaVersion: number
	dataDir: string
}

export type BookKind = "umum" | "bank" | "tunai" | "pajak";

export interface BookLine {
	id: string
	parentId: string | null
	tanggal: string
	kodeKegiatan: string | null
	kodeRekening: string | null
	noBukti: string | null
	uraian: string
	uraianAsli: string
	overridden: boolean
	jenis: string | null
	jenisPajak: string | null
	fundName: string
	penerimaan: number
	pengeluaran: number
	saldo: number
	isTax: boolean
	idKasNota: string | null
	siplah: boolean
	volume: number | null
	satuan: string | null
	hargaSatuan: number | null
}

export interface MonthCheck {
	month: number
	fundId: number
	fundName: string
	computedBank: number
	computedTunai: number
	arkasBank: number
	arkasTunai: number
	ok: boolean
}

export interface Book {
	kind: BookKind
	year: number
	month: number | null
	fund: number | null
	opening: number
	totalPenerimaan: number
	totalPengeluaran: number
	closing: number
	closingBank: number
	closingTunai: number
	lines: BookLine[]
	checks: MonthCheck[]
	warnings: string[]
}

export interface Pengaturan {
	pejabat: {
		kepalaSekolah: string
		nipKepalaSekolah: string
		bendahara: string
		nipBendahara: string
		pemegangBarang: string
		nipPemegangBarang: string
		petugasRekon: string
		nipPetugasRekon: string
		komite: string
		nipKomite: string
		skKepalaSekolah: string
		skBendahara: string
		tanggalSkBendahara: string
	}
	kop: {
		pemerintah: string
		dinas: string
		namaSekolah: string
		alamat: string
		telepon: string
		email: string
		laman: string
		barisAlamat: string
		barisKontak: string
		logoKiri: string
		logoKanan: string
	}
	ba: { nomor: string, tanggalSurat: string, nomorSk: string, tanggalSk: string, tempat: string }
	cetak: { kota: string, kertas: string }
	/** Data tetap Generator SI: rekening sekolah, bank tujuan, dan NIK penandatangan. */
	si: {
		namaRekening: string
		noRekening: string
		bankTujuan: string
		kota: string
		uraian: string
		nikKepalaSekolah: string
		nikBendahara: string
	}
}

/** Status login Google Drive sekolah (Client ID sama dengan Ceklis SD). */
export interface StatusGoogle {
	/** Build ini punya Client ID Google. */
	tersedia: boolean
	terhubung: boolean
	email: string
	nama: string
	/** Build ini bisa memilih Agenda yang dibagikan operator (Google Picker). */
	bisaPilih: boolean
}

/** Agenda Surat milik akun sekolah yang dibagikan operator dan dipilih lewat Google Picker. */
export interface BerkasDipilih {
	id: string
	nama: string
}

/** Hasil simpan ke arsip: jalur di laptop dan/atau tautan Drive. */
export interface HasilArsip {
	lokal: string | null
	drive: string | null
	/** Unggah ke Drive gagal, tetapi PDF di laptop tersimpan. */
	galatDrive: string | null
}

/** JSON Agenda Surat dari Drive beserta versinya (deteksi perubahan dari komputer/aplikasi lain). */
export interface HasilAgendaDrive {
	data: unknown
	versi: string
	diubah: string
}

export interface InfoBerkasDrive {
	versi: string
	diubah: string
}

export interface PengaturanView {
	tersimpan: Pengaturan
	bawaan: Pengaturan
	efektif: Pengaturan
}

export interface SiplahToko {
	id: number
	/** "tokoladang" | "gramedia" | "intan" | "temprina" | "masmedia" */
	platform: string
	/** ID atau slug toko di situs asal. */
	kode: string | null
	nama: string
	slug: string | null
	url: string
	tipe: string | null
	slogan: string | null
	alamat: string | null
	provinsi: string | null
	kabupaten: string | null
	kecamatan: string | null
	kodepos: string | null
	gambar: string | null
	totalProduk: number
	terakhirSync: string | null
	createdAt: string
	updatedAt: string
}

export interface SiplahProduk {
	id: number
	tokoId: number
	nama: string
	/** Harga terendah, atau satu-satunya harga. */
	harga: number
	/** Harga zona tertinggi; null bila hanya satu harga. */
	hargaMax: number | null
	stok: number
	terjual: number
	gambar: string | null
	kenaPajak: boolean
	/** Halaman produk di situs asal. */
	url: string | null
}

/** Produk yang harganya pas berkali-kali dengan sisa pagu: volume × harga = sisa. */
export interface ProdukKelipatan {
	produk: SiplahProduk
	toko: string
	volume: number
}

export interface SiplahMatchCandidate {
	produk: SiplahProduk
	score: number
	matchedWords: string[]
}

export interface SiplahMatchItem {
	sourceId: string
	namaRkas: string
	satuan: string | null
	volume: number
	hargaRkas: number
	totalRkas: number
	realisasiRkas: number
	statusBelanja: "belum" | "sebagian" | "lunas"
	kodeRekening: string | null
	sumberDana: string | null
	matchedProduct: SiplahProduk | null
	score: number
	status: "sesuai" | "lebih_murah" | "lebih_mahal" | "tidak_cocok"
	selisih: number
	persenSelisih: number
	candidates: SiplahMatchCandidate[]
}

export interface SiplahMatchSummary {
	totalItems: number
	totalCocok: number
	totalTidakCocok: number
	totalSesuai: number
	totalLebihMurah: number
	totalLebihMahal: number
	totalAnggaranRkas: number
	/** Pagu item yang punya produk cocok saja (pembanding setara untuk totalEstimasiToko). */
	totalAnggaranCocok: number
	totalEstimasiToko: number
	/** totalAnggaranCocok - totalEstimasiToko: positif berarti toko lebih murah. */
	totalHemat: number
	/** Harga toko untuk item yang cocok + pagu untuk yang tidak cocok. */
	totalPerkiraan: number
}

/** Sumber item yang dicocokkan: kertas kerja ARKAS, standar harga ARKAS, atau draft RKAS lokal. */
export type SiplahSourceMode = "rkas" | "standar_harga" | "draft";

export interface SiplahMatchReport {
	toko: SiplahToko
	sourceMode: SiplahSourceMode
	year: number
	month?: number | null
	fundId?: number | null
	onlyUnspent?: boolean
	summary: SiplahMatchSummary
	items: SiplahMatchItem[]
}

export interface TabelXlsx {
	namaLembar: string
	judul: string
	subjudul: string
	info: [string, string][]
	kolom: { judul: string, lebar: number, jenis: "teks" | "uang" | "angka" }[]
	baris: (string | number | null)[][]
	total?: (string | number | null)[] | null
}

export interface SiplahSyncResult {
	tokoId: number
	total: number
	terakhirSync: string
	/** Toko punya lebih banyak produk dari batas halaman per sinkron. */
	terpotong: boolean
}

/** Payload event `siplah-sync-progress`: dikirim tiap satu halaman produk selesai diambil. */
export interface SiplahSyncProgress {
	tokoId: number
	halaman: number
	produk: number
}

/** Hasil membaca invoice SIPLah (PDF). Lihat src-tauri/src/services/invoice.rs. */
export interface InvoicePdf {
	nomor: string | null
	kodePesanan: string | null
	tanggal: string | null
	penyedia: string | null
	bank: string | null
	noRekening: string | null
	total: number | null
	ppn: number | null
	pph22: number | null
	barang: string[]
	/** Invoice pelunasan (pesanan sudah dibayar), bukan proforma. */
	lunas: boolean
	keterangan: string
	peringatan: string[]
}

export interface ApiError {
	code: string
	message: string
}

/** Error di sisi frontend dengan bentuk yang sama seperti error dari Rust. */
export class ClientError extends Error implements ApiError {
	constructor(public code: string, message: string) {
		super(message);
	}
}

export const inTauri = () => isTauri();

/** Pesan error yang bisa ditampilkan ke pengguna. */
export const errorMessage = (err: unknown): string => {
	if (err && typeof err === "object" && "message" in err) return String((err as ApiError).message);
	return String(err);
};

const call = <T>(cmd: string, args?: Record<string, unknown>): Promise<T> => {
	if (!isTauri()) {
		return Promise.reject(new ClientError("no_tauri", "Jalankan lewat aplikasi desktop (bun run tauri:dev)."));
	}
	return invoke<T>(cmd, args);
};

/** Pemanggil command Rust. Nama dan bentuk data mengikuti src-tauri/src/commands. */
export const api = {
	arkasStatus: () => call<ConnectionStatus>("arkas_status"),
	arkasConnect: (args: { path?: string, key?: string, rememberKey?: boolean } = {}) =>
		call<ConnectionStatus>("arkas_connect", args),
	arkasDisconnect: (forgetKey = false) => call<ConnectionStatus>("arkas_disconnect", { forgetKey }),
	availableYears: () => call<number[]>("available_years"),
	fundSources: (year: number) => call<FundSource[]>("fund_sources", { year }),
	schoolInfo: (year?: number | null) => call<SchoolInfo>("school_info", { year: year ?? null }),
	arkasSchema: () => call<TableInfo[]>("arkas_schema"),
	settingsGet: <T = unknown>(key: string) => call<T | null>("settings_get", { key }),
	settingsSet: (key: string, value: unknown) => call<void>("settings_set", { key, value }),
	appInfo: () => call<AppInfo>("app_info"),
	pengaturanGet: (year?: number | null) => call<PengaturanView>("pengaturan_get", { year: year ?? null }),
	pengaturanSet: (value: Pengaturan) => call<void>("pengaturan_set", { value }),
	book: (args: { kind: BookKind, year: number, month?: number | null, fund?: number | null }) =>
		call<Book>("book", { month: null, fund: null, ...args }),
	lastActiveMonth: (year: number) => call<number | null>("last_active_month", { year }),
	uraianOverrideSet: (year: number, id: string, uraian: string) => call<void>("uraian_override_set", { year, id, uraian }),
	uraianOverrideDelete: (id: string) => call<void>("uraian_override_delete", { id }),
	exportBookXlsx: (args: { kind: BookKind, year: number, month?: number | null, fund?: number | null, path: string }) =>
		call<string>("export_book_xlsx", { month: null, fund: null, ...args }),

	// Nota / kwitansi
	notaList: (year: number, month: number | null, fund: number | null) => call<NotaGroup[]>("nota_list", { year, month, fund }),
	mergeCreate: (args: { year: number, noBukti: string, uraian: string, tanggal?: string | null, items: string[] }) =>
		call<string>("merge_create", { tanggal: null, ...args }),
	mergeUpdate: (args: { id: string, noBukti: string, uraian: string, tanggal?: string | null }) =>
		call<void>("merge_update", { tanggal: null, ...args }),
	mergeDelete: (id: string) => call<void>("merge_delete", { id }),
	printStatusSet: (kind: "bukti" | "a2" | "nota", refs: string[], printed: boolean) => call<void>("print_status_set", { kind, refs, printed }),
	printOverrideSet: (refId: string, value: PrintOverride) => call<void>("print_override_set", { refId, value }),
	notaTaxSet: (args: {
		year: number
		refId: string
		tanggal: string
		noBukti: string | null
		keterangan: string
		fund: number | null
		taxes: { jenis: string, nominal: number, tanggalSetor: string | null }[]
	}) => call<void>("nota_tax_set", args),
	docTemplateList: () => call<DocTemplate[]>("doc_template_list"),
	docTemplateSave: (template: Omit<DocTemplate, "updatedAt"> & { updatedAt?: string }) => call<string>("doc_template_save", { template: { updatedAt: "", ...template } }),
	docTemplateDelete: (id: string) => call<void>("doc_template_delete", { id }),
	docTemplateExport: (ids: string[], path: string) => call<number>("doc_template_export", { ids, path }),
	docTemplateImport: (path: string) => call<number>("doc_template_import", { path }),
	penyediaList: () => call<Penyedia[]>("penyedia_list"),
	penyediaSave: (penyedia: Penyedia) => call<void>("penyedia_save", { penyedia }),
	penyediaDelete: (nama: string) => call<void>("penyedia_delete", { nama }),
	notaFileList: (year: number) => call<NotaFile[]>("nota_file_list", { year }),
	notaFileUpload: (year: number, refId: string, month: number, sourcePath: string) =>
		call<string>("nota_file_upload", { year, refId, month, sourcePath }),
	notaFileData: (id: string) => call<string>("nota_file_data", { id }),
	notaFileDelete: (id: string) => call<void>("nota_file_delete", { id }),

	// Generator SI
	invoicePdfBaca: (path: string) => call<InvoicePdf>("invoice_pdf_baca", { path }),

	// Laporan
	periodSummary: (year: number, start: number, end: number, fund: number | null) =>
		call<PeriodSummary>("period_summary", { year, start, end, fund }),
	periodSummaryByFund: (year: number, start: number, end: number) =>
		call<[FundSource, PeriodSummary][]>("period_summary_by_fund", { year, start, end }),
	rekonBank: (year: number, fund: number | null) => call<RekonBank>("rekon_bank", { year, fund }),
	bankStatementSet: (year: number, fund: number | null, month: number, saldo: number | null, keterangan: string | null) =>
		call<void>("bank_statement_set", { year, fund, month, saldo, keterangan }),
	registerKasGet: (year: number, month: number, fund: number | null) => call<RegisterKas>("register_kas_get", { year, month, fund }),
	registerKasSet: (year: number, month: number, fund: number | null, value: CashRegister) =>
		call<void>("register_kas_set", { year, month, fund, value }),
	manualTaxList: (year: number) => call<ManualTax[]>("manual_tax_list", { year }),
	manualTaxSave: (entry: ManualTax) => call<string>("manual_tax_save", { entry }),
	manualTaxDelete: (id: string) => call<void>("manual_tax_delete", { id }),

	// RKAS
	kertasKerja: (year: number, fund: number | null) => call<KertasKerja>("kertas_kerja", { year, fund }),
	realisasi: (year: number, upto: number | null, fund: number | null) => call<Realisasi>("realisasi", { year, upto, fund }),
	standarHargaSearch: (year: number, keyword: string) => call<StandarHarga[]>("standar_harga_search", { year, keyword }),
	/** Muat katalog standar harga ke memori supaya pencarian pertama tidak menunggu. */
	standarHargaSiapkan: () => call<number>("standar_harga_siapkan"),
	uraianArkas: (year: number, rekening: string) => call<UraianArkas>("uraian_arkas", { year, rekening }),
	dashboard: (year: number, fund: number | null) => call<Dashboard>("dashboard", { year, fund }),
	rkasDraftList: (year: number) => call<Draft[]>("rkas_draft_list", { year }),
	/** `sumberTahun`: tahun RKAS ARKAS yang disalin (bawaan = `year`), mis. RKAS 2026 sebagai dasar draft 2027. */
	rkasDraftFromArkas: (year: number, fund: number, nama: string, sumberTahun?: number) => call<string>("rkas_draft_from_arkas", { year, fund, nama, sumberTahun: sumberTahun ?? null }),
	rkasDraftEmpty: (year: number, fund: number, nama: string) => call<string>("rkas_draft_empty", { year, fund, nama }),

	// ---- Aturan anggaran (paket nasional/kabupaten/sekolah) ----
	aturanBacaExcel: (path: string) => call<ImporExcel>("aturan_baca_excel", { path }),
	aturanTemplateExcel: (path: string) => call<string>("aturan_template_excel", { path }),
	aturanPaketExport: (path: string, paket: PaketAturan[]) => call<string>("aturan_paket_export", { path, paket }),
	aturanPaketImport: (path: string) => call<Partial<PaketAturan>[]>("aturan_paket_import", { path }),
	rkasDraftCopy: (id: string, jenis: "perubahan" | "pergeseran", nama: string) => call<string>("rkas_draft_copy", { id, jenis, nama }),
	rkasDraftDetail: (id: string) => call<DraftDetail>("rkas_draft_detail", { id }),
	rkasDraftItemSave: (draftId: string, item: DraftItem) => call<string>("rkas_draft_item_save", { draftId, item }),
	rkasDraftItemDelete: (draftId: string, itemId: string) => call<void>("rkas_draft_item_delete", { draftId, itemId }),
	rkasDraftRename: (id: string, nama: string) => call<void>("rkas_draft_rename", { id, nama }),
	rkasDraftDelete: (id: string) => call<void>("rkas_draft_delete", { id }),
	rkasDraftExportXlsx: (id: string, path: string) => call<string>("rkas_draft_export_xlsx", { id, path }),
	/** Baca kertas kerja RKAS dari Excel (file tidak diubah); `year` untuk referensi kode ARKAS. */
	rkasDraftBacaExcel: (path: string, year: number) => call<ImporRkasExcel>("rkas_draft_baca_excel", { path, year }),
	/** `pagu` null = kembali memakai pagu anggaran ARKAS. */
	rkasDraftSetPagu: (id: string, pagu: number | null) => call<void>("rkas_draft_set_pagu", { id, pagu }),
	rkasDraftFromItems: (year: number, fund: number, nama: string, items: DraftItem[], siswa: number[] | null) => call<string>("rkas_draft_from_items", { year, fund, nama, items, siswa }),
	/** Simpan jumlah siswa kelas 1..6; volume item berumus dihitung ulang. Kembali: item yang berubah. */
	rkasDraftSetSiswa: (id: string, siswa: number[] | null) => call<number>("rkas_draft_set_siswa", { id, siswa }),

	// SIPLah
	siplahInspectUrl: (url: string) => call<SiplahToko>("siplah_inspect_url", { url }),
	siplahTokoList: () => call<SiplahToko[]>("siplah_toko_list"),
	siplahTokoSave: (toko: SiplahToko) => call<void>("siplah_toko_save", { toko }),
	siplahTokoDelete: (id: number) => call<void>("siplah_toko_delete", { id }),
	siplahProdukList: (tokoId: number, keyword?: string) =>
		call<SiplahProduk[]>("siplah_produk_list", { tokoId, keyword: keyword ?? null }),
	siplahProdukKelipatan: (sisa: number, keyword?: string | null, volumeMaks?: number | null) =>
		call<ProdukKelipatan[]>("siplah_produk_kelipatan", { sisa, keyword: keyword ?? null, volumeMaks: volumeMaks ?? null }),
	siplahSyncProducts: (tokoId: number) => call<SiplahSyncResult>("siplah_sync_products", { tokoId }),
	siplahSyncCancel: () => call<void>("siplah_sync_cancel"),
	siplahMatchPrices: (
		year: number,
		tokoId: number,
		sourceMode: SiplahSourceMode,
		month?: number | null,
		fund?: number | null,
		onlyUnspent?: boolean | null,
		draftId?: string | null
	) => call<SiplahMatchReport>("siplah_match_prices", { year, tokoId, sourceMode, month: month ?? null, fund: fund ?? null, onlyUnspent: onlyUnspent ?? null, draftId: draftId ?? null }),
	siplahExportMatchXlsx: (
		year: number,
		tokoId: number,
		sourceMode: Exclude<SiplahSourceMode, "draft">,
		path: string,
		month?: number | null,
		fund?: number | null,
		onlyUnspent?: boolean | null
	) => call<string>("siplah_export_match_xlsx", { year, tokoId, sourceMode, month: month ?? null, fund: fund ?? null, onlyUnspent: onlyUnspent ?? null, draftId: null, path }),

	/** Tabel umum dari frontend ke .xlsx (jenis kolom: "teks" | "uang" | "angka"). */
	exportTabelXlsx: (path: string, tabel: TabelXlsx) => call<string>("export_tabel_xlsx", { path, tabel }),

	// Export & backup
	exportKertasKerjaXlsx: (year: number, fund: number | null, search: string, start: number, end: number, judul: string, triwulan: boolean, lembar: boolean, path: string) =>
		call<string>("export_kertas_kerja_xlsx", { year, fund, search, start, end, judul, triwulan, lembar, path }),
	exportRealisasiXlsx: (year: number, upto: number | null, fund: number | null, path: string) =>
		call<string>("export_realisasi_xlsx", { year, upto, fund, path }),
	exportAllXlsx: (year: number, fund: number | null, path: string) => call<string>("export_all_xlsx", { year, fund, path }),
	/** Tulis dokumen Word (.docx) hasil susunan frontend; mengembalikan path tersimpan. */
	simpanDocx: (path: string, data: Uint8Array) => call<string>("simpan_docx", { path, data: Array.from(data) }),
	/* Google Drive sekolah: login & JSON Agenda Surat bersama Ceklis SD (penomoran surat keluar). */
	googleStatus: () => call<StatusGoogle>("google_status"),
	/** Buka login Google di browser; selesai setelah pengguna memberi izin (maks. 5 menit). */
	googleMasuk: () => call<StatusGoogle>("google_masuk"),
	googleBatalMasuk: () => call<void>("google_batal_masuk"),
	googlePutus: () => call<StatusGoogle>("google_putus"),
	/** `berkas` = ID Agenda yang dibagikan operator; kosong = Agenda di Drive akun yang login. */
	agendaAmbil: (npsn: string, berkas: string | null = null) => call<HasilAgendaDrive | null>("agenda_ambil", { npsn, berkas }),
	agendaKirim: (npsn: string, data: unknown, versiDasar: string, paksa = false, berkas: string | null = null) => call<InfoBerkasDrive>("agenda_kirim", { npsn, data, versiDasar, paksa, berkas }),
	/** Buka Google Picker di browser untuk memilih Agenda yang dibagikan operator (maks. 5 menit). */
	agendaPilih: (npsn: string) => call<BerkasDipilih>("agenda_pilih", { npsn }),
	agendaBukaFolder: (berkas: string | null = null) => call<void>("agenda_buka_folder", { berkas }),
	/* Arsip dokumen: PDF pratinjau cetak ke <root>/SiLajur/<segmen...> di laptop dan/atau Google Drive. */
	arsipSimpan: (p: { rootLokal: string | null, unggahDrive: boolean, folderDrive: string | null, segmen: string[], nama: string }) => call<HasilArsip>("arsip_simpan", p),
	arsipBukaLokal: (root: string, segmen: string[] = []) => call<void>("arsip_buka_lokal", { root, segmen }),
	/** Google Picker untuk memilih folder arsip yang dibagikan operator (maks. 5 menit). */
	arsipPilihFolderDrive: () => call<BerkasDipilih>("arsip_pilih_folder_drive"),
	arsipBukaDrive: (folderDrive: string | null) => call<void>("arsip_buka_drive", { folderDrive }),
	backupCreate: (path: string) => call<BackupInfo>("backup_create", { path }),
	backupInspect: (path: string) => call<BackupInfo>("backup_inspect", { path }),
	backupRestore: (path: string) => call<BackupInfo>("backup_restore", { path }),
	backupArkasDb: (path: string) => call<string>("backup_arkas_db", { path }),
	autoBackupGet: () => call<AutoBackup>("auto_backup_get"),
	autoBackupSet: (value: AutoBackup) => call<void>("auto_backup_set", { value })
};
