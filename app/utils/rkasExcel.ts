// Impor kertas kerja RKAS dari Excel ke draft: cocokkan judul kegiatan dan baris "Belanja ..."
// dengan kode kegiatan dan kode rekening. Pembacaan Excel ada di Rust (services/rkas_excel.rs).

import type { DraftItem, RumusVolume } from "./types";

export interface JudulKegiatanExcel { uraian: string, kode: string | null }

export interface BarisRkasExcel {
	baris: number
	uraian: string
	satuan: string | null
	hargaSatuan: number
	volume: number
	volumeBulan: number[]
	kodeRekening: string | null
	rekening: string | null
	kegiatan: JudulKegiatanExcel[]
	catatan: string[]
	/** Rumus volume dari jumlah siswa (mis. =DATA!C23), bila dikenali. */
	rumusVolume: RumusVolume | null
}

export interface LembarRkasExcel {
	nama: string
	tersembunyi: boolean
	kolomBulan: "volume" | "rupiah" | "tidak ada"
	items: BarisRkasExcel[]
}

export interface ImporRkasExcel {
	berkas: string
	lembar: LembarRkasExcel[]
	kodeNames: Record<string, string>
	rekeningNames: Record<string, string>
	/** Jumlah siswa kelas 1..6 dari lembar data sekolah, bila ada. */
	siswa: number[] | null
}

/** Referensi untuk pencocokan: kode → uraian. */
export interface RefKode { kode: string, uraian: string }

export type AsalKode = "excel" | "cocok" | "mirip" | "induk" | "pilih" | "kosong";

export interface Pemetaan { kode: string | null, asal: AsalKode }

/** Ambang kemiripan kata (koefisien Dice) supaya dianggap nama yang sama. */
const AMBANG_MIRIP = 0.8;
const KATA_SAMBUNG = new Set(["dan", "atau", "untuk", "yang", "di", "ke", "dari", "pada", "serta", "dengan", "termasuk"]);
const BUKAN_HURUF_ANGKA = /[^a-z0-9]+/g;

export const normalTeks = (s: string) => s.toLowerCase().replace(BUKAN_HURUF_ANGKA, " ").trim();

const kata = (s: string) => new Set(normalTeks(s).split(" ").filter((k) => k && !KATA_SAMBUNG.has(k)));

/** Koefisien Dice dua kumpulan kata, 0..1. */
export const kemiripan = (a: string, b: string) => {
	const x = kata(a);
	const y = kata(b);
	if (!x.size || !y.size) return 0;
	let sama = 0;
	for (const k of x) {
		if (y.has(k)) sama++;
	}
	return (2 * sama) / (x.size + y.size);
};

/** Cari kode untuk sebuah nama: sama persis (setelah dinormalkan) dulu, lalu yang paling mirip. */
export const cariKode = (nama: string, ref: RefKode[]): Pemetaan => {
	const n = normalTeks(nama);
	if (!n) return { kode: null, asal: "kosong" };
	const persis = ref.filter((r) => normalTeks(r.uraian) === n);
	if (persis.length) return { kode: persis[0]!.kode, asal: "cocok" };
	let terbaik: { kode: string, skor: number } | null = null;
	for (const r of ref) {
		const skor = kemiripan(nama, r.uraian);
		if (skor >= AMBANG_MIRIP && (!terbaik || skor > terbaik.skor)) terbaik = { kode: r.kode, skor };
	}
	return terbaik ? { kode: terbaik.kode, asal: "mirip" } : { kode: null, asal: "kosong" };
};

/** Kode kegiatan level kegiatan saja ("03.03.06."), bukan standar/komponen. */
export const kodeTingkatKegiatan = (kode: string) => kode.split(".").filter(Boolean).length === 3;

/** Kunci kelompok kegiatan sebuah item: judul paling dekat di atasnya. */
export const kunciKegiatan = (it: BarisRkasExcel) => it.kegiatan[0]?.uraian ?? "(tanpa judul kegiatan)";

