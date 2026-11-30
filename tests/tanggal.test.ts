// Test pembaca tanggal untuk komponen InputTanggal (isian ISO maupun teks "2 Januari 2026").

import { describe, expect, test } from "bun:test";
import { tanggalPanjang } from "../app/utils/format";
import { isoDariTeks, jamDariTeks, tulisJam } from "../app/utils/tanggal";

describe("isoDariTeks", () => {
	test("format ISO dari isian type=date lama", () => {
		expect(isoDariTeks("2026-01-02")).toBe("2026-01-02");
		expect(isoDariTeks("2026-01-02T09:00:00")).toBe("2026-01-02");
	});

	test("angka hari/bulan/tahun", () => {
		expect(isoDariTeks("02/01/2026")).toBe("2026-01-02");
		expect(isoDariTeks("2-1-2026")).toBe("2026-01-02");
		expect(isoDariTeks("30.11.2026")).toBe("2026-11-30");
	});

	test("teks panjang Indonesia, singkatan, dan huruf besar", () => {
		expect(isoDariTeks("2 Januari 2026")).toBe("2026-01-02");
		expect(isoDariTeks("02 Januari 2026")).toBe("2026-01-02");
		expect(isoDariTeks("  17   AGUSTUS 2026 ")).toBe("2026-08-17");
		expect(isoDariTeks("17 Agt 2026")).toBe("2026-08-17");
		expect(isoDariTeks("1 Nopember 2026")).toBe("2026-11-01");
		expect(isoDariTeks("5 Des. 2026")).toBe("2026-12-05");
	});

	test("bukan tanggal atau tanggal mustahil", () => {
		expect(isoDariTeks("")).toBeNull();
		expect(isoDariTeks(null)).toBeNull();
		expect(isoDariTeks("awal tahun")).toBeNull();
		expect(isoDariTeks("31 Februari 2026")).toBeNull();
		expect(isoDariTeks("2026-13-01")).toBeNull();
		expect(isoDariTeks("2 Juta 2026")).toBeNull();
	});

	test("bolak-balik dengan format cetak", () => {
		expect(tanggalPanjang("2026-01-02")).toBe("2 Januari 2026");
		expect(isoDariTeks(tanggalPanjang("2026-11-30"))).toBe("2026-11-30");
	});
});

describe("jam", () => {
	test("baca jam dari teks surat dan isian type=time", () => {
		expect(jamDariTeks("13.00 WIB")).toEqual({ jam: 13, menit: 0 });
		expect(jamDariTeks("Pukul 08.30 WIB s.d. selesai")).toEqual({ jam: 8, menit: 30 });
		expect(jamDariTeks("07:15")).toEqual({ jam: 7, menit: 15 });
		expect(jamDariTeks("selesai")).toBeNull();
		expect(jamDariTeks("25.00")).toBeNull();
	});

	test("tulis jam: kalimat tetap utuh, atau format iso", () => {
		expect(tulisJam("Pukul 08.30 WIB s.d. selesai", 9, 5, "teks")).toBe("Pukul 09.05 WIB s.d. selesai");
		expect(tulisJam("13.00 WIB", 14, 30, "teks")).toBe("14.30 WIB");
		expect(tulisJam("", 7, 0, "teks")).toBe("07.00 WIB");
		expect(tulisJam("08:30", 10, 0, "iso")).toBe("10:00");
	});
});
