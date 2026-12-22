// Baca tanggal dari teks yang biasa diketik/tersimpan di Lajur, untuk komponen InputTanggal.
// Fungsi murni supaya bisa dites.

import { BULAN } from "./format";

const POLA_ISO = /^(\d{4})-(\d{1,2})-(\d{1,2})/;
const POLA_ANGKA = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/;
const POLA_PANJANG = /^(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})$/i;
const SPASI = /\s+/g;

const dua = (n: number) => String(n).padStart(2, "0");

/** Nomor bulan dari nama Indonesia/Inggris, lengkap atau singkatan 3 huruf ("Agu", "Agt", "Ags", "Aug"). */
const bulanDariNama = (nama: string) => {
	const k = nama.toLowerCase();
	const lain: Record<string, number> = { agt: 8, ags: 8, aug: 8, pebruari: 2, nopember: 11, may: 5, oct: 10, dec: 12 };
	if (lain[k]) return lain[k];
	const i = BULAN.findIndex((b) => b.toLowerCase() === k || (k.length >= 3 && b.toLowerCase().startsWith(k)));
	return i >= 0 ? i + 1 : null;
};

/** ISO "YYYY-MM-DD" bila tanggalnya nyata; null bila bukan tanggal (mis. 31 Februari). */
const isoValid = (y: number, m: number, d: number) => {
	const t = new Date(y, m - 1, d);
	return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d ? `${y}-${dua(m)}-${dua(d)}` : null;
};

/**
 * "2026-01-02", "02/01/2026", "2-1-2026", "2 Januari 2026", "02 Jan. 2026" → "2026-01-02".
 * Teks lain → null.
 */
export const isoDariTeks = (teks: string | null | undefined): string | null => {
	const s = (teks ?? "").trim().replace(SPASI, " ");
	if (!s) return null;
	let m = s.match(POLA_ISO);
	if (m) return isoValid(Number(m[1]), Number(m[2]), Number(m[3]));
	m = s.match(POLA_ANGKA);
	if (m) return isoValid(Number(m[3]), Number(m[2]), Number(m[1]));
	m = s.match(POLA_PANJANG);
	if (m) {
		const bulan = bulanDariNama(m[2] ?? "");
		return bulan ? isoValid(Number(m[3]), bulan, Number(m[1])) : null;
	}
	return null;
};

// ---- Jam ----

const POLA_JAM = /(\d{1,2})[.:](\d{2})/;

/** Jam pertama di teks: "13.00 WIB", "Pukul 08.30 WIB s.d. selesai", "07:15" → { jam, menit }. */
export const jamDariTeks = (teks: string | null | undefined): { jam: number, menit: number } | null => {
	const m = (teks ?? "").match(POLA_JAM);
	if (!m) return null;
	const jam = Number(m[1]);
	const menit = Number(m[2]);
	return jam <= 23 && menit <= 59 ? { jam, menit } : null;
};

/**
 * Tulis jam baru. `iso` → "08:30" (isian type=time lama).
 * `teks` → ganti jam pertama di kalimat ("Pukul 08.30 WIB s.d. selesai"); tanpa jam → "08.30 WIB".
 */
export const tulisJam = (teksLama: string | null | undefined, jam: number, menit: number, format: "iso" | "teks") => {
	const dua = (n: number) => String(n).padStart(2, "0");
	if (format === "iso") return `${dua(jam)}:${dua(menit)}`;
	const baru = `${dua(jam)}.${dua(menit)}`;
	const lama = teksLama ?? "";
	return POLA_JAM.test(lama) ? lama.replace(POLA_JAM, baru) : `${baru} WIB`;
};

/** Tanggal hari ini (lokal) "YYYY-MM-DD"; toISOString memakai UTC dan bisa mundur sehari sebelum pukul 07.00 WIB. */
export const tanggalHariIni = () => {
	const now = new Date();
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
