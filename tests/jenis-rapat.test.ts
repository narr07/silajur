// Test katalog jenis rapat: judul tiap jenis harus kembali ke jenisnya sendiri.

import { describe, expect, test } from "bun:test";
import { isiRapat, JENIS_RAPAT, jenisDariJudul, KEPADA_GURU, KEPADA_KOMITE } from "../app/utils/jenisRapat";

describe("jenis rapat", () => {
	test("judul katalog unik dan cocok ke jenisnya sendiri", () => {
		expect(new Set(JENIS_RAPAT.map((j) => j.judul)).size).toBe(JENIS_RAPAT.length);
		for (const j of JENIS_RAPAT) expect(jenisDariJudul(j.judul)?.judul).toBe(j.judul);
	});

	test("judul dari uraian BKU", () => {
		expect(jenisDariJudul("Rapat Penyusunan RKAS Tahun 2027")?.judul).toBe("Rapat Penyusunan RKAS");
		expect(jenisDariJudul("Rapat Pergeseran Anggaran Tahap 2")?.judul).toBe("Rapat Perubahan RKAS");
		expect(jenisDariJudul("Rapat Persiapan ANBK")?.judul).toBe("Rapat Persiapan Asesmen Nasional");
		expect(jenisDariJudul("Rapat Persiapan SAS Ganjil")?.judul).toBe("Rapat Persiapan Asesmen Sumatif");
		expect(jenisDariJudul("Rapat Persiapan Peringatan HUT RI ke-82")?.judul).toBe("Rapat Persiapan Peringatan Hari Besar");
		expect(jenisDariJudul("Rapat Pemeliharaan Sarana dan Prasarana")?.judul).toBe("Rapat Pemeliharaan Sarana dan Prasarana");
		expect(jenisDariJudul("Rapat")).toBeUndefined();
	});

	test("isi otomatis: tujuan undangan ikut jenis, judul asing pakai kalimat umum", () => {
		expect(isiRapat("Rapat Penyusunan RKAS").kepada).toBe(KEPADA_KOMITE);
		const umum = isiRapat("Rapat Tamasya Guru");
		expect(umum.kepada).toBe(KEPADA_GURU);
		expect(umum.agenda).toBe("Pembahasan Tamasya Guru");
		expect(umum.keputusan.split("\n")).toHaveLength(3);
	});
});
