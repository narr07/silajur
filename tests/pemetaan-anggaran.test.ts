// Test pemetaan porsi anggaran draft RKAS (buku min. 10%, honor maks. 20%, rincian).

import type { AturanPorsi, ItemPorsi } from "../app/utils/pemetaanAnggaran";
import { describe, expect, test } from "bun:test";
import {
	aturanBawaan,
	cocokKegiatan,
	daftarPelanggaran,
	hitungPemetaan,
	keItemPorsi,
	kriteriaKosong,
	petaKomponen,
	rapikanAturan
} from "../app/utils/pemetaanAnggaran";

const REGULER = 1;
const item = (id: string, kodeKegiatan: string, kodeRekening: string, jumlah: number, uraian = id): ItemPorsi => ({ id, kodeKegiatan, kodeRekening, uraian, jumlah });

// Total 100 juta.
const items = [
	item("teks", "05.02.03.", "5.2.05.01.01.0001", 4_000_000, "Buku teks utama kelas 1"),
	item("nonteks", "05.02.07.", "5.2.05.01.01.0003", 2_000_000, "Buku cerita anak"),
	item("honor", "07.12.01.", "5.1.02.02.01.0013", 25_000_000, "Honor guru"),
	item("cat", "05.08.01.", "5.1.02.03.02.0111", 10_000_000, "Pengecatan kelas"),
	item("atk", "06.05.08.", "5.1.02.01.01.0024", 59_000_000, "Kertas HVS")
];

describe("pola kode kegiatan", () => {
	test("awalan dan wildcard segmen", () => {
		expect(cocokKegiatan("05.02.03.", "*.02.")).toBe(true);
		expect(cocokKegiatan("05.02.03.", "05.02.")).toBe(true);
		expect(cocokKegiatan("05.02.03.", "05.02.03.")).toBe(true);
		expect(cocokKegiatan("05.08.03.", "*.02.")).toBe(false);
		// "05.0" tidak boleh cocok dengan "05.02.": dibandingkan per segmen, bukan per huruf.
		expect(cocokKegiatan("05.02.03.", "05.0")).toBe(false);
		expect(cocokKegiatan(null, "*.02.")).toBe(false);
		expect(cocokKegiatan("05.02.", "05.02.03.")).toBe(false);
	});
});

// Aturan buatan pengguna (contoh), di luar aturan bawaan.
const honor: AturanPorsi = { id: "honor", nama: "Honor", jenis: "maks", persen: 20, aktif: true, sumberDana: [REGULER], kriteria: { ...kriteriaKosong(), kegiatan: ["*.12."] }, rincian: [] };
const pemeliharaan: AturanPorsi = { ...honor, id: "pemeliharaan", nama: "Pemeliharaan", kriteria: { ...kriteriaKosong(), kegiatan: ["*.08."] } };

describe("aturan bawaan dan aturan sendiri", () => {
	const semua = [...aturanBawaan([REGULER]), honor, pemeliharaan];
	const hasil = hitungPemetaan(semua, REGULER, items);
	const per = Object.fromEntries(hasil.map((h) => [h.id, h]));

	test("bawaan hanya aturan buku minimal 10%", () => {
		expect(aturanBawaan().map((a) => [a.id, a.jenis, a.persen])).toEqual([["buku", "min", 10]]);
	});

	test("buku dari rekening belanja modal buku, kurang dari 10%", () => {
		expect(per.buku?.nilai).toBe(6_000_000);
		expect(per.buku?.persenAktual).toBeCloseTo(6);
		expect(per.buku?.status).toBe("kurang");
		expect(per.buku?.selisih).toBe(4_000_000);
	});

	test("aturan maksimal: komponen 12 melebihi 20%", () => {
		expect(per.honor?.status).toBe("lebih");
		expect(per.honor?.selisih).toBe(5_000_000);
	});

	test("aturan maksimal yang masih di bawah batas aman", () => {
		expect(per.pemeliharaan?.status).toBe("aman");
		expect(per.pemeliharaan?.selisih).toBe(0);
	});

	test("tidak berlaku untuk sumber dana lain atau bila nonaktif", () => {
		expect(hitungPemetaan(semua, 2, items)).toHaveLength(0);
		// Tanpa daftar sumber dana = berlaku untuk semua.
		expect(hitungPemetaan(aturanBawaan([]), 2, items)).toHaveLength(1);
		expect(hitungPemetaan([{ ...honor, aktif: false }], REGULER, items)).toHaveLength(0);
	});

	test("pelanggaran tercantum dengan kekurangan rupiah", () => {
		const p = daftarPelanggaran(hasil);
		expect(p.map((x) => x.id)).toEqual(["buku", "honor"]);
		expect(p[0]?.pesan).toContain("kurang Rp 4.000.000");
	});
});

