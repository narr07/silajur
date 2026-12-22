// Kelengkapan SPJ per transaksi BKU, mengikuti daftar "Kelengkapan SPJ BOSP" Kabupaten Majalengka 2026
// (15 kategori belanja), ditambah Standing Instruction untuk semua pembayaran. Jenis belanja ditebak
// dari kode/nama rekening dan uraian. Fungsi murni (tanpa state Vue) supaya bisa dites.

import type { Component } from "vue";
import type { NotaGroup } from "./types";
import { isKonsumsi } from "./rapat";
import { isTransport } from "./sppd";

export type JenisBelanja
	= | "honor-bulanan" | "honor-kegiatan" | "langganan" | "materai" | "media"
		| "barang" | "barang-besar" | "cetakan" | "jasa"
		| "mamin-rapat" | "mamin-tamu" | "mamin-peserta" | "natura"
		| "perjalanan" | "modal";

export const JENIS_BELANJA: Record<JenisBelanja, { label: string, icon: string }> = {
	"honor-bulanan": { label: "Honorarium bulanan", icon: "i-lucide-hand-coins" },
	"honor-kegiatan": { label: "Honor narasumber/panitia", icon: "i-lucide-hand-coins" },
	langganan: { label: "Listrik, air, telepon, internet", icon: "i-lucide-plug-zap" },
	materai: { label: "Materai", icon: "i-lucide-stamp" },
	media: { label: "Surat kabar/majalah/jurnal", icon: "i-lucide-newspaper" },
	barang: { label: "Barang habis pakai < Rp1 juta", icon: "i-lucide-shopping-bag" },
	"barang-besar": { label: "Barang habis pakai > Rp1 juta", icon: "i-lucide-package" },
	cetakan: { label: "Spanduk & cetakan", icon: "i-lucide-printer" },
	jasa: { label: "Jasa (pemeliharaan, reparasi, sewa)", icon: "i-lucide-wrench" },
	"mamin-rapat": { label: "Makan minum rapat", icon: "i-lucide-utensils" },
	"mamin-tamu": { label: "Makan minum jamuan tamu", icon: "i-lucide-utensils" },
	"mamin-peserta": { label: "Makan minum peserta kegiatan", icon: "i-lucide-utensils" },
	natura: { label: "Natura & pakan", icon: "i-lucide-shopping-basket" },
	perjalanan: { label: "Perjalanan dinas", icon: "i-lucide-car" },
	modal: { label: "Modal peralatan & mesin", icon: "i-lucide-monitor" }
};

const POLA_HONOR = /honor|insentif|upah|gaji/i;
const POLA_HONOR_KEGIATAN = /narasumber|pembahas|moderator|pembawa acara|\bmc\b|panitia|instruktur|pelatih|juri/i;
const POLA_TUKANG = /tukang|pekerja|mandor/i;
const POLA_LANGGANAN = /listrik|\bpln\b|internet|wifi|indihome|telepon|\bair\b|pdam/i;
/** Barang kelistrikan (lampu, kabel, terminal) = pengadaan/pemeliharaan, bukan tagihan langganan. */
const POLA_BARANG_LISTRIK = /alat listrik|lampu|kabel|terminal|stop ?kontak|saklar|\bmcb\b|fitting|bohlam|steker/i;
const POLA_MATERAI = /materai|meterai/i;
const POLA_MEDIA = /surat kabar|koran|majalah|jurnal|langganan (?:media|berita)/i;
const POLA_TAMU = /tamu|jamuan/i;
const POLA_RAPAT = /rapat/i;
const POLA_PESERTA = /peserta|lomba|pelatihan|bimtek|workshop|kkg|sosialisasi|kegiatan|ekstra|o2sn|fls2n/i;
const POLA_NATURA = /natura|pakan|sembako/i;
const POLA_CETAKAN = /spanduk|banner|baliho|cetak|stiker|plakat|undangan cetak/i;
const POLA_JASA = /jasa|sewa|tukang|pemeliharaan|perbaikan|reparasi|servis|service|rehab|pengecatan|fotokopi|foto ?copy|penjilidan|penggandaan/i;
const POLA_MODAL = /laptop|komputer|printer|proyektor|lcd|meja|kursi|lemari|rak|kipas|ac\b|televisi|\btv\b|peralatan|mesin/i;
/** Belanja barang di atas batas ini wajib dokumen perencanaan, pembandingan, SP, SHP, dan BAST. */
export const BATAS_PERSIAPAN = 1_000_000;
const KODE_NATURA = "5.1.02.01.01.0043";

