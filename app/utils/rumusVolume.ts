// Volume item RKAS dari jumlah siswa per kelas (sama dengan services/rumus_volume.rs di Rust).
// Contoh: sampul rapor = siswa kelas 1 x 1; fotokopi ulangan harian = seluruh siswa x 20.

import type { RumusVolume } from "./types";

export const KELAS = [1, 2, 3, 4, 5, 6] as const;

export const siswaKosong = () => KELAS.map(() => 0);

export const totalSiswa = (siswa: number[] | null | undefined) => (siswa ?? []).reduce((a, b) => a + (b || 0), 0);

export const hitungRumus = (r: RumusVolume, siswa: number[]) => {
	const n = r.kelas.reduce((s, k) => s + (siswa[k - 1] ?? 0), 0);
	return Math.round(n * r.faktor * 100) / 100;
};

/** Bagi `total` ke 12 bulan mengikuti pola lama (kosong → Januari); volume bulat tetap bulat. */
export const sebarVolume = (lama: number[], total: number): number[] => {
	const hasil = Array.from<number>({ length: 12 }).fill(0);
	const s = lama.reduce((a, v) => a + (v > 0 ? v : 0), 0);
	if (total <= 0) return hasil;
	if (s <= 0) {
		hasil[0] = total;
		return hasil;
	}
	if (Number.isInteger(total)) {
		const pecahan: [number, number][] = [];
		let terpakai = 0;
		lama.forEach((v, i) => {
			if (v <= 0) return;
			const bagian = (total * v) / s;
			hasil[i] = Math.floor(bagian);
			terpakai += hasil[i]!;
			pecahan.push([bagian - Math.floor(bagian), i]);
		});
		pecahan.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
		for (const [, i] of pecahan.slice(0, Math.round(total - terpakai))) hasil[i]! += 1;
	} else {
		let terakhir = 0;
		let terpakai = 0;
		lama.forEach((v, i) => {
			if (v <= 0) return;
			hasil[i] = Math.round(((total * v) / s) * 100) / 100;
			terpakai += hasil[i]!;
			terakhir = i;
		});
		hasil[terakhir] = Math.round((hasil[terakhir]! + total - terpakai) * 100) / 100;
	}
	return hasil;
};

/** "kelas 1", "kelas 3–6", "seluruh siswa", "kelas 1, 3, 5". */
export const labelKelas = (kelas: number[]) => {
	const k = [...new Set(kelas)].sort((a, b) => a - b);
	if (k.length === KELAS.length) return "seluruh siswa";
	if (k.length === 1) return `siswa kelas ${k[0]}`;
	const urut = k.every((v, i) => i === 0 || v === k[i - 1]! + 1);
	return urut ? `siswa kelas ${k[0]}–${k.at(-1)}` : `siswa kelas ${k.join(", ")}`;
};

export const labelRumus = (r: RumusVolume) => `${labelKelas(r.kelas)}${r.faktor === 1 ? "" : ` × ${r.faktor.toLocaleString("id-ID")}`}`;
