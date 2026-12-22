// Generator dokumen rapat (undangan, daftar hadir, berita acara, notulen) sebagai bukti SPJ konsumsi rapat.

/** Guru / tenaga kependidikan untuk daftar hadir (diisi di Pengaturan, disimpan di Lajur). */
export interface Guru {
	id: string
	nama: string
	/** NIP atau NUPTK; boleh kosong. */
	nip: string
	/** Tugas, mis. "Guru Kelas", "Guru Mapel", "Operator". */
	tugas: string
	/** Wali kelas berapa atau mengajar mata pelajaran apa, mis. "Wali Kelas 4", "PJOK". */
	kelasMapel: string
	/** Pangkat/golongan untuk SPPD, mis. "Penata Muda / III a"; boleh kosong. */
	pangkat?: string
}

export const SETTING_GURU = "guru";
/** Dokumen rapat tersimpan per tahun anggaran: kunci = key nota di BKU. */
export const settingRapat = (year: number) => `rapat.${year}`;

export const guruKosong = (): Guru => ({ id: crypto.randomUUID(), nama: "", nip: "", tugas: "", kelasMapel: "", pangkat: "" });

/** Kolom "Jabatan / Peran" di daftar hadir: "Guru Kelas / Wali Kelas 4". */
export const peranGuru = (g: Guru) => [g.tugas, g.kelasMapel].map((v) => v.trim()).filter(Boolean).join(" / ");

const samaNama = (a?: string | null, b?: string | null) => !!a?.trim() && a.trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** Kolom "Jabatan" di daftar hadir rapat: semua "Guru", kecuali notulis rapat itu dan kepala sekolah. */
export const jabatanHadir = (g: Guru, notulis: string, kepalaSekolah?: string | null) => {
	if (samaNama(g.nama, notulis)) return "Notulis";
	return samaNama(g.nama, kepalaSekolah) ? "Kepala Sekolah" : "Guru";
};

/** Notulis bawaan bergilir (bukan kepala sekolah), supaya tidak guru yang sama terus. */
export const notulisBergilir = (guru: Guru[], urutan: number, kepalaSekolah?: string | null) => {
	const calon = guru.filter((g) => !samaNama(g.nama, kepalaSekolah));
	return calon.length ? calon[urutan % calon.length]! : null;
};

const SINGKATAN_SEKOLAH = new Set(["SD", "SDN", "SDIT", "SMP", "SMPN", "SMPIT", "SMA", "SMAN", "SMK", "SMKN", "SLB", "MI", "MIN", "MA", "MAN", "TK", "PAUD", "PKBM", "SKB"]);
const SPASI_KATA = /\s+/;
const ANGKA_ROMAWI = /^(?=[IVX])X{0,3}(?:IX|IV|V?I{0,3})$/;

/** "SD NEGERI TEJA II" -> "SD Negeri Teja II" (singkatan dan angka Romawi tetap huruf besar). */
export const namaSekolahRapi = (nama?: string | null) => (nama ?? "").trim().split(SPASI_KATA).filter(Boolean).map((kata) => {
	const besar = kata.toUpperCase();
	if (besar === "MTS") return "MTs";
	if (SINGKATAN_SEKOLAH.has(besar) || ANGKA_ROMAWI.test(besar)) return besar;
	return besar.charAt(0) + besar.slice(1).toLowerCase();
}).join(" ");

/** Jabatan penanda tangan: "Kepala SD Negeri Teja II". */
export const jabatanKepala = (nama?: string | null) => `Kepala ${namaSekolahRapi(nama) || "Sekolah"}`;

export type JenisDokumenRapat = "undangan" | "hadir" | "ba" | "notulen";

export const DOKUMEN_RAPAT: { value: JenisDokumenRapat, label: string }[] = [
	{ value: "undangan", label: "Surat Undangan" },
	{ value: "hadir", label: "Daftar Hadir" },
	{ value: "ba", label: "Berita Acara" },
	{ value: "notulen", label: "Notulen" }
];

export interface RapatData {
	/** Nama kegiatan lengkap, mis. "Rapat Penyusunan RKAS". */
	namaKegiatan: string
	agenda: string
	/** Tanggal pelaksanaan (ISO). */
	tanggal: string
	/** "09:00" */
	waktuMulai: string
	waktuSelesai: string
	zona: string
	tempat: string
	// Undangan
	nomorSurat: string
	lampiran: string
	tanggalSurat: string
	kepada: string
	// Daftar hadir
	/** Id guru yang hadir. */
	peserta: string[]
	/** Baris kosong tambahan untuk peserta di luar daftar guru (komite, tamu). */
	barisKosong: number
	// Berita acara & notulen
	nomorBa: string
	pimpinan: string
	jabatanPimpinan: string
	nipPimpinan: string
	notulis: string
	nipNotulis: string
	arahan: string
	pembahasan: string
	/** Kesepakatan / keputusan rapat, satu poin per baris. */
	keputusan: string
}

