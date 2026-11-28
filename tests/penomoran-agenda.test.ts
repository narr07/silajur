// Penomoran SiLajur memakai JSON Agenda Surat yang sama dengan Ceklis SD.

import type { SuratKeluar } from "../app/utils/agenda/agendaSurat";
import { describe, expect, test } from "bun:test";
import { ambilNomorLokal, catatNomorDokumen, entriSumber, FORMAT_AGENDA, gabungAntrean, ingatAgenda, normalisasiAgenda, penomoranLokalKosong, singkatanCeklis, singkatanDariNomor, usulanNomorKeluar } from "../app/utils/agenda/agendaSurat";
import { KLASIFIKASI_ARSIP } from "../app/utils/agenda/klasifikasiArsip";

/** Contoh JSON seperti yang ditulis Ceklis SD (surat dengan naskah & lampiran, kolom versi baru). */
const dariCeklis = {
	format: FORMAT_AGENDA,
	versi: 1,
	npsn: "12345678",
	sekolah: "SD Negeri Contoh 1",
	diperbarui: "2026-07-01T00:00:00.000Z",
	masuk: [{ id: "m1", noAgenda: 1, tahun: 2026, perihal: "Undangan KKKS", pengirim: "Korwil", tglTerima: "2026-07-01", lampiran: [{ id: "f1", nama: "scan.pdf" }], kolomBaru: "tetap" }],
	keluar: [{
		id: "k1",
		noAgenda: 4,
		tahun: 2026,
		noSurat: "000.1.5/4/SDN1/2026",
		tglSurat: "2026-07-06",
		perihal: "Undangan Rapat",
		tujuan: "Orang Tua",
		jenisNaskah: "surat",
		kodeKlasifikasi: "000.1.5",
		naskah: { bentuk: "surat", kepada: "Orang Tua", isi: "Dengan hormat," },
		dibuat: "2026-07-06T00:00:00.000Z",
		diubah: "2026-07-06T00:00:00.000Z"
	}],
	terhapus: {}
};

describe("penomoran bersama Ceklis SD", () => {
	test("data Ceklis tetap utuh setelah dibaca & disimpan ulang SiLajur", () => {
		const a = normalisasiAgenda(JSON.parse(JSON.stringify(dariCeklis)));
		const ulang = JSON.parse(JSON.stringify(a));
		expect(ulang.keluar[0].naskah.kepada).toBe("Orang Tua");
		expect(ulang.masuk[0].lampiran).toEqual([{ id: "f1", nama: "scan.pdf" }]);
		expect(ulang.masuk[0].kolomBaru).toBe("tetap");
	});

	test("nomor SiLajur melanjutkan urutan Ceklis dan memperbarui entri yang sama", () => {
		const a = normalisasiAgenda(dariCeklis);
		const o = { sumber: "silajur:rapat:nota-1:undangan", jenisNaskah: "surat" as const, kodeKlasifikasi: "000.1.5", tglSurat: "2026-07-10", perihal: "Undangan Rapat Komite", tujuan: "Komite", singkatan: "SDN1" };
		const s = catatNomorDokumen(a.keluar, { ...o, id: entriSumber(a.keluar, o.sumber)?.id });
		expect(s.noAgenda).toBe(5);
		expect(s.noSurat).toBe("000.1.5/5/SDN1/2026");
		const daftar = [...a.keluar, s];
		const ulang = catatNomorDokumen(daftar, { ...o, id: entriSumber(daftar, o.sumber)?.id, kodeKlasifikasi: "000.1.6" });
		expect(ulang.id).toBe(s.id);
		expect(ulang.noSurat).toBe("000.1.6/5/SDN1/2026");
	});

	test("pola SE 7/2025 dan data klasifikasi Perbup 25/2023", () => {
		expect(usulanNomorKeluar({ jenisNaskah: "berita-acara", kodeKlasifikasi: "900.1", noAgenda: 3, singkatan: "SDN1", tahun: 2026, manual: true })).toBe("900.1/BA.3/SDN1/2026/M");
		expect(KLASIFIKASI_ARSIP.find(([k]) => k === "400.3.5.5")?.[1]).toBe("Bantuan Operasional Sekolah (BOS)");
	});
});

const entri = (noSurat: string, o: Partial<SuratKeluar> = {}): SuratKeluar => ({
	id: noSurat,
	noAgenda: 1,
	tahun: 2026,
	noSurat,
	tglSurat: "2026-11-01",
	perihal: "",
	sifat: "Biasa",
	jumlahLampiran: "",
	keterangan: "",
	lampiran: [],
	dibuat: "",
	diubah: "",
	tujuan: "",
	jenisNaskah: "surat",
	kodeKlasifikasi: "",
	manual: false,
	...o
} as SuratKeluar);

describe("singkatan unit kerja dari Ceklis SD", () => {
	test("membaca S dari setiap pola jenis naskah", () => {
		expect(singkatanDariNomor("000.1.5/12/SDN1/2026", "surat")).toBe("SDN1");
		expect(singkatanDariNomor("000.1.5/12/SDN-Teja2/2026/M", "surat")).toBe("SDN-Teja2");
		expect(singkatanDariNomor("800/Kep.3-SDN1/2026", "keputusan")).toBe("SDN1");
		expect(singkatanDariNomor("000/BA.4/SDN1/2026", "berita-acara")).toBe("SDN1");
		expect(singkatanDariNomor("5 TAHUN 2026", "surat-edaran")).toBeNull();
		expect(singkatanDariNomor(".../.../.../2026", "surat")).toBeNull();
		expect(singkatanDariNomor("nomor bebas", "surat")).toBeNull();
	});

	test("memakai surat Ceklis SD terbaru dan melewati surat SiLajur", () => {
		const keluar = [
			entri("000/1/LAMA/2026", { noAgenda: 1 }),
			entri("000/2/SDN1/2026", { noAgenda: 2, sumber: "template:sk-operator" }),
			entri("000/3/SD/2026", { noAgenda: 3, sumber: "silajur:si:abc" })
		];
		expect(singkatanCeklis(keluar)).toBe("SDN1");
		expect(singkatanCeklis([entri("000/3/SD/2026", { sumber: "silajur:sptjm:2026" })])).toBeNull();
	});
});

