// Test isian daftar orang Surat BOSP yang diambil dari Pengaturan (pejabat + daftar guru).

import type { ProfilSurat } from "../app/utils/bosp/profil";
import { describe, expect, test } from "bun:test";
import { daftarOrang, isiOrang, jabatanNip, unsurSk } from "../app/utils/bosp/orang";

const TITIK = "..............................";
const profil = {
	kepsek: "SUSI SUSANTI",
	nipKepsek: "197001",
	bendahara: "DINAR",
	nipBendahara: "",
	komite: "H. MAMAN",
	gtk: [
		{ nama: "ANI", nip: "1980", jabatan: "Guru Kelas / Wali Kelas 4" },
		{ nama: "BUDI", nip: "-", jabatan: "Operator" },
		{ nama: "susi susanti", nip: "197001", jabatan: "Kepala Sekolah" }
	]
} as ProfilSurat;
const orang = daftarOrang(profil);
const per = (n: string) => orang.find((o) => o.nama === n)!;

describe("daftarOrang", () => {
	test("pejabat dulu lalu guru, nama ganda digabung, NIP '-' dikosongkan", () => {
		expect(orang.map((o) => [o.nama, o.sumber])).toEqual([
			["SUSI SUSANTI", "Pejabat"],
			["DINAR", "Pejabat"],
			["H. MAMAN", "Pejabat"],
			["ANI", "Guru"],
			["BUDI", "Guru"]
		]);
		expect(per("BUDI").nip).toBe("");
	});
});

describe("isiOrang", () => {
	const skPola = (o: (typeof orang)[number]) => [o.nama, unsurSk(o), ""];

	test("baris titik-titik diisi dulu, kolom yang sudah terisi tidak ditimpa", () => {
		const awal = `${TITIK}|Guru/Operator|Pendataan Dapodik\n${TITIK}|Guru|Sekretaris\nH. MAMAN|Komite Sekolah|Pengawasan`;
		const hasil = isiOrang(awal, [per("BUDI"), per("ANI")], skPola);
		expect(hasil).toBe("BUDI|Guru/Operator|Pendataan Dapodik\nANI|Guru|Sekretaris\nH. MAMAN|Komite Sekolah|Pengawasan");
	});

	test("tidak ada slot kosong: ditambahkan sebagai baris baru; nama yang sudah ada dilewati", () => {
		const hasil = isiOrang("ANI|Guru|Sekretaris\n\n", [per("ANI"), per("SUSI SUSANTI")], skPola);
		expect(hasil).toBe("ANI|Guru|Sekretaris\nSUSI SUSANTI|Kepala Sekolah|");
	});

	test("isian satu kolom dan daftar honor", () => {
		expect(isiOrang("", [per("H. MAMAN")], (o) => [o.nama])).toBe("H. MAMAN");
		expect(isiOrang("", [per("ANI")], (o) => [o.nama, jabatanNip(o), "", "0"])).toBe("ANI|Guru Kelas / Wali Kelas 4 / 1980||0");
	});

	test("kolom bertitik ikut diisi bila pola punya nilai", () => {
		expect(isiOrang(`${TITIK}|${TITIK}|Bendahara SPJ`, [per("DINAR")], skPola)).toBe("DINAR|Bendahara|Bendahara SPJ");
	});
});