/** Kunci kelompok rekening: teks baris "Belanja ..." atau, bila tidak ada, judul kegiatannya. */
export const kunciRekening = (it: BarisRkasExcel) => it.rekening ?? `Tanpa baris "Belanja" · ${kunciKegiatan(it)}`;

/**
 * Kode kegiatan per judul: kode yang tertulis di Excel (di judul itu atau judul induknya yang
 * paling dekat), lalu pencocokan nama judul dengan referensi.
 */
export const petaKegiatan = (items: BarisRkasExcel[], ref: RefKode[]): Map<string, Pemetaan> => {
	const peta = new Map<string, Pemetaan>();
	for (const it of items) {
		const kunci = kunciKegiatan(it);
		if (peta.has(kunci)) continue;
		const tertulis = it.kegiatan[0]?.kode;
		if (tertulis) {
			peta.set(kunci, { kode: tertulis, asal: "excel" });
			continue;
		}
		// Judul sendiri dulu; bila tidak dikenal (mis. "Cetak soal PTS"), pakai judul induknya.
		let hasil = cariKode(kunci, ref);
		const induk = it.kegiatan[1];
		if (!hasil.kode && induk) {
			const dariInduk = induk.kode ? { kode: induk.kode, asal: "induk" as const } : cariKode(induk.uraian, ref);
			if (dariInduk.kode) hasil = { kode: dariInduk.kode, asal: "induk" };
		}
		peta.set(kunci, hasil);
	}
	return peta;
};

/** Kode rekening per kelompok: kode tertulis di Excel, lalu nama baris "Belanja ..." dicocokkan. */
export const petaRekening = (items: BarisRkasExcel[], ref: RefKode[]): Map<string, Pemetaan> => {
	const peta = new Map<string, Pemetaan>();
	for (const it of items) {
		const kunci = kunciRekening(it);
		if (peta.has(kunci)) continue;
		if (it.kodeRekening) peta.set(kunci, { kode: it.kodeRekening, asal: "excel" });
		else peta.set(kunci, it.rekening ? cariKode(it.rekening, ref) : { kode: null, asal: "kosong" });
	}
	return peta;
};

/** Referensi rekening belanja dari ARKAS (kode 5.x, sampai tingkat rincian). */
export const refRekening = (names: Record<string, string>): RefKode[] =>
	Object.entries(names)
		.filter(([k]) => k.startsWith("5.") && k.split(".").length >= 6)
		.map(([kode, uraian]) => ({ kode, uraian }))
		.sort((a, b) => a.kode.localeCompare(b.kode, undefined, { numeric: true }));

export const volumeTotal = (it: Pick<BarisRkasExcel, "volumeBulan">) => it.volumeBulan.reduce((a, b) => a + (b || 0), 0);

/** Item yang ikut diimpor: harga harus ada; item bervolume 0 (daftar cadangan) dilewati bila diminta. */
export const itemDiimpor = (items: BarisRkasExcel[], lewatiKosong: boolean) =>
	items.filter((it) => it.hargaSatuan > 0 && (!lewatiKosong || volumeTotal(it) > 0));

/** Baris Excel → item draft, dengan kode dari pemetaan kelompoknya. */
export const keItemDraft = (
	it: BarisRkasExcel,
	kegiatan: Map<string, Pemetaan>,
	rekening: Map<string, Pemetaan>,
	urutan: number
): DraftItem => ({
	id: "",
	urutan,
	kodeKegiatan: kegiatan.get(kunciKegiatan(it))?.kode ?? null,
	kodeRekening: rekening.get(kunciRekening(it))?.kode ?? null,
	uraian: it.uraian,
	satuan: it.satuan,
	hargaSatuan: it.hargaSatuan,
	volumeBulan: it.volumeBulan.map((v) => Math.max(0, v || 0)),
	sumberIdRapbs: null,
	rumusVolume: it.rumusVolume
});

/** Lembar bawaan: yang terlihat dan berisi item terbanyak. */
export const lembarUtama = (lembar: LembarRkasExcel[]) =>
	[...lembar].sort((a, b) => Number(a.tersembunyi) - Number(b.tersembunyi) || b.items.length - a.items.length)[0] ?? null;