export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const keDate = (iso: string) => {
	const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
	return y && m && d ? new Date(y, m - 1, d) : null;
};

const keIso = (d: Date) =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "2026-01-15" -> "Kamis". */
export const hariDari = (iso: string) => {
	const d = keDate(iso);
	return d ? HARI[d.getDay()] ?? "" : "";
};

/** Geser tanggal sekian hari; bila jatuh di hari Minggu dimundurkan ke Sabtu. */
export const geserTanggal = (iso: string, hari: number) => {
	const d = keDate(iso);
	if (!d) return iso;
	d.setDate(d.getDate() + hari);
	if (d.getDay() === 0) d.setDate(d.getDate() - 1);
	return keIso(d);
};

/** Bagian tanggal untuk kalimat berita acara: hari, tanggal/tahun terbilang, bulan. */
export const tanggalTerbilang = (iso: string) => {
	const d = keDate(iso);
	if (!d) return null;
	return { hari: HARI[d.getDay()] ?? "", tanggal: terbilang(d.getDate()), bulan: BULAN[d.getMonth()] ?? "", tahun: terbilang(d.getFullYear()) };
};

/** "09:00" -> "09.00". */
export const jam = (v: string) => v.replace(":", ".");

/** Teks multi-baris -> daftar poin tanpa baris kosong. */
export const barisTeks = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);

const KATA_KONSUMSI = /konsumsi|makan|minum|snack|snek|kudapan|nasi\s?(?:kotak|box|dus)|rapat/i;

/** Belanja yang kemungkinan konsumsi rapat, dilihat dari uraian dan nama rekening. */
export const isKonsumsi = (g: NotaGroup, rekeningNames: Record<string, string>) =>
	[g.uraian, ...g.items.flatMap((i) => [i.uraian, i.kodeRekening ? rekeningNames[i.kodeRekening] : ""])]
		.some((v) => !!v && KATA_KONSUMSI.test(v));

/** Ringkasan item belanja: "25 kotak Nasi kotak". */
export const ringkasItem = (i: NotaItem) => [i.volume ? angka(i.volume) : "", i.satuan ?? "", i.uraian].filter(Boolean).join(" ");

const AWALAN_RAPAT = /^rapat\b/i;

/** "Penyusunan RKAS" -> "Rapat Penyusunan RKAS"; kosong bila tidak ada isinya selain kata "rapat". */
const judulRapat = (teks: string) => {
	const inti = maksudDariUraian(teks).replace(AWALAN_RAPAT, "").trim();
	return inti.length >= 4 ? `Rapat ${inti.charAt(0).toUpperCase()}${inti.slice(1)}` : "";
};

/**
 * Pilihan judul rapat untuk satu belanja, yang paling khusus lebih dulu: uraian BKU, uraian item,
 * lalu nama kegiatan RKAS (sering sama untuk banyak belanja, jadi hanya cadangan).
 */
export const saranJudul = (g: Pick<NotaGroup, "uraian" | "items">, namaKegiatan?: string | null) =>
	[...new Set([g.uraian, ...g.items.map((i) => i.uraian), namaKegiatan ?? ""].map(judulRapat).filter(Boolean))];

/** Isian awal dokumen rapat dari satu belanja di BKU. */
export const rapatBawaan = (
	g: Pick<NotaGroup, "tanggal" | "uraian" | "items">,
	ctx: { namaKegiatan?: string | null, pejabat?: Pengaturan["pejabat"] | null, guru: Guru[] }
): RapatData => {
	const tanggal = g.tanggal.slice(0, 10);
	const namaKegiatan = saranJudul(g, ctx.namaKegiatan)[0] ?? "Rapat Dewan Guru";
	return {
		namaKegiatan,
		...isiRapat(namaKegiatan),
		tanggal,
		waktuMulai: "09:00",
		waktuSelesai: "12:00",
		zona: "WIB",
		tempat: "Ruang Guru",
		nomorSurat: "",
		lampiran: "-",
		tanggalSurat: geserTanggal(tanggal, -3),
		peserta: ctx.guru.map((x) => x.id),
		barisKosong: 0,
		nomorBa: "",
		pimpinan: ctx.pejabat?.kepalaSekolah ?? "",
		jabatanPimpinan: "Kepala Sekolah",
		nipPimpinan: ctx.pejabat?.nipKepalaSekolah ?? "",
		notulis: "",
		nipNotulis: ""
	};
};
