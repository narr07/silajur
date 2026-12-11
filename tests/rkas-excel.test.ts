// Test impor kertas kerja RKAS dari Excel: pencocokan kode kegiatan/rekening dan item draft.

import type { BarisRkasExcel, RefKode } from "../app/utils/rkasExcel";
import { describe, expect, test } from "bun:test";
import { cariKode, itemDiimpor, keItemDraft, kemiripan, lembarUtama, petaKegiatan, petaRekening, refRekening } from "../app/utils/rkasExcel";

const bulan = (isi: Record<number, number>) => Array.from({ length: 12 }, (_, i) => isi[i] ?? 0);

const baris = (p: Partial<BarisRkasExcel>): BarisRkasExcel => ({
	baris: 1,
	uraian: "Fotocopy",
	satuan: "Lembar",
	hargaSatuan: 300,
	volume: 10,
	volumeBulan: bulan({ 6: 10 }),
	kodeRekening: null,
	rekening: "Belanja Alat/Bahan untuk Kegiatan Kantor- Bahan Cetak dan Penggandaan",
	kegiatan: [{ uraian: "Penyusunan Kurikulum", kode: null }],
	catatan: [],
	rumusVolume: null,
	...p
});

const REF: RefKode[] = [
	{ kode: "02.03.01.", uraian: "Penyusunan Kurikulum" },
	{ kode: "03.03.06.", uraian: "Pelaksanaan Ekstrakurikuler Kepramukaan" },
	{ kode: "05.02.04.", uraian: "Pengadaan Buku Teks Utama/Pendamping Guru" },
	{ kode: "08.04.10.", uraian: "Penyusunan Soal Penilaian / Ulangan Tengah Semester" }
];

describe("cariKode", () => {
	test("nama sama setelah dinormalkan", () => {
		expect(cariKode("penyusunan  KURIKULUM", REF)).toEqual({ kode: "02.03.01.", asal: "cocok" });
	});
	test("nama mirip di atas ambang", () => {
		expect(kemiripan("Pengadaan Buku Pegangan atau Buku Teks Utama Guru", "Pengadaan Buku Teks Utama/Pendamping Guru")).toBeGreaterThanOrEqual(0.8);
		expect(cariKode("Pengadaan Buku Pegangan atau Buku Teks Utama Guru", REF)).toEqual({ kode: "05.02.04.", asal: "mirip" });
	});
	test("tidak dikenal tetap kosong", () => {
		expect(cariKode("Pembelian Gas", REF)).toEqual({ kode: null, asal: "kosong" });
	});
});

describe("petaKegiatan", () => {
	test("kode tertulis di Excel didahulukan", () => {
		const it = baris({ kegiatan: [{ uraian: "Pelaksanaan Ekstrakurikuler Seni dan Budaya", kode: "03.03.45." }] });
		expect(petaKegiatan([it], REF).get("Pelaksanaan Ekstrakurikuler Seni dan Budaya")).toEqual({ kode: "03.03.45.", asal: "excel" });
	});
	test("judul tak dikenal memakai kode judul induk", () => {
		const it = baris({ kegiatan: [{ uraian: "Cetak soal PTS semester 1", kode: null }, { uraian: "Penyusunan Soal Penilaian / Ulangan Tengah Semester", kode: null }] });
		expect(petaKegiatan([it], REF).get("Cetak soal PTS semester 1")).toEqual({ kode: "08.04.10.", asal: "induk" });
	});
	test("satu pemetaan per judul", () => {
		const peta = petaKegiatan([baris({}), baris({ uraian: "Penjilidan" })], REF);
		expect(peta.size).toBe(1);
	});
});

describe("petaRekening", () => {
	const names = {
		"5.1.02.01.01.0026": "Belanja Alat/Bahan untuk Kegiatan Kantor-Bahan Cetak dan Penggandaan",
		"5.1.02.01.01.0024": "Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor",
		"5.1.02": "Belanja Barang dan Jasa",
		"4.1.01.01.01.0001": "Pendapatan"
	};
	test("referensi hanya rekening belanja tingkat rincian", () => {
		expect(refRekening(names).map((r) => r.kode)).toEqual(["5.1.02.01.01.0024", "5.1.02.01.01.0026"]);
	});
	test("baris Belanja dicocokkan ke nama rekening ARKAS", () => {
		const peta = petaRekening([baris({})], refRekening(names));
		expect([...peta.values()][0]).toEqual({ kode: "5.1.02.01.01.0026", asal: "cocok" });
	});
	test("kode rekening tertulis didahulukan", () => {
		const peta = petaRekening([baris({ kodeRekening: "5.1.02.02.01.0009" })], refRekening(names));
		expect([...peta.values()][0]).toEqual({ kode: "5.1.02.02.01.0009", asal: "excel" });
	});
});

describe("item draft", () => {
	test("item tanpa harga tidak ikut; tanpa volume opsional", () => {
		const items = [baris({}), baris({ hargaSatuan: 0 }), baris({ volume: 0, volumeBulan: bulan({}) })];
		expect(itemDiimpor(items, true)).toHaveLength(1);
		expect(itemDiimpor(items, false)).toHaveLength(2);
	});
	test("kode dari pemetaan kelompok, teks apa adanya", () => {
		const it = baris({ uraian: "001. Makanan minum rapat" });
		const d = keItemDraft(it, petaKegiatan([it], REF), new Map([[it.rekening!, { kode: "5.1.02.01.01.0026", asal: "pilih" as const }]]), 3);
		expect(d).toMatchObject({ uraian: "001. Makanan minum rapat", kodeKegiatan: "02.03.01.", kodeRekening: "5.1.02.01.01.0026", urutan: 3, hargaSatuan: 300 });
		expect(d.volumeBulan[6]).toBe(10);
	});
	test("lembar bawaan: terlihat dan terbanyak", () => {
		const l = (nama: string, tersembunyi: boolean, n: number) => ({ nama, tersembunyi, kolomBulan: "volume" as const, items: Array.from({ length: n }).fill(baris({})) });
		expect(lembarUtama([l("RKAS (2)", true, 300), l("RKAS", false, 200), l("Rekap", false, 3)])?.nama).toBe("RKAS");
	});
});
