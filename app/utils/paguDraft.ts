// Pagu draft RKAS dan keseimbangan per tahap penyaluran BOSP.
// Pagu diambil dari anggaran di ARKAS; bila ARKAS belum punya anggaran tahun itu, diisi manual.
// BOSP disalurkan dua tahap 50:50: Tahap I untuk belanja Januari-Juni, Tahap II Juli-Desember.

import type { DraftItem, PaguArkas } from "./types";

export interface Pagu { jumlah: number, sumber: "arkas" | "manual", arkas: PaguArkas | null }

export interface HitungTahap {
	label: string
	/** Indeks bulan 0..11. */
	dari: number
	sampai: number
	pagu: number
	belanja: number
	/** Pagu tahap − belanja: positif = masih sisa, negatif = melebihi. */
	sisa: number
}

export interface HitungPagu {
	pagu: number
	belanja: number
	sisa: number
	tahap: HitungTahap[]
	/** Total dan semua tahap pas dengan pagu. */
	seimbang: boolean
}

export const TAHAP_BOSP = [
	{ label: "Tahap I", dari: 0, sampai: 5 },
	{ label: "Tahap II", dari: 6, sampai: 11 }
] as const;

/** Pagu yang dipakai draft: manual bila diisi, kalau tidak pagu ARKAS. */
export const paguDraft = (manual: number | null, arkas: PaguArkas | null): Pagu | null => {
	if (manual && manual > 0) return { jumlah: manual, sumber: "manual", arkas };
	if (arkas && arkas.jumlah > 0) return { jumlah: arkas.jumlah, sumber: "arkas", arkas };
	return null;
};

const rupiahBulan = (it: Pick<DraftItem, "volumeBulan" | "hargaSatuan">, b: number) => Math.round((it.volumeBulan[b] || 0) * it.hargaSatuan);

/** Bagi pagu 50:50; sisa pembulatan (pagu ganjil) masuk Tahap II. */
export const hitungPagu = (items: Pick<DraftItem, "volumeBulan" | "hargaSatuan">[], pagu: number): HitungPagu => {
	const paguI = Math.floor(pagu / 2);
	const tahap = TAHAP_BOSP.map((t, i) => {
		let belanja = 0;
		for (const it of items) {
			for (let b = t.dari; b <= t.sampai; b++) belanja += rupiahBulan(it, b);
		}
		const p = i === 0 ? paguI : pagu - paguI;
		return { ...t, pagu: p, belanja, sisa: p - belanja };
	});
	const belanja = tahap.reduce((s, t) => s + t.belanja, 0);
	return { pagu, belanja, sisa: pagu - belanja, tahap, seimbang: tahap.every((t) => t.sisa === 0) };
};

/**
 * Isian awal item penyeimbang untuk sisa satu tahap (seperti baris "Balancing angka semester"
 * di kertas kerja Excel): 1 paket seharga sisa di bulan terakhir tahap. Kode dilengkapi pengguna.
 */
export const itemPenyeimbang = (t: HitungTahap): Omit<DraftItem, "id" | "urutan"> | null => {
	if (t.sisa <= 0) return null;
	const volumeBulan = Array.from<number>({ length: 12 }).fill(0);
	volumeBulan[t.sampai] = 1;
	return { kodeKegiatan: null, kodeRekening: null, uraian: `Penyeimbang ${t.label}`, satuan: "Paket", hargaSatuan: t.sisa, volumeBulan, sumberIdRapbs: null };
};