/** Teks gabungan untuk menebak jenis: uraian, item, kode & nama rekening. */
function teksBelanja(g: NotaGroup, rekeningNames: Record<string, string>) {
	const kode = g.items.map((i) => i.kodeRekening ?? "");
	return [g.uraian, ...g.items.map((i) => i.uraian), ...kode, ...kode.map((k) => rekeningNames[k] ?? "")].join(" ");
}

/** Tebak kategori belanja (sesuai daftar kabupaten) untuk satu transaksi. */
export function jenisBelanja(g: NotaGroup, rekeningNames: Record<string, string>): JenisBelanja {
	const t = teksBelanja(g, rekeningNames);
	const kode = g.items.map((i) => i.kodeRekening ?? "");
	if (POLA_HONOR.test(t) && !POLA_TUKANG.test(t)) return POLA_HONOR_KEGIATAN.test(t) ? "honor-kegiatan" : "honor-bulanan";
	if (isTransport(g, rekeningNames)) return "perjalanan";
	if (kode.includes(KODE_NATURA) || POLA_NATURA.test(t)) return "natura";
	if (isKonsumsi(g, rekeningNames)) {
		if (POLA_TAMU.test(t)) return "mamin-tamu";
		if (!POLA_RAPAT.test(t) && POLA_PESERTA.test(t)) return "mamin-peserta";
		return "mamin-rapat";
	}
	if (POLA_MATERAI.test(t)) return "materai";
	if (POLA_LANGGANAN.test(t) && !POLA_BARANG_LISTRIK.test(t)) return "langganan";
	if (POLA_MEDIA.test(t)) return "media";
	// Kode rekening menentukan: modal = 5.2. Nama barang hanya ditebak bila tak ada kode sama sekali
	// (mis. "Komponen-Komponen Peralatan" 5.1 untuk papan tulis bukan modal).
	if (kode.some((k) => k.startsWith("5.2")) || (!kode.some(Boolean) && POLA_MODAL.test(t))) return "modal";
	if (!g.isSiplah && POLA_CETAKAN.test(t)) return "cetakan";
	if (POLA_JASA.test(t) || kode.some((k) => k.startsWith("5.1.02.03"))) return "jasa";
	return g.isSiplah || g.total > BATAS_PERSIAPAN ? "barang-besar" : "barang";
}

export interface DokumenSpj {
	id: string
	label: string
	/** Penjelasan singkat (syarat tanda tangan, dsb.). */
	ket?: string
	/** Terdeteksi otomatis dari data SiLajur (sudah dicetak/dibuat/diunggah). */
	otomatis: boolean
	/** "Bila ada" menurut daftar kabupaten. */
	opsional?: boolean
	/** Menu SiLajur yang membuat dokumen ini. */
	tautan?: { to: string, label: string }
}

/** Generator dokumen yang isiannya tersimpan per kunci nota. */
export type GeneratorSpj = "rapat" | "iht" | "ekskul" | "lomba" | "sppd";

export const GENERATOR_SPJ: Record<GeneratorSpj, { to: string, label: string, setting: (year: number) => string }> = {
	rapat: { to: "/generator/rapat", label: "Generator Konsumsi Rapat", setting: (y) => `rapat.${y}` },
	iht: { to: "/generator/iht", label: "Generator IHT / Workshop", setting: (y) => `iht.${y}` },
	ekskul: { to: "/generator/ekskul", label: "Generator Ekstrakurikuler", setting: (y) => `ekskul.${y}` },
	lomba: { to: "/generator/lomba", label: "Generator Lomba", setting: (y) => `lomba.${y}` },
	sppd: { to: "/generator/sppd", label: "Generator SPPD", setting: (y) => `sppd.${y}` }
};

/** Dokumen yang sudah dibuat di generator (isian tersimpan per kunci nota). */
export interface KonteksSpj {
	rekeningNames: Record<string, string>
	tersimpan: Partial<Record<GeneratorSpj, Record<string, unknown>>>
}

const POLA_LOMBA = /lomba|\bo2sn\b|\bfls[23]?s?n\b|\bosn\b|olimpiade|jamnas|jamran|jambore|porseni|kompetisi|sparing|\bftbi\b/i;
const POLA_EKSKUL = /ekstra ?kurikuler|ekskul|pramuka|pembina|pelatih/i;
const POLA_IHT = /\biht\b|in ?house|workshop|lokakarya|pelatihan|bimtek|bimbingan teknis|diklat|nara ?sumber/i;
const POLA_KKG = /\bkkg\b|kombel|komunitas belajar/i;

