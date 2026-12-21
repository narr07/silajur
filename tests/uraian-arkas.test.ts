import type { StandarHarga } from "../app/utils/types";
import { describe, expect, test } from "bun:test";
import { saringUraian, uraianPersis } from "../app/utils/uraianArkas";

const b = (namaBarang: string, satuan: string, batasAtas: number | null = null): StandarHarga =>
	({ namaBarang, satuan, batasAtas, kodeRekening: "5.1.02.01.01.0025", harga: null, batasBawah: null, tahun: 2026 });
const daftar = [b("Alat Tulis Kantor-Pulpen", "Buah"), b("Kertas dan Cover-Kertas HVS A4 70 gram", "Rim", 53000), b("Kertas dan Cover-Kertas HVS F4 70 gram", "Rim", 57500), b("Kertas dan Cover-Kertas HVS F4 70 gram", "Pak", 9000)];

describe("uraian ARKAS", () => {
	test("nama dari Excel menemukan padanan terdekat lebih dulu", () => {
		const hasil = saringUraian(daftar, "Kertas HVS F4 70 gram");
		expect(hasil[0]?.namaBarang).toBe("Kertas dan Cover-Kertas HVS F4 70 gram");
		expect(hasil).toHaveLength(3);
		expect(saringUraian(daftar, "semen")).toEqual([]);
		expect(saringUraian(daftar, "")).toHaveLength(4);
	});
	test("nama persis mengutamakan satuan yang sama", () => {
		expect(uraianPersis(daftar, "kertas dan cover-kertas hvs f4  70 gram", "pak")?.batasAtas).toBe(9000);
		expect(uraianPersis(daftar, "Kertas dan Cover-Kertas HVS F4 70 gram", "Box")?.batasAtas).toBe(57500);
		expect(uraianPersis(daftar, "Kertas HVS", "Rim")).toBeNull();
	});
});
