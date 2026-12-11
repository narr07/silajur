// Test rekap RKAS per jenis belanja dan semester (Rekap Persemester dan BOS K-1).

import { describe, expect, test } from "bun:test";
import { jenisBelanjaRkas, persenPagu, rapikanIsianCetak, rekapRkas } from "../app/utils/rekapRkas";

const item = (kodeRekening: string | null, harga: number, isi: Record<number, number>) => ({ kodeRekening, hargaSatuan: harga, volumeBulan: Array.from({ length: 12 }, (_, i) => isi[i] ?? 0) });

describe("rekap RKAS", () => {
	test("jenis belanja dari kode rekening", () => {
		expect(jenisBelanjaRkas("5.1.01.01.01.0001")).toBe("pegawai");
		expect(jenisBelanjaRkas("5.1.02.02.01.0013")).toBe("barangJasa");
		expect(jenisBelanjaRkas("5.2.02.10.01.0002")).toBe("peralatan");
		expect(jenisBelanjaRkas("5.2.03.01.01.0001")).toBe("gedung");
		expect(jenisBelanjaRkas("5.2.05.01.01.0001")).toBe("asetLain");
		expect(jenisBelanjaRkas("5.2.04.01.01.0001")).toBe("lainnya");
		expect(jenisBelanjaRkas(null)).toBeNull();
	});
	test("per semester", () => {
		const r = rekapRkas([
			item("5.1.02.01.01.0024", 1_000, { 0: 2, 6: 3 }),
			item("5.2.02.10.01.0002", 2_500_000, { 2: 1 }),
			item("5.2.05.01.01.0001", 100_000, { 7: 4 }),
			item(null, 500, { 11: 2 })
		]);
		expect(r.barangJasa).toEqual([2_000, 4_000]);
		expect(r.modal).toEqual([2_500_000, 400_000]);
		expect(r.modalRinci.peralatan).toEqual([2_500_000, 0]);
		expect(r.modalRinci.asetLain).toEqual([0, 400_000]);
		expect(r.total).toEqual([2_502_000, 404_000]);
		expect(r.tanpaKode).toBe(1);
	});
	test("persen pagu", () => {
		expect(persenPagu(30_618_800, 135_240_000)).toBe(22.64);
		expect(persenPagu(1, 0)).toBe(0);
	});
	test("isian cetak tersimpan", () => {
		const i = rapikanIsianCetak({ tanggal: "Januari 2026", pengesah: { nama: "Pejabat" } as never }, 2027);
		expect(i.tanggal).toBe("Januari 2027");
		expect(i.pengesah.nama).toBe("Pejabat");
		expect(i.pengesah.jabatan).toBe("Kepala Dinas Pendidikan");
		expect(i.kodeK1.modal).toBe("5.2");
	});
});