/** Generator yang membuat dokumen pendukung untuk transaksi ini, bila ada. */
export function generatorUntuk(g: NotaGroup, rekeningNames: Record<string, string>): GeneratorSpj | null {
	const jenis = jenisBelanja(g, rekeningNames);
	const t = teksBelanja(g, rekeningNames);
	if (jenis === "perjalanan") return "sppd";
	if (POLA_LOMBA.test(t)) return "lomba";
	if (POLA_EKSKUL.test(t) && !POLA_KKG.test(t)) return "ekskul";
	if (jenis.startsWith("mamin")) return POLA_IHT.test(t) && !POLA_KKG.test(t) ? "iht" : "rapat";
	return null;
}

const DIVISUM = "Ttd & stempel penyedia, divisum bendahara & kepala sekolah";
const NOTA_TTD = "Ttd penyedia & penerima barang, tulisan asli dari toko";

/**
 * Daftar dokumen SPJ untuk satu transaksi. `berkas` = jumlah berkas unggahan per id dokumen untuk
 * transaksi ini (kunci "" = foto nota dari menu Kwitansi, dihitung sebagai nota).
 */
export function dokumenSpj(g: NotaGroup, k: KonteksSpj, berkas: Record<string, number> = {}): DokumenSpj[] {
	const jenis = jenisBelanja(g, k.rekeningNames);
	const kwitansiMenu = { to: "/penatausahaan/kwitansi", label: "Cetak Kwitansi A2" };
	const template = { to: "/lainnya/template", label: "Template Dokumen" };
	const pajak = { to: "/penatausahaan/pajak", label: "Buku Pembantu Pajak" };
	const gen = generatorUntuk(g, k.rekeningNames);
	const tautGen = (x: GeneratorSpj) => ({ to: `${GENERATOR_SPJ[x].to}?nota=${encodeURIComponent(g.key)}`, label: GENERATOR_SPJ[x].label });
	const ada = (x: GeneratorSpj) => g.key in (k.tersimpan[x] ?? {});
	/** Dokumen yang dibuat generator transaksi ini: tertaut & otomatis ada bila isiannya tersimpan. */
	const dariGen: Partial<DokumenSpj> = gen ? { otomatis: ada(gen), tautan: tautGen(gen) } : {};
	const sppd: Partial<DokumenSpj> = { otomatis: ada("sppd"), tautan: tautGen("sppd") };

	const kuitansi: DokumenSpj = { id: "kwitansi", label: "Kuitansi", ket: DIVISUM, otomatis: !!(g.printedA2 || g.printedBukti), tautan: kwitansiMenu };
	const nota = (ket = NOTA_TTD): DokumenSpj => ({ id: "nota", label: "Nota pembelian", ket, otomatis: !!g.printedNota || (berkas[""] ?? 0) > 0, tautan: kwitansiMenu });
	const d = (id: string, label: string, o: Partial<DokumenSpj> = {}): DokumenSpj => ({ id, label, otomatis: false, ...o });
	const fotoKegiatan = d("foto-kegiatan", "Foto dokumentasi kegiatan");
	const pb1 = d("pb1", "Bukti setoran Pajak Daerah (PB1)", { tautan: pajak });
	/** Daftar hadir untuk konsumsi/honor kegiatan; jurnal untuk ekskul. */
	const hadir = (label: string) => d("hadir", label, dariGen);
	const tambahanGen: Partial<Record<GeneratorSpj, DokumenSpj[]>> = {
		ekskul: [d("jurnal-ekskul", "Jurnal kegiatan ekstrakurikuler", dariGen)],
		lomba: [d("peserta-lomba", "Daftar peserta lomba", dariGen), d("laporan-lomba", "Laporan hasil lomba", dariGen)]
	};

	const daftar: Record<JenisBelanja, DokumenSpj[]> = {
		"honor-bulanan": [
			d("sk-honor", "SK penetapan penerima honorarium bulanan"),
			d("daftar-honor", "Daftar penerimaan honorarium bulanan", { tautan: { to: "/bosp/surat/daftar-honor", label: "Surat BOSP" } }),
			d("hadir", "Daftar hadir")
		],
		"honor-kegiatan": [
			d("sk-honor", "SK penetapan penerima honorarium"),
			d("daftar-honor", "Daftar penerimaan honorarium", { tautan: { to: "/bosp/surat/daftar-honor", label: "Surat BOSP" } }),
			hadir("Daftar hadir penerima honorarium"),
			fotoKegiatan,
			d("ntpn-pph21", "Bukti setoran PPh 21 (NTPN)", { opsional: true, tautan: pajak })
		],
		langganan: [
			d("rekap-langganan", "Rekapitulasi pembayaran (bila No. IDPEL lebih dari satu)", { opsional: true, ket: "Ttd bendahara & kepala sekolah" }),
			d("bukti-setor", "Bukti setor / struk pembayaran", { ket: "Divisum bendahara & kepala sekolah" })
		],
		materai: [kuitansi, nota("HARUS dari Kantor Pos")],
		media: [kuitansi, d("bukti-media", "Bukti surat kabar/majalah/jurnal-nya")],
		barang: [kuitansi, nota(), d("foto-barang", "Foto keseluruhan barang sesuai jumlah pembelian")],
		"barang-besar": [
			d("perencanaan", "Dokumen perencanaan PBJ satuan pendidikan", { tautan: { to: "/bosp/surat/persiapan-pengadaan", label: "Surat BOSP" } }),
			d("pembandingan", "Dokumen hasil pembandingan", { tautan: { to: "/bosp/surat/ba-perbandingan", label: "Surat BOSP" } }),
			d("sp", "Surat Pesanan", { tautan: template }),
			d("shp", "Surat Hasil Pemeriksaan Barang/Jasa"),
			d("bast", "Berita Acara Serah Terima Barang", { tautan: template }),
			kuitansi,
			d("invoice", "Invoice pembayaran"),
			d("foto-barang", "Foto keseluruhan barang sesuai jumlah pembelian", { ket: g.isSiplah ? "Bisa memakai Gambar BAST dari SIPLah" : undefined })
		],
		cetakan: [
			kuitansi,
			d("sp", "Surat Pesanan", { tautan: template }),
			d("bast", "Berita Acara Serah Terima Barang", { tautan: template }),
			d("ntpn-ppn", "Bukti setoran PPN (NTPN)", { opsional: true, tautan: pajak }),
			d("foto-barang", "Foto barang")
		],
		jasa: [
			kuitansi,
			d("nota-jasa", "Nota atas jasa (rincian belanja jasa)"),
			d("ntpn-ppn-pph23", "Bukti setoran PPN dan/atau PPh 23 (NTPN)", { opsional: true, tautan: pajak })
		],
		"mamin-rapat": [
			kuitansi,
			nota("Ttd penyedia & penerima barang"),
			hadir("Daftar hadir rapat"),
			d("notula", gen === "rapat" ? "Notula rapat" : "Notula / laporan kegiatan", dariGen),
			fotoKegiatan,
			pb1
		],
		"mamin-tamu": [
			kuitansi,
			nota("Ttd penyedia & penerima barang"),
			d("buku-tamu", "Buku tamu", { opsional: true }),
			fotoKegiatan,
			pb1
		],
		"mamin-peserta": [
			kuitansi,
			nota("Ttd penyedia & penerima barang"),
			hadir("Daftar hadir peserta"),
			fotoKegiatan,
			pb1
		],
		natura: [
			kuitansi,
			nota("Ttd penyedia & penerima barang"),
			d("ntpn-ppn", "Bukti setoran PPN (NTPN)", { opsional: true, tautan: pajak })
		],
		perjalanan: [
			kuitansi,
			d("rincian", "Daftar perincian riil perjalanan dinas", { ket: "Divisum ttd bendahara & kepala sekolah", ...sppd }),
			d("rekap-perjadin", "Rekapitulasi belanja perjalanan dinas", { ket: "Bila lebih dari 1 orang", opsional: true, ...sppd }),
			d("tugas", "Surat tugas kepala sekolah", sppd),
			d("undangan-luar", "Surat undangan dari instansi yang dikunjungi"),
			d("spd", "SPPD", { ket: "Ttd kepala sekolah, ttd petugas & stempel instansi yang dikunjungi", ...sppd }),
			d("laporan", "Laporan pelaksanaan tugas", { ket: "Ditandatangani pelaksana tugas", ...sppd })
		],
		modal: [
			kuitansi,
			d("invoice", "Invoice pembayaran"),
			d("foto-aset", "Foto barang yang sudah dilabeli kode barang aset"),
			d("ba-periksa", "Berita Acara Pemeriksaan Barang", { ket: "Ttd pemeriksa barang & kepala sekolah" })
		]
	};

	let out = [...daftar[jenis], ...(gen ? tambahanGen[gen] ?? [] : [])];
	if (g.isSiplah) {
		// Tujuh berkas yang tersedia di SIPLah menggantikan kuitansi/nota/SP/BAST/SHP/invoice buatan sendiri.
		const SIPLAH = "Unduh dari SIPLah";
		const berkasSiplah = [
			d("sp", "Surat Pesanan (SP)", { ket: SIPLAH }),
			d("bast", "Dokumen BAST", { ket: SIPLAH }),
			d("siplah-gambar-bast", "Gambar BAST", { ket: SIPLAH, opsional: true }),
			d("shp", "Surat Hasil Pemeriksaan", { ket: SIPLAH }),
			d("siplah-proforma", "Proforma Invoice", { ket: SIPLAH, opsional: true }),
			d("invoice", "Invoice", { ket: SIPLAH }),
			{ ...kuitansi, label: "Kuitansi lunas", ket: SIPLAH }
		];
		const diganti = new Set([...berkasSiplah.map((x) => x.id), "nota"]);
		const awal = new Set(["perencanaan", "pembandingan"]);
		const sisa = out.filter((x) => !diganti.has(x.id));
		out = [...sisa.filter((x) => awal.has(x.id)), ...berkasSiplah, ...sisa.filter((x) => !awal.has(x.id))];
	}
	// Semua pembayaran lewat Standing Instruction; berkas aslinya diserahkan ke teller bank,
	// jadi cukup dicentang "Ada (fisik)" (scan boleh diunggah sebagai arsip).
	out.push(d("si", "Standing Instruction (SI)", { ket: "Asli diserahkan ke teller bank; centang bila sudah", tautan: { to: "/generator/si", label: "Generator SI" } }));
	// Dokumen yang sudah diunggah (scan/foto/PDF) dianggap ada.
	return out.map((x) => ((berkas[x.id] ?? 0) > 0 ? { ...x, otomatis: true } : x));
}

