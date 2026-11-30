// Test penyaring katalog produk SIPLah: cari nama, rentang harga, dan urutan harga.

import type { SiplahProduk } from "../app/utils/api";
import { describe, expect, test } from "bun:test";
import { saringanKosong, saringProduk } from "../app/utils/siplahPlatform";

const p = (nama: string, harga: number, hargaMax: number | null = null, terjual = 0) => ({ nama, harga, hargaMax, terjual } as SiplahProduk);
const produk = [
	p("Kertas HVS A4 70 gram", 52_000, null, 30),
	p("Kertas HVS F4 80 gram", 58_000, null, 5),
	p("Spidol Snowman Whiteboard", 9_000, null, 100),
	p("Papan Tulis Whiteboard 120x240", 730_000, 900_000, 2)
];
const nama = (xs: SiplahProduk[]) => xs.map((x) => x.nama.split(" ").slice(0, 3).join(" "));

describe("saringProduk", () => {
	test("tanpa saringan: urutan toko tetap", () => {
		expect(saringProduk([...produk], saringanKosong())).toHaveLength(4);
		expect(saringProduk([...produk], saringanKosong())[0]?.nama).toBe(produk[0]?.nama);
	});

	test("beberapa kata harus ada semua, urutan bebas, tanpa beda huruf besar", () => {
		expect(nama(saringProduk([...produk], { ...saringanKosong(), cari: "hvs A4" }))).toEqual(["Kertas HVS A4"]);
		expect(nama(saringProduk([...produk], { ...saringanKosong(), cari: "WHITEBOARD" }))).toEqual(["Spidol Snowman Whiteboard", "Papan Tulis Whiteboard"]);
	});

	test("urut termurah dan termahal", () => {
		expect(nama(saringProduk([...produk], saringanKosong("murah")))).toEqual(["Spidol Snowman Whiteboard", "Kertas HVS A4", "Kertas HVS F4", "Papan Tulis Whiteboard"]);
		expect(saringProduk([...produk], saringanKosong("mahal"))[0]?.harga).toBe(730_000);
		expect(saringProduk([...produk], saringanKosong("terlaris"))[0]?.terjual).toBe(100);
	});

	test("rentang harga; harga zona lolos bila rentangnya menyentuh batas", () => {
		const s = { ...saringanKosong("murah"), hargaMin: 50_000, hargaMaks: 60_000 };
		expect(nama(saringProduk([...produk], s))).toEqual(["Kertas HVS A4", "Kertas HVS F4"]);
		expect(saringProduk([...produk], { ...saringanKosong(), hargaMin: 800_000 }).map((x) => x.harga)).toEqual([730_000]);
		expect(saringProduk([...produk], { ...saringanKosong(), hargaMaks: 10_000 }).map((x) => x.harga)).toEqual([9_000]);
	});
});
