// Test penyusun RKAS bertahap: pola belanja bulanan, lomba PMBK, dan usulan penyeimbang tahap.

import type { DraftItem } from "../app/utils/types";
import { describe, expect, test } from "bun:test";
import { hitungPagu } from "../app/utils/paguDraft";
import {
	bagiSisa,
	cariRekening,
	hargaLembarPas,
	itemBulanan,
	itemLomba,
	kelompokkanLomba,
	kodePenyeimbang,
	langkahItem,
	POLA_BULANAN,
	terapkanUsulan,
	totalLomba,
	usulanVolume
} from "../app/utils/susunRkas";

const item = (id: string, uraian: string, harga: number, isi: Record<number, number>, kode: Partial<DraftItem> = {}): DraftItem => ({
	id,
	urutan: 0,
	kodeKegiatan: "03.03.01.",
	kodeRekening: "5.1.02.01.01.0024",
	uraian,
	satuan: "Buah",
	hargaSatuan: harga,
	volumeBulan: Array.from({ length: 12 }, (_, i) => isi[i] ?? 0),
	sumberIdRapbs: null,
	rumusVolume: null,
	...kode
});

describe("langkah item", () => {
	test("modal, lomba, bulanan, lainnya", () => {
		expect(langkahItem({ kodeKegiatan: "05.08.01.", kodeRekening: "5.2.02.10.01.0002", uraian: "Laptop" })).toBe("modal");
		expect(langkahItem({ kodeKegiatan: null, kodeRekening: null, uraian: "Biaya kegiatan lomba FTBI" })).toBe("lomba");
		expect(langkahItem({ kodeKegiatan: "06.07.01.", kodeRekening: null, uraian: "001. Membayar tagihan listrik sekolah" })).toBe("bulanan");
		expect(langkahItem({ kodeKegiatan: null, kodeRekening: null, uraian: "Pembayaran honor guru" })).toBe("bulanan");
		// "terminal listrik" adalah barang, bukan tagihan bulanan.
		expect(langkahItem({ kodeKegiatan: "05.08.10.", kodeRekening: "5.1.02.01.01.0029", uraian: "terminal listrik" })).toBe("lainnya");
	});
});

describe("belanja bulanan", () => {
	const listrik = POLA_BULANAN.find((p) => p.id === "listrik")!;
	test("rekening dicari dari nama ARKAS", () => {
		const refs = [{ kode: "5.1.02.02.01.0061", uraian: "Belanja Kawat/Faksimili/Internet/TV Berlangganan" }, { kode: "5.1.02.02.01.0062", uraian: "Belanja Tagihan Listrik" }];
		expect(cariRekening(refs, listrik.rekening)).toBe("5.1.02.02.01.0062");
		expect(cariRekening(refs, /tagihan air/i)).toBeNull();
	});
	test("item 12 bulan", () => {
		const it = itemBulanan(listrik, { harga: 103_000, volume: 1, bulan: listrik.bulan, kodeRekening: "5.1.02.02.01.0062" });
		expect(it.kodeKegiatan).toBe("06.07.01.");
		expect(it.volumeBulan).toEqual(Array.from<number>({ length: 12 }).fill(1));
		expect(it.hargaSatuan * 12).toBe(1_236_000);
	});
});

describe("lomba PMBK", () => {
	const daftar = [
		{ kelompok: "FTBI", nama: "Ngadongeng", peserta: 2, tarif: 160_000 },
		{ kelompok: "FTBI", nama: "Biantara", peserta: 2, tarif: 160_000 },
		{ kelompok: "O2SN", nama: "Atletik", peserta: 0, tarif: 185_000 },
		{ kelompok: "FTBI", nama: "Ngadongeng", peserta: 1, tarif: 160_000 }
	];
	test("dikelompokkan tanpa cabang ganda", () => {
		const k = kelompokkanLomba(daftar);
		expect(k.map((x) => [x.kelompok, x.cabang.length])).toEqual([["FTBI", 2], ["O2SN", 1]]);
	});
	test("item seperti kertas kerja kecamatan", () => {
		const isian = { kelompok: "FTBI", cabang: daftar.slice(0, 2), pendamping: 2 };
		const items = itemLomba(isian, { bulan: 9, transport: 30_000, kodeKegiatan: "03.03.19.", kodeRekening: "5.1.02.01.01.0052" });
		expect(items.map((i) => [i.satuan, i.hargaSatuan, i.volumeBulan[9]])).toEqual([["Paket", 320_000, 1], ["OK", 30_000, 4], ["OK", 30_000, 2]]);
		expect(totalLomba([isian], 30_000)).toBe(320_000 + 6 * 30_000);
	});
});

describe("penyeimbang tahap", () => {
	const kertas = item("a", "Kertas HVS A4", 50_000, { 2: 4, 8: 4 });
	const laptop = item("b", "Laptop", 7_000_000, { 1: 1 }, { kodeRekening: "5.2.02.10.01.0002" });
	const spidol = item("c", "Spidol", 10_000, { 4: 10 });
	const listrik = item("d", "Membayar tagihan listrik sekolah", 100_000, { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, { kodeKegiatan: "06.07.01." });
	const items = [kertas, laptop, spidol, listrik];

	test("sisa ditutup dengan kelipatan harga", () => {
		const t = hitungPagu(items, 2 * (7_000_000 + 200_000 + 100_000 + 600_000 + 300_000)).tahap[0]!;
		expect(t.sisa).toBe(300_000);
		const u = usulanVolume(items, t);
		// Spidol (10 × 10.000 → +30) dan kertas (+6) membagi habis; listrik tidak diusulkan.
		expect(u.map((x) => [x.item.id, x.ubah, x.bulan])).toEqual([["a", 6, 2], ["c", 30, 4]]);
		expect(terapkanUsulan(u[0]!).volumeBulan[2]).toBe(10);
	});
	test("belanja lebih dari pagu: volume dikurangi", () => {
		const t = hitungPagu(items, 2 * (7_000_000 + 200_000 + 100_000 + 600_000 - 100_000)).tahap[0]!;
		expect(t.sisa).toBe(-100_000);
		const u = usulanVolume(items, t);
		expect(u.map((x) => [x.item.id, x.ubah])).toEqual([["a", -2], ["c", -10]]);
		expect(terapkanUsulan(u[1]!).volumeBulan[4]).toBe(0);
	});
	test("fotokopi dan bagi sisa", () => {
		expect(hargaLembarPas(30_000, 150, 300)).toEqual([150, 200, 250, 300]);
		expect(hargaLembarPas(10_000, 150, 300)).toEqual([200, 250]);
		expect(bagiSisa(100_250, 10_000)).toEqual({ volume: 10, lebih: 250 });
	});
	test("kode penyeimbang dari barang habis pakai terbesar", () => {
		expect(kodePenyeimbang(items)).toEqual({ kodeKegiatan: "03.03.01.", kodeRekening: "5.1.02.01.01.0024" });
		expect(kodePenyeimbang([laptop])).toEqual({ kodeKegiatan: null, kodeRekening: null });
	});
});
