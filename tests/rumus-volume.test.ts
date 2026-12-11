// Test volume dari jumlah siswa (harus sama dengan services/rumus_volume.rs).

import { describe, expect, test } from "bun:test";
import { hitungRumus, labelRumus, sebarVolume } from "../app/utils/rumusVolume";

const SISWA = [18, 23, 25, 17, 33, 31];
const bulan = (isi: Record<number, number>) => Array.from({ length: 12 }, (_, i) => isi[i] ?? 0);

describe("rumus volume", () => {
	test("hitung dari siswa per kelas", () => {
		expect(hitungRumus({ kelas: [1], faktor: 1 }, SISWA)).toBe(18);
		expect(hitungRumus({ kelas: [3, 4, 5, 6], faktor: 1 }, SISWA)).toBe(106);
		expect(hitungRumus({ kelas: [1, 2, 3, 4, 5, 6], faktor: 20 }, SISWA)).toBe(2940);
	});
	test("label", () => {
		expect(labelRumus({ kelas: [1], faktor: 1 })).toBe("siswa kelas 1");
		expect(labelRumus({ kelas: [6, 3, 4, 5], faktor: 1 })).toBe("siswa kelas 3–6");
		expect(labelRumus({ kelas: [1, 2, 3, 4, 5, 6], faktor: 20 })).toBe("seluruh siswa × 20");
		expect(labelRumus({ kelas: [1, 3], faktor: 2.5 })).toBe("siswa kelas 1, 3 × 2,5");
	});
	test("sebar mengikuti pola bulan, sama dengan Rust", () => {
		const v = sebarVolume(bulan({ 0: 1480, 6: 1460 }), 3000);
		expect([v[0], v[6]]).toEqual([1510, 1490]);
		expect(sebarVolume(bulan({}), 7)[0]).toBe(7);
		expect(sebarVolume(bulan({ 0: 1, 1: 1, 2: 1 }), 10).slice(0, 3)).toEqual([4, 3, 3]);
		const pola = bulan({ 1: 3, 9: 9 });
		expect(sebarVolume(pola, 12)).toEqual(pola);
		expect(sebarVolume(bulan({ 0: 1, 6: 1 }), 2.5).reduce((a, b) => a + b, 0)).toBe(2.5);
	});
});