/** Centang manual per transaksi: kunci nota → id dokumen → true. */
export type CentangSpj = Record<string, Record<string, boolean>>;

/** Data SPJ per tahun: centang manual dan jenis dokumen tiap berkas unggahan (id berkas → id dokumen). */
export interface DataSpj {
	centang: CentangSpj
	berkas: Record<string, string>
}
export const dataSpjKosong = (): DataSpj => ({ centang: {}, berkas: {} });

/** Hitung berkas unggahan per transaksi & id dokumen. Berkas tanpa penanda (foto nota Kwitansi) → "". */
export function hitungBerkas(files: { id: string, refId: string }[], peta: Record<string, string>): Record<string, Record<string, number>> {
	const out: Record<string, Record<string, number>> = {};
	for (const f of files) {
		const dok = peta[f.id] ?? "";
		const per = (out[f.refId] ??= {});
		per[dok] = (per[dok] ?? 0) + 1;
	}
	return out;
}
export const settingSpj = (year: number) => `spj.${year}`;

export interface StatusSpj {
	/** Dokumen wajib (tanpa opsional). */
	wajib: number
	/** Dokumen wajib yang sudah ada (otomatis atau dicentang). */
	ada: number
	lengkap: boolean
	/** Label dokumen wajib yang belum ada. */
	kurang: string[]
}

