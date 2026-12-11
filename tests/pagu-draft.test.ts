// Test pagu draft RKAS: sumber pagu (ARKAS/manual) dan keseimbangan Tahap I/II.

import { describe, expect, test } from "bun:test";
import { hitungPagu, itemPenyeimbang, paguDraft } from "../app/utils/paguDraft";

const item = (harga: number, isi: Record<number, number>) => ({ hargaSatuan: harga, volumeBulan: Array.from({ length: 12 }, (_, i) => isi[i] ?? 0) });

describe("paguDraft", () => {
	const arkas = { jumlah: 100_280_000, disetujui: true, revisi: 0 };
	test("pagu ARKAS dipakai bila tidak diisi manual", () => {
		expect(paguDraft(null, arkas)).toEqual({ jumlah: 100_280_000, sumber: "arkas", arkas });
	});
	test("pagu manual menimpa ARKAS", () => {
		expect(paguDraft(101_200_000, arkas)?.sumber).toBe("manual");
	});
	test("tanpa pagu", () => {
		expect(paguDraft(null, null)).toBeNull();
		expect(paguDraft(0, { ...arkas, jumlah: 0 })).toBeNull();
	});
});

describe("hitungPagu", () => {
	test("RKAS SD 147 siswa: 67.620.000 per tahap, pas", () => {
		const h = hitungPagu([item(1_000, { 0: 30_000, 5: 37_620 }), item(1_000, { 6: 67_620 })], 135_240_000);
		expect(h.tahap.map((t) => [t.pagu, t.belanja, t.sisa])).toEqual([[67_620_000, 67_620_000, 0], [67_620_000, 67_620_000, 0]]);
		expect(h.seimbang).toBe(true);
	});
	test("total pas tetapi tahap tidak seimbang", () => {
		const h = hitungPagu([item(1_000, { 0: 70_000 }), item(1_000, { 11: 65_240 })], 135_240_000);
		expect(h.sisa).toBe(0);
		expect(h.tahap.map((t) => t.sisa)).toEqual([-2_380_000, 2_380_000]);
		expect(h.seimbang).toBe(false);
	});
	test("pagu ganjil: sisa pembulatan di Tahap II", () => {
		const h = hitungPagu([], 1_001);
		expect(h.tahap.map((t) => t.pagu)).toEqual([500, 501]);
	});
	test("rupiah per bulan dibulatkan per item seperti total draft", () => {
		expect(hitungPagu([item(333, { 0: 1.5 })], 1_000).tahap[0]?.belanja).toBe(500);
	});
});

describe("itemPenyeimbang", () => {
	test("sisa tahap jadi 1 paket di bulan terakhir tahap", () => {
		const [t1, t2] = hitungPagu([item(1, { 0: 99_988 }), item(1, { 6: 100_000 })], 200_000).tahap;
		const p = itemPenyeimbang(t1!);
		expect(p).toMatchObject({ uraian: "Penyeimbang Tahap I", hargaSatuan: 12, satuan: "Paket" });
		expect(p?.volumeBulan[5]).toBe(1);
		expect(itemPenyeimbang(t2!)).toBeNull();
	});
});
