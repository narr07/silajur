// Test paket aturan anggaran: nasional bawaan, aturan sekolah, impor kabupaten.

import type { PaketAturan, PorsiImpor } from "../app/utils/aturanAnggaran";
import type { ItemPorsi } from "../app/utils/pemetaanAnggaran";
import { describe, expect, test } from "bun:test";
import {
	cekKodePilihan,
	cekMatriks,
	itemKegiatan,
	kegiatanMatriks,
	kodeGabungan,
	kodeNasional,
	PAKET_NASIONAL,
	PAKET_SEKOLAH,
	paketSekolah,
	pelanggaranKode,
	pelanggaranMatriks,
	porsiDariImpor,
	porsiGabungan,
	rapikanPaket,
	samaDenganNasional,
	singkatan,
	susunPaket,
	tahunDariTeks,
	tanpaPenanda
} from "../app/utils/aturanAnggaran";
import { hitungPemetaan } from "../app/utils/pemetaanAnggaran";

const REGULER = 1;
const item = (id: string, kodeKegiatan: string | null, jumlah = 1000): ItemPorsi => ({ id, kodeKegiatan, kodeRekening: null, uraian: id, jumlah });

const kabupaten = (o: Partial<PaketAturan> = {}): PaketAturan => ({
	...paketSekolah(),
	id: "kab",
	nama: "Kab. Contoh 2027",
	tingkat: "kabupaten",
	kodeKegiatan: [{ kode: "05.02.03.", program: "", subProgram: "", uraian: "Buku teks" }],
	kodeWajib: true,
	...o
});

describe("referensi nasional", () => {
	test("162 kode unik dengan format ARKAS", () => {
		const kode = kodeNasional();
		expect(kode).toHaveLength(162);
		expect(new Set(kode.map((k) => k.kode)).size).toBe(162);
		expect(kode.every((k) => /^\d{2}\.\d{2}\.\d{2}\.$/.test(k.kode) && k.uraian)).toBe(true);
		expect(kode.find((k) => k.kode === "07.12.01.")?.subProgram).toBe("Pembayaran Honor");
	});

	test("lembar yang sama dengan referensi nasional dikenali", () => {
		expect(samaDenganNasional(kodeNasional())).toBe(true);
		expect(samaDenganNasional(kodeNasional().slice(0, 75))).toBe(false);
	});
});

describe("susunan paket", () => {
	test("nasional dan sekolah selalu ada, nasional bisa dimatikan", () => {
		const p = susunPaket(null, [REGULER]);
		expect(p.map((x) => x.id)).toEqual([PAKET_NASIONAL, PAKET_SEKOLAH]);
		expect(p[0]?.porsi[0]?.persen).toBe(10);
		expect(p[0]?.porsi[0]?.sumberDana).toEqual([REGULER]);
		expect(susunPaket({ paket: [], nasionalAktif: false }, [])[0]?.aktif).toBe(false);
	});

	test("paket nasional dari luar ditolak, paket lain dirapikan", () => {
		expect(rapikanPaket({ id: PAKET_NASIONAL, nama: "palsu" })).toBeNull();
		const p = rapikanPaket({ nama: "  Kab  ", tingkat: "nasional" as never, matriks: [{ nama: "x", bulan: [0, 3, 13] } as never] });
		expect(p?.tingkat).toBe("lainnya");
		expect(p?.nama).toBe("Kab");
		expect(p?.matriks[0]?.bulan).toEqual([3]);
	});

	test("aturan porsi digabung dengan id unik dan asal paket", () => {
		const sekolah = { ...paketSekolah(), porsi: [{ ...susunPaket(null, [])[0]!.porsi[0]!, id: "buku" }] };
		const p = susunPaket({ paket: [sekolah, kabupaten({ aktif: false, porsi: sekolah.porsi })], nasionalAktif: true }, []);
		const gabung = porsiGabungan(p);
		expect(gabung.map((a) => a.id)).toEqual(["nasional:buku", "sekolah:buku"]);
		expect(gabung[1]?.asal).toEqual({ paketId: "sekolah", paketNama: "Aturan sekolah", tingkat: "sekolah", aturanId: "buku" });
		const hasil = hitungPemetaan(gabung, REGULER, [item("a", "05.02.03.")]);
		expect(hasil[0]?.asal?.tingkat).toBe("nasional");
	});
});

