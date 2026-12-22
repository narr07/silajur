// Test isian awal generator ekskul dan lomba.

import { describe, expect, test } from "bun:test";
import { jenisDariHalaman, segmenArsip } from "../app/utils/arsip";
import { ekskulBawaan, susunPertemuan } from "../app/utils/ekskul";
import { lombaBawaan } from "../app/utils/lomba";
import { tanggalHariDalamBulan } from "../app/utils/tanggalKegiatan";

describe("tanggal kegiatan", () => {
	test("hari dalam bulan", () => {
		// Juli 2027: Jumat jatuh pada 2, 9, 16, 23, 30.
		expect(tanggalHariDalamBulan("2027-07-15", 5)).toEqual(["2027-07-02", "2027-07-09", "2027-07-16", "2027-07-23", "2027-07-30"]);
	});
});

describe("isian awal", () => {
	test("ekskul: jenis dari uraian, pertemuan tiap Sabtu untuk pramuka", () => {
		const d = ekskulBawaan({ tanggal: "2027-07-10", uraian: "Membayar konsumsi pembina ekskul pramuka", items: [] });
		expect(d.namaEkskul).toBe("Pramuka");
		expect(d.pertemuan.map((p) => p.tanggal)).toEqual(["2027-07-03", "2027-07-10", "2027-07-17", "2027-07-24", "2027-07-31"]);
		expect(d.pertemuan[0]?.materi).toBeTruthy();
		expect(susunPertemuan("2027-02-01", 1, "Futsal")).toHaveLength(4);
	});

	test("lomba", () => {
		expect(lombaBawaan({ tanggal: "2027-08-01", uraian: "Biaya registrasi peserta Jamran", items: [] }).namaLomba).toBe("Jambore Ranting (Jamran)");
		expect(lombaBawaan({ tanggal: "2027-08-01", uraian: "Pelaksanaan Lomba FLSSN (Seni)", items: [] }).namaLomba).toContain("FLS3N");
	});
});

describe("arsip dokumen", () => {
	test("susunan Tahun → Jenis → Bulan", () => {
		expect(segmenArsip("SPJ", "2027-01-18T00:00:00", 2027, "2027-03-02")).toEqual(["2027", "SPJ", "01 Januari"]);
		expect(segmenArsip("Laporan", undefined, 2027, "2028-01-05")).toEqual(["2027", "Laporan"]);
		expect(segmenArsip("SPJ", undefined, 2027, "2027-03-02")).toEqual(["2027", "SPJ", "03 Maret"]);
		expect(segmenArsip("SPJ", undefined, 2026, "2027-03-02")).toEqual(["2026", "SPJ", "12 Desember"]);
		expect(jenisDariHalaman("/generator/rapat")).toBe("SPJ");
		expect(jenisDariHalaman("/generator/rekening-koran")).toBe("Surat Keluar");
		expect(jenisDariHalaman("/laporan/k7")).toBe("Laporan");
		expect(jenisDariHalaman("/penatausahaan/bku")).toBe("Laporan");
		expect(jenisDariHalaman("/penatausahaan/spj")).toBe("SPJ");
	});
});
