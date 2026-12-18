// Test isian Laporan Bulanan BOSP (website dinas) dari BKU satu bulan.

import { describe, expect, test } from "bun:test";
import { JENIS_MODAL, kodeBarang, rekapDinas } from "../app/utils/laporanDinas";

const summary = (rekening: [string, number][], bank = 0) => ({
	saldoAwalBank: 1_000_000,
	saldoAwalTunai: 0,
	saldoAkhirBank: bank,
	saldoAkhirTunai: 50_000,
	totalPenerimaan: 10_000_000,
	belanjaRekening: rekening.map(([kode, total]) => ({ kode, nama: "", total }))
});

const line = (o: Partial<Parameters<typeof rekapDinas>[1][number]>) => ({
	tanggal: "2027-03-10",
	kodeRekening: null,
	uraian: "",
	fundName: "BOSP Reguler",
	penerimaan: 0,
	pengeluaran: 0,
	isTax: false,
	jenisPajak: null,
	noBukti: null,
	volume: null,
	satuan: null,
	hargaSatuan: null,
	...o
});

describe("kodeBarang", () => {
	test("peralatan dan mesin ke 1.3.2", () => {
		expect(kodeBarang("5.2.02.10.01.0002")).toBe("1.3.2.10.01");
		expect(kodeBarang("5.2.02.05.03.0001")).toBe("1.3.2.05.03");
	});
	test("aset tetap lainnya ke 1.3.5", () => {
		expect(kodeBarang("5.2.05.01.01.0001")).toBe("1.3.5.01.01.01");
		expect(kodeBarang("5.2.05.01.01.0003")).toBe("1.3.5.01.01.03");
	});
	test("tidak ada di daftar website", () => {
		expect(kodeBarang("5.2.02.99.01.0001")).toBeNull();
		expect(kodeBarang("5.1.02.01.01.0024")).toBeNull();
		expect(kodeBarang("")).toBeNull();
	});
});

describe("rekapDinas", () => {
	const funds = [
		[{ id: 1, name: "BOSP Reguler", kode: null }, summary([["5.1.02.01.01.0024", 700_000], ["5.2.02.10.01.0002", 6_000_000], ["5.2.05.01.01.0001", 300_000], ["5.2.03.01.01.0001", 99]], 4_000_000)],
		[{ id: 2, name: "BOSP Kinerja", kode: null }, summary([["5.1.02.02.01.0001", 200_000]], 500_000)]
	] as const;
	const umum = [
		line({ kodeRekening: "5.2.02.10.01.0002", uraian: "Laptop", pengeluaran: 6_000_000, volume: 1, satuan: "Unit", hargaSatuan: 6_000_000 }),
		line({ kodeRekening: "5.2.05.01.01.0001", uraian: "Buku", pengeluaran: 300_000, volume: 4, hargaSatuan: 70_000 }),
		line({ kodeRekening: "5.2.05.01.01.0001", uraian: "Buku ganjil", pengeluaran: 100_000, volume: 3, hargaSatuan: 30_000 }),
		line({ kodeRekening: "5.1.02.01.01.0024", pengeluaran: 700_000 }),
		line({ kodeRekening: "5.2.02.10.01.0002", pengeluaran: 600_000, isTax: true })
	];
	const pajak = [
		line({ isTax: true, jenisPajak: "PPN", penerimaan: 600_000 }),
		line({ isTax: true, jenisPajak: "PPN", pengeluaran: 600_000 }),
		line({ isTax: true, jenisPajak: "PPh 4(2)", pengeluaran: 5_000 })
	];
	const r = rekapDinas(funds.map(([f, s]) => [f, s]), umum, pajak);

	test("realisasi dipisah per sumber dana dan jenis", () => {
		expect(r.reguler).toEqual({ bj: 700_000, pm: 6_000_000, at: 300_000 });
		expect(r.kinerja).toEqual({ bj: 200_000, pm: 0, at: 0 });
		expect(r.modalLain).toBe(99);
		expect(r.saldoBank).toBe(4_500_000);
		expect(r.penerimaanKinerja).toBe(10_000_000);
	});

	test("pajak per jenis, PPh 4(2) ke lainnya", () => {
		expect(r.pajak.find((p) => p.kunci === "p_ppn")).toMatchObject({ pungut: 600_000, setor: 600_000 });
		expect(r.pajak.find((p) => p.kunci === "p_lain")).toMatchObject({ setor: 5_000 });
	});

	test("rincian modal: hanya belanja 5.2.02/5.2.05, vol × harga = jumlah", () => {
		expect(r.modal).toHaveLength(3);
		expect(r.modal[0]).toMatchObject({ jenis: JENIS_MODAL.pm, kodeBarang: "1.3.2.10.01", volume: 1, hargaSatuan: 6_000_000, disesuaikan: false });
		expect(r.modal[1]).toMatchObject({ jenis: JENIS_MODAL.at, volume: 4, hargaSatuan: 75_000, satuan: "Unit", disesuaikan: true });
		expect(r.modal[2]).toMatchObject({ volume: 1, hargaSatuan: 100_000, disesuaikan: true });
		for (const m of r.modal) expect(Math.round(m.volume * m.hargaSatuan)).toBe(m.jumlah);
	});
});
