// Test perbandingan semua toko SIPLah: satu baris per item RKAS, toko termurah, total hemat.

import type { SiplahMatchItem, SiplahMatchReport, SiplahProduk, SiplahToko } from "../app/utils/api";
import { describe, expect, test } from "bun:test";
import { gabungSemuaToko } from "../app/utils/siplahSemuaToko";

const toko = (id: number, nama: string) => ({ id, nama } as SiplahToko);
const produk = (tokoId: number, nama: string, harga: number) => ({ id: tokoId * 100 + harga, tokoId, nama, harga } as SiplahProduk);
const item = (sourceId: string, hargaRkas: number, volume: number, cocok: SiplahProduk | null, score = 100): SiplahMatchItem => ({
	sourceId,
	namaRkas: sourceId,
	satuan: "buah",
	volume,
	hargaRkas,
	totalRkas: hargaRkas * volume,
	realisasiRkas: 0,
	statusBelanja: "belum",
	kodeRekening: null,
	sumberDana: null,
	matchedProduct: cocok,
	score,
	status: cocok ? "sesuai" : "tidak_cocok",
	selisih: 0,
	persenSelisih: 0,
	candidates: []
});
const laporan = (t: SiplahToko, items: SiplahMatchItem[]) => ({ toko: t, items } as SiplahMatchReport);

const kpr = toko(1, "KPR");
const katering = toko(2, "Katering");
const bangunan = toko(3, "Bangunan");

const hasil = gabungSemuaToko([
	laporan(kpr, [item("papan", 730_000, 3, produk(1, "Papan tulis", 700_000)), item("snack", 25_000, 6, null), item("semen", 60_000, 10, produk(1, "Semen", 65_000))]),
	laporan(katering, [item("papan", 730_000, 3, null), item("snack", 25_000, 6, produk(2, "Snack box", 20_000)), item("semen", 60_000, 10, null)]),
	laporan(bangunan, [item("papan", 730_000, 3, null), item("snack", 25_000, 6, null), item("semen", 60_000, 10, produk(3, "Semen 50kg", 58_000))])
]);
const per = Object.fromEntries(hasil.baris.map((b) => [b.sourceId, b]));

describe("gabungSemuaToko", () => {
	test("satu baris per item RKAS, harga per toko yang menjual saja", () => {
		expect(hasil.baris).toHaveLength(3);
		expect(Object.keys(per.semen!.toko).map(Number)).toEqual([1, 3]);
		expect(Object.keys(per.snack!.toko).map(Number)).toEqual([2]);
	});

	test("toko termurah dan hemat per item", () => {
		expect(per.semen?.termurah?.tokoNama).toBe("Bangunan");
		expect(per.semen?.hemat).toBe(20_000);
		expect(per.papan?.termurah?.tokoNama).toBe("KPR");
		expect(per.papan?.hemat).toBe(90_000);
	});

	test("ringkasan dan hitungan per toko", () => {
		const r = hasil.ringkas;
		expect(r.adaDiToko).toBe(3);
		expect(r.tidakAdaDiToko).toBe(0);
		expect(r.paguCocok).toBe(2_190_000 + 150_000 + 600_000);
		expect(r.totalTermurah).toBe(2_100_000 + 120_000 + 580_000);
		expect(r.hemat).toBe(140_000);
		expect(r.perToko.map((t) => [t.tokoNama, t.cocok, t.termurah])).toEqual([["KPR", 2, 1], ["Katering", 1, 1], ["Bangunan", 1, 1]]);
	});

	test("item yang tidak ada di toko mana pun", () => {
		const h = gabungSemuaToko([laporan(kpr, [item("x", 1000, 1, null)])]);
		expect(h.baris[0]?.termurah).toBeNull();
		expect(h.ringkas.tidakAdaDiToko).toBe(1);
		expect(h.ringkas.hemat).toBe(0);
	});

	test("harga sama: pilih yang namanya paling cocok", () => {
		const h = gabungSemuaToko([
			laporan(kpr, [item("a", 100, 1, produk(1, "A mirip", 90), 90)]),
			laporan(katering, [item("a", 100, 1, produk(2, "A persis", 90), 100)])
		]);
		expect(h.baris[0]?.termurah?.tokoNama).toBe("Katering");
	});
});