describe("rincian buatan sendiri", () => {
	const buku: AturanPorsi = {
		...aturanBawaan()[0]!,
		rincian: [
			{ id: "t", nama: "Buku teks", jenis: "min", persen: 5, kriteria: { ...kriteriaKosong(), kegiatan: ["*.02.03.", "*.02.04."] } },
			{ id: "n", nama: "Buku nonteks", jenis: "min", persen: 5, kriteria: { ...kriteriaKosong(), kata: ["CERITA"] } }
		]
	};

	test("rincian dihitung di antara item induk, persen terhadap total", () => {
		const [h] = hitungPemetaan([buku], REGULER, items);
		expect(h?.persenRincian).toBe(10);
		expect(h?.rincian.map((r) => [r.id, r.nilai, r.status])).toEqual([
			["t", 4_000_000, "kurang"],
			["n", 2_000_000, "kurang"]
		]);
		expect(daftarPelanggaran(h ? [h] : []).map((p) => p.id)).toEqual(["buku", "buku/t", "buku/n"]);
	});

	test("item di luar induk tidak ikut rincian", () => {
		const r = { ...buku, rincian: [{ id: "x", nama: "Kertas", jenis: "min" as const, persen: 1, kriteria: { ...kriteriaKosong(), kata: ["kertas"] } }] };
		expect(hitungPemetaan([r], REGULER, items)[0]?.rincian[0]?.nilai).toBe(0);
	});
});

describe("batas dan pembulatan", () => {
	test("minimal dibulatkan ke atas sehingga tidak lolos karena pembulatan", () => {
		const a: AturanPorsi = { ...aturanBawaan()[0]!, persen: 10 };
		const its = [item("a", "05.02.03.", "5.2.05.01.01.0001", 33), item("b", "06.05.08.", "5.1", 301)];
		const [h] = hitungPemetaan([a], REGULER, its);
		// 10% dari 334 = 33,4 → batas 34.
		expect(h?.batas).toBe(34);
		expect(h?.status).toBe("kurang");
	});

	test("draft kosong tidak dianggap melanggar batas maksimal", () => {
		const hasil = hitungPemetaan([honor], REGULER, []);
		expect(hasil[0]?.status).toBe("aman");
	});

	test("rapikan isian: persen dibatasi, nilai kosong dibuang", () => {
		const a = rapikanAturan({ ...aturanBawaan()[0]!, nama: "  ", persen: 150, kriteria: { kegiatan: [" ", "*.02."], rekening: [], kata: ["buku", "buku"] } });
		expect(a.nama).toBe("Aturan");
		expect(a.persen).toBe(100);
		expect(a.kriteria.kegiatan).toEqual(["*.02."]);
		expect(a.kriteria.kata).toEqual(["buku"]);
	});
});

describe("item draft dan peta komponen", () => {
	test("jumlah item draft = volume 12 bulan × harga", () => {
		const v = Array.from({ length: 12 }, (_, i) => (i < 2 ? 1.5 : 0));
		expect(keItemPorsi({ id: "x", kodeKegiatan: null, kodeRekening: null, uraian: "", hargaSatuan: 1000, volumeBulan: v }).jumlah).toBe(3000);
	});

	test("dikelompokkan per komponen dengan nama dari ARKAS", () => {
		const peta = petaKomponen(items, { "05.02.": "Pengembangan Perpustakaan", "07.12.": "Pembayaran Honor" });
		expect(peta.map((p) => [p.kode, p.nilai])).toEqual([
			["02", 6_000_000],
			["05", 59_000_000],
			["08", 10_000_000],
			["12", 25_000_000]
		]);
		expect(peta[0]?.nama).toBe("Pengembangan Perpustakaan");
		expect(peta[3]?.persen).toBeCloseTo(25);
	});
});