export const dokumenAda = (d: DokumenSpj, centang: Record<string, boolean> | undefined) => d.otomatis || !!centang?.[d.id];

export function statusSpj(dok: DokumenSpj[], centang: Record<string, boolean> | undefined): StatusSpj {
	const wajib = dok.filter((d) => !d.opsional);
	const kurang = wajib.filter((d) => !dokumenAda(d, centang)).map((d) => d.label);
	return { wajib: wajib.length, ada: wajib.length - kurang.length, lengkap: !kurang.length, kurang };
}

/** Satu transaksi dalam cetak paket SPJ (lihat components/Print/Spj/Paket.vue). */
export interface ItemPaketSpj {
	g: NotaGroup
	jenis: string
	dok: DokumenSpj[]
	centang: Record<string, boolean>
	status: StatusSpj
	/** Berkas unggahan per id dokumen (untuk keterangan). */
	berkasDok: Record<string, string[]>
	/** `visum`: foto dokumentasi yang dicetak dalam bingkai dengan ttd kepala sekolah & bendahara. */
	gambar: { id: string, nama: string, dok: string, data: string, visum: boolean }[]
	pdf: { nama: string, dok: string }[]
	/** Dokumen generator (notulen, SPPD, BA, ...) yang sudah diisi untuk transaksi ini. */
	lampiranGen?: { component: Component, props: Record<string, unknown> }
}