describe("kode kegiatan pilihan", () => {
	const items = [item("a", "05.02.03."), item("b", "06.05.08."), item("c", null), item("d", "06.05.08.")];

	test("item dengan kode di luar daftar wajib diberi peringatan", () => {
		const hasil = cekKodePilihan([kabupaten()], REGULER, items);
		expect(hasil).toHaveLength(1);
		expect(hasil[0]?.item.map((i) => i.id)).toEqual(["b", "d"]);
		const p = pelanggaranKode(hasil);
		expect(p[0]?.id).toBe("kode:kab");
		expect(p[0]?.pesan).toBe("2 item memakai kode di luar daftar pilihan: 06.05.08.");
	});

	test("tidak dicek bila paket nonaktif, tidak wajib, atau sumber dana lain", () => {
		expect(cekKodePilihan([kabupaten({ aktif: false })], REGULER, items)).toHaveLength(0);
		expect(cekKodePilihan([kabupaten({ kodeWajib: false })], REGULER, items)).toHaveLength(0);
		expect(cekKodePilihan([kabupaten({ sumberDana: [2] })], REGULER, items)).toHaveLength(0);
	});

	test("kode gabungan menandai daftar pilihan", () => {
		const nasional = susunPaket(null, [])[0]!;
		const g = kodeGabungan([nasional, kabupaten()]);
		expect(g).toHaveLength(162);
		const buku = g.find((k) => k.kode === "05.02.03.");
		expect(buku?.paket.map((p) => [p.id, p.wajib])).toEqual([[PAKET_NASIONAL, false], ["kab", true]]);
		expect(buku?.uraian).toContain("Buku Teks");
	});
});

describe("impor aturan porsi dari Excel", () => {
	const baris: PorsiImpor[] = [
		{ nama: "Buku", jenis: "min", persen: 10, kegiatan: [], rekening: ["5.2.05.01.01"], kata: [], induk: null, catatan: "" },
		{ nama: "Buku teks", jenis: "min", persen: 5, kegiatan: ["*.02.03."], rekening: [], kata: [], induk: "buku", catatan: "" },
		{ nama: "Yatim", jenis: "min", persen: 2, kegiatan: [], rekening: [], kata: ["x"], induk: "Tidak Ada", catatan: "" }
	];

	test("rincian dipasang ke induk; induk hilang tetap jadi aturan", () => {
		const a = porsiDariImpor(baris, [REGULER]);
		expect(a.map((x) => x.nama)).toEqual(["Buku", "Yatim"]);
		expect(a[0]?.rincian.map((r) => r.nama)).toEqual(["Buku teks"]);
		expect(a[0]?.sumberDana).toEqual([REGULER]);
		expect(a[1]?.catatan).toContain("tidak ditemukan");
	});

	test("tahun dari nama berkas atau judul", () => {
		expect(tahunDariTeks("Referensi (1)", "MATRIK RANCANGAN ARKAS TAHUN ANGGARAN 2027")).toBe(2027);
		expect(tahunDariTeks("tanpa tahun")).toBeNull();
	});
});

