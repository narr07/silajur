// Test daftar rekening tujuan SI (saran nama penerima).

import { describe, expect, test } from "bun:test";
import { cariRekeningTujuan, gabungRekeningTujuan, nomorVa, rekeningDariBaris } from "../app/utils/rekeningTujuan";

describe("gabungRekeningTujuan", () => {
	const lama = [
		{ nama: "KPRI KPR Rajagaluh", bank: "BJB", noRekening: "0101618528100" },
		{ nama: "Toko Mamin", bank: "BRI", noRekening: "1234" }
	];

	test("nama sama = satu penerima, rekening baru menang", () => {
		const r = gabungRekeningTujuan(lama, [{ nama: "  kpri  kpr rajagaluh ", bank: "BJB", noRekening: "0101 6185 29100" }]);
		expect(r).toHaveLength(2);
		expect(cariRekeningTujuan(r, "KPRI KPR RAJAGALUH")?.noRekening).toBe("0101618529100");
	});

	test("baris kosong diabaikan, bank kosong jadi BJB", () => {
		const r = gabungRekeningTujuan([], [{ nama: "", bank: "", noRekening: "1" }, { nama: "KPRRI", bank: "", noRekening: "" }, { nama: "KPRRI", bank: " ", noRekening: "99" }]);
		expect(r).toEqual([{ nama: "KPRRI", bank: "BJB", noRekening: "99" }]);
	});

	test("urut nama", () => {
		expect(gabungRekeningTujuan(lama, []).map((x) => x.nama)).toEqual(["KPRI KPR Rajagaluh", "Toko Mamin"]);
	});

	test("cariRekeningTujuan hanya nama persis", () => {
		expect(cariRekeningTujuan(lama, "KPRI")).toBeUndefined();
	});
});

describe("VA SIPLah dari Impor Invoice PDF", () => {
	const baris = [
		{ id: "item-1", namaPenerima: "KPR RAJAGALUH", namaBank: "BJB", noRekening: "0101618528100" },
		{ id: "invoice-1", namaPenerima: "LESTARI CATERING", namaBank: "BJB", noRekening: "1845000014058025" }
	];

	test("VA satu pesanan tidak disimpan sebagai rekening tetap", () => {
		expect(rekeningDariBaris(baris).map((r) => r.nama)).toEqual(["KPR RAJAGALUH"]);
	});

	test("VA yang terlanjur tersimpan dibuang, rekening asli tetap", () => {
		const tersimpan = [
			{ nama: "LESTARI CATERING", bank: "BJB", noRekening: "1845000014058025" },
			{ nama: "KPR RAJAGALUH", bank: "BJB", noRekening: "0101618528100" }
		];
		const r = gabungRekeningTujuan([], tersimpan, nomorVa(baris));
		expect(r.map((x) => x.nama)).toEqual(["KPR RAJAGALUH"]);
	});
});