describe("nomor manual saat tidak terhubung", () => {
	const minta = (sumber: string, o: { tglSurat?: string, noUrut?: number } = {}) => ({
		sumber,
		jenisNaskah: "surat" as const,
		kodeKlasifikasi: "900.1",
		tglSurat: o.tglSurat ?? "2026-11-20",
		perihal: "Uji",
		tujuan: "Bank",
		singkatan: "SDN1",
		manual: false,
		urutan: "si",
		noUrut: o.noUrut
	});

	test("nomor urut per jenis dokumen, selalu bertambah; nomor agenda tetap bersama", () => {
		let lokal = ingatAgenda(penomoranLokalKosong(), [entri("000/41/SDN1/2026", { noAgenda: 41 })]);
		const a = ambilNomorLokal(lokal, minta("silajur:si:a"));
		expect(a.entri.noSurat).toBe("900.1/1/SDN1/2026");
		expect(a.entri.noAgenda).toBe(42);
		lokal = a.lokal;
		const b = ambilNomorLokal(lokal, minta("silajur:si:b"));
		expect(b.entri.noUrut).toBe(2);
		expect(b.entri.noAgenda).toBe(43);
		// Dokumen yang sama memakai nomor yang sama.
		expect(ambilNomorLokal(b.lokal, minta("silajur:si:a")).entri.noUrut).toBe(1);
	});

	test("nomor urut boleh dinaikkan tetapi tidak bisa diturunkan", () => {
		const lokal = ingatAgenda(penomoranLokalKosong(), [entri("900/10/SDN1/2026", { noAgenda: 30, urutan: "si", sumber: "silajur:si:lama" })]);
		expect(ambilNomorLokal(lokal, minta("silajur:x", { noUrut: 15 })).entri.noUrut).toBe(15);
		expect(ambilNomorLokal(lokal, minta("silajur:x", { noUrut: 3 })).entri.noUrut).toBe(11);
	});

	test("tahun baru mulai dari 1 dan singkatan Ceklis SD diingat", () => {
		const lokal = ingatAgenda(penomoranLokalKosong(), [entri("000/41/SDN1/2026", { noAgenda: 41 })]);
		expect(lokal.singkatanCeklis).toBe("SDN1");
		const baru = ambilNomorLokal(lokal, minta("silajur:y", { tglSurat: "2027-01-05" })).entri;
		expect([baru.noAgenda, baru.noUrut]).toEqual([1, 1]);
	});

	test("antrean digabung ke agenda, entri dengan sumber sama diganti", () => {
		const agenda = [entri("000/5/SDN1/2026", { noAgenda: 5, id: "lama", sumber: "silajur:si:a" }), entri("000/6/SDN1/2026", { noAgenda: 6 })];
		const { lokal } = ambilNomorLokal(ingatAgenda(penomoranLokalKosong(), agenda), minta("silajur:si:a"));
		const gabung = gabungAntrean(agenda, lokal.antrean);
		expect(gabung.map((s) => [s.noAgenda, s.noUrut])).toEqual([[7, 1], [6, undefined]]);
	});
});

describe("nomor urut per jenis dokumen saat terhubung", () => {
	const minta = (sumber: string, urutan: string) => ({ sumber, jenisNaskah: "surat" as const, kodeKlasifikasi: "900.1", tglSurat: "2026-11-20", perihal: "", tujuan: "", singkatan: "SDN1", urutan });

	test("SI mulai dari 1 dan naik sendiri, terpisah dari nomor agenda dan jenis lain", () => {
		let list = [entri("000/1/SDN1/2026", { noAgenda: 1 }), entri("000/2/SDN1/2026", { noAgenda: 2 })];
		const si1 = catatNomorDokumen(list, minta("silajur:si:a", "si"));
		expect([si1.noAgenda, si1.noSurat]).toEqual([3, "900.1/1/SDN1/2026"]);
		list = [...list, si1];
		const spd = catatNomorDokumen(list, minta("silajur:sppd:k:spd", "spd"));
		expect(spd.noSurat).toBe("900.1/1/SDN1/2026");
		list = [...list, spd];
		const si2 = catatNomorDokumen(list, minta("silajur:si:b", "si"));
		expect([si2.noAgenda, si2.noUrut]).toEqual([5, 2]);
		// Mengambil ulang dokumen yang sama tetap nomor 1.
		expect(catatNomorDokumen([...list, si2], { ...minta("silajur:si:a", "si"), id: si1.id }).noUrut).toBe(1);
	});

	test("nomor urut lama tanpa kolom noUrut dibaca dari nomor suratnya", () => {
		const list = [entri("900.1/7/SDN1/2026", { noAgenda: 20, urutan: "si" })];
		expect(catatNomorDokumen(list, minta("silajur:si:c", "si")).noUrut).toBe(8);
	});
});