describe("matriks kegiatan kabupaten vs draft", () => {
	const m = (nama: string, o: Partial<import("../app/utils/aturanAnggaran").BarisMatriks> = {}) => ({ kelompok: "", no: "", nama, induk: null, harga: null, penyedia: "", bulan: [], keterangan: "", ...o });
	const paketMatriks = kabupaten({
		tahun: 2027,
		kodeWajib: false,
		matriks: [
			m("SAMPUL RAPORT", { no: "1", harga: 50000, bulan: [10] }),
			m("PENGADAAN BUKU TEKS UTAMA & PENUNJANG", { no: "6", bulan: [3] }),
			m("Hari Pramuka", { no: "10", bulan: [8] }),
			m("Pencegahan dan Penanganan Kekerasan di Satuan Pendidikan (PPKSP)", { no: "1", bulan: [7] }),
			m("a. Sosialisasi tata kelola PPKSP bagi TPPK dan Stakeholder ; aparat desa, polsek dll (mamin, fotokopi/penggandaan, spanduk, dll)", { induk: "Pencegahan dan Penanganan Kekerasan di Satuan Pendidikan (PPKSP)" }),
			m("b. Penyusunan program PPKSP Sekolah (mamin, atk, fotokopi, narsum dll)", { induk: "Pencegahan dan Penanganan Kekerasan di Satuan Pendidikan (PPKSP)" })
		]
	});
	const draft = { tahun: 2027, sumberDana: REGULER };
	const items = [item("a", null), item("b", null), item("c", null), item("d", null)];
	items[0]!.uraian = "Sampul raport siswa";
	items[1]!.uraian = "Buku teks utama kelas 4";
	items[2]!.uraian = "Sosialisasi PPKSP kepada orang tua";
	items[3]!.uraian = "Ekstrakurikuler pramuka";

	test("cocok lewat kata kunci; kata umum & isi kurung diabaikan", () => {
		const hasil = cekMatriks([paketMatriks], draft, items);
		const per = Object.fromEntries(hasil.map((h) => [h.kegiatan.no, h.itemCocok]));
		expect(hasil).toHaveLength(4);
		expect(per["1"]).toBeDefined();
		expect(hasil[0]?.itemCocok).toEqual(["a"]);
		expect(hasil[1]?.itemCocok).toEqual(["b"]);
		// "Hari Pramuka" butuh kedua kata; ekstrakurikuler pramuka bukan peringatan hari pramuka.
		expect(hasil[2]?.itemCocok).toEqual([]);
		// Kegiatan ber-rincian cocok bila salah satu rinciannya cocok.
		expect(hasil[3]?.rincian).toHaveLength(2);
		expect(hasil[3]?.itemCocok).toEqual(["c"]);
		expect(pelanggaranMatriks(hasil)[0]?.pesan).toBe("1 kegiatan belum terlihat di draft: Hari Pramuka");
	});

	test("hanya paket aktif dengan tahun & sumber dana yang sesuai", () => {
		expect(cekMatriks([{ ...paketMatriks, tahun: 2026 }], draft, items)).toHaveLength(0);
		expect(cekMatriks([{ ...paketMatriks, aktif: false }], draft, items)).toHaveLength(0);
		expect(cekMatriks([{ ...paketMatriks, sumberDana: [2] }], draft, items)).toHaveLength(0);
	});

	test("item baru dari matriks: harga, volume 1 di bulan tertanda, rincian ikut bulan kegiatan", () => {
		const k = kegiatanMatriks(paketMatriks);
		const sampul = itemKegiatan(k[0]!);
		expect(sampul).toHaveLength(1);
		expect(sampul[0]?.uraian).toBe("SAMPUL RAPORT");
		expect(sampul[0]?.hargaSatuan).toBe(50000);
		expect(sampul[0]?.volumeBulan[9]).toBe(1);
		const ppksp = itemKegiatan(k[3]!);
		expect(ppksp.map((i) => i.uraian)).toEqual([
			"Sosialisasi tata kelola PPKSP bagi TPPK dan Stakeholder ; aparat desa, polsek dll (mamin, fotokopi/penggandaan, spanduk, dll)",
			"Penyusunan program PPKSP Sekolah (mamin, atk, fotokopi, narsum dll)"
		]);
		expect(ppksp[0]?.volumeBulan[6]).toBe(1);
		expect(tanpaPenanda("10. Hari Guru")).toBe("Hari Guru");
	});

	test("singkatan: kapital di kalimat biasa atau satu kata dalam kurung; nama kapital semua bukan singkatan", () => {
		expect([...singkatan("a. Sosialisasi tata kelola PPKSP bagi TPPK (mamin, atk)")]).toEqual(["ppksp", "tppk"]);
		expect([...singkatan("TES KEMAMPUAN AKADEMIK (TKA) KELAS 6")]).toEqual(["tka"]);
		expect([...singkatan("SAMPUL RAPORT")]).toEqual([]);
	});
});
