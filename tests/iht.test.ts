// Test generator IHT: saringan belanja, jenis kegiatan, dan susunan jadwal otomatis.

import { describe, expect, test } from "bun:test";
import { ihtBawaan, isKegiatanIht, jenisKegiatanDari, narasumberKosong, susunJadwal } from "../app/utils/iht";

const narsum = (nama: string) => ({ ...narasumberKosong(), nama });
const menit = (j: string) => Number(j.slice(0, 2)) * 60 + Number(j.slice(3));

describe("iht", () => {
	test("saringan belanja dan jenis kegiatan", () => {
		expect(isKegiatanIht({ uraian: "Belanja mamin IHT Pembelajaran Mendalam", items: [] })).toBe(true);
		expect(isKegiatanIht({ uraian: "Belanja", items: [{ uraian: "Snack peserta workshop" }] })).toBe(true);
		expect(isKegiatanIht({ uraian: "Belanja makan minum rapat RKAS", items: [] })).toBe(false);
		// KKG dan pembinaan ekskul bukan IHT/workshop.
		expect(isKegiatanIht({ uraian: "Konsumsi KKG gugus 3", items: [] })).toBe(false);
		expect(isKegiatanIht({ uraian: "Mamin pelatihan pramuka", items: [] })).toBe(false);
		expect(isKegiatanIht({ uraian: "Konsumsi pembinaan ekstrakurikuler", items: [{ uraian: "Snack pelatihan" }] })).toBe(false);
		expect(isKegiatanIht({ uraian: "Honor pelatih ekskul tari", items: [] })).toBe(false);
		expect(jenisKegiatanDari("mamin workshop modul ajar")).toBe("Workshop");
		expect(jenisKegiatanDari("konsumsi kegiatan")).toBe("In House Training (IHT)");
	});

	test("jadwal sehari: berurutan tanpa celah, ada ISHOMA, berakhir tepat di jam selesai", () => {
		const j = susunJadwal({ waktuMulai: "08:00", waktuSelesai: "14:00", tema: "Asesmen", ketua: "", narasumber: [narsum("A"), narsum("B")] }, "Kepsek");
		expect(j[0]?.mulai).toBe("08:00");
		expect(j.at(-1)?.selesai).toBe("14:00");
		for (let i = 1; i < j.length; i++) expect(j[i]?.mulai).toBe(j[i - 1]?.selesai);
		expect(j.filter((b) => b.kegiatan === "ISHOMA")).toHaveLength(1);
		expect(j.filter((b) => b.kegiatan.startsWith("Penyampaian materi"))).toHaveLength(2);
		for (const b of j) expect(menit(b.selesai)).toBeGreaterThan(menit(b.mulai));
	});

	test("jadwal pendek tanpa ISHOMA", () => {
		const j = susunJadwal({ waktuMulai: "09:00", waktuSelesai: "12:00", tema: "Literasi", ketua: "Budi", narasumber: [] });
		expect(j.some((b) => b.kegiatan === "ISHOMA")).toBe(false);
		expect(j.at(-1)).toMatchObject({ selesai: "12:00", pengisi: "Budi" });
	});

	test("isian awal", () => {
		const d = ihtBawaan({ tanggal: "2026-07-15T00:00:00", uraian: "Konsumsi pelatihan guru", items: [] }, { guruIds: ["a", "b"] });
		expect(d.namaKegiatan).toBe("Pelatihan");
		expect(d.tanggalSurat).toBe("2026-07-08");
		expect(d.peserta).toEqual(["a", "b"]);
		expect(d.jadwal.length).toBeGreaterThan(3);
	});
});
