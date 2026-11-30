// Ambil nama dari Pengaturan (pejabat + daftar guru) untuk isian daftar orang di Surat BOSP,
// mis. "Anggota (Nama|Unsur|Tugas)". Fungsi murni supaya bisa dites.

import type { ProfilSurat } from "./profil";

export interface OrangSurat {
	nama: string
	/** NIP/NUPTK; kosong bila tidak ada. */
	nip: string
	/** Jabatan/tugas, mis. "Kepala Sekolah", "Guru Kelas / Wali Kelas 4". */
	jabatan: string
	sumber: "Pejabat" | "Guru"
}

/** Kolom satu baris isian untuk satu orang, mis. ["NAMA", "Guru", ""]. */
export type PolaOrang = (o: OrangSurat) => string[];

const POLA_TITIK = /^[\s.…_-]*$/;
const kosong = (s: string | undefined) => !s || POLA_TITIK.test(s);
const kunci = (s: string) => s.trim().toLowerCase();
const nipAtauKosong = (nip: string) => (nip.trim() === "-" ? "" : nip.trim());

/** Pejabat dulu (Kepala Sekolah, Bendahara, Ketua Komite), lalu daftar guru; nama ganda digabung. */
export const daftarOrang = (p: ProfilSurat): OrangSurat[] => {
	const hasil: OrangSurat[] = [];
	const tambah = (o: OrangSurat) => {
		if (!o.nama.trim() || hasil.some((x) => kunci(x.nama) === kunci(o.nama))) return;
		hasil.push({ ...o, nama: o.nama.trim(), nip: nipAtauKosong(o.nip) });
	};
	tambah({ nama: p.kepsek, nip: p.nipKepsek, jabatan: "Kepala Sekolah", sumber: "Pejabat" });
	tambah({ nama: p.bendahara, nip: p.nipBendahara, jabatan: "Bendahara", sumber: "Pejabat" });
	tambah({ nama: p.komite, nip: "", jabatan: "Komite Sekolah", sumber: "Pejabat" });
	for (const g of p.gtk) tambah({ nama: g.nama, nip: g.nip, jabatan: g.jabatan, sumber: "Guru" });
	return hasil;
};

/**
 * Masukkan orang terpilih ke isian bergaris "|": baris yang namanya masih titik-titik diisi dulu
 * (kolom lain yang kosong ikut diisi dari pola), sisanya ditambahkan sebagai baris baru.
 * Nama yang sudah ada di isian tidak ditambahkan lagi.
 */
export const isiOrang = (teks: string, orang: OrangSurat[], pola: PolaOrang): string => {
	const baris = teks.split("\n").map((b) => b.split("|"));
	// Buang baris kosong di akhir supaya baris baru tidak terpisah jauh.
	while (baris.length && baris.at(-1)!.every((c) => !c.trim())) baris.pop();
	const sudahAda = new Set(baris.map((b) => kunci(b[0] ?? "")).filter(Boolean));
	for (const o of orang) {
		if (sudahAda.has(kunci(o.nama))) continue;
		sudahAda.add(kunci(o.nama));
		const isi = pola(o);
		const slot = baris.find((b) => kosong(b[0]) && b.some((c) => c.trim()));
		if (slot) {
			isi.forEach((v, i) => {
				if (i === 0 || (kosong(slot[i]) && v)) slot[i] = v;
			});
		} else {
			baris.push([...isi]);
		}
	}
	return baris.map((b) => b.join("|")).join("\n");
};

/** Unsur di SK Tim BOSP: guru = "Guru", pejabat = jabatannya. */
export const unsurSk = (o: OrangSurat) => (o.sumber === "Guru" ? "Guru" : o.jabatan);

/** "Guru Kelas / 1980..." untuk kolom Jabatan/NUPTK daftar honor. */
export const jabatanNip = (o: OrangSurat) => [o.jabatan, o.nip].filter(Boolean).join(" / ");
