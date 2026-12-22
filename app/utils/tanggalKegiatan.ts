// Hitung tanggal untuk dokumen kegiatan (daftar hadir harian/pertemuan). Fungsi murni.

const keDate = (iso: string) => {
	const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
	return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};
const keIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Semua tanggal dengan hari tertentu (0 = Minggu ... 6 = Sabtu) dalam bulan dari `iso`. */
export const tanggalHariDalamBulan = (iso: string, hari: number) => {
	const d = keDate(iso);
	const bulan = d.getMonth();
	d.setDate(1);
	const out: string[] = [];
	while (d.getMonth() === bulan) {
		if (d.getDay() === hari) out.push(keIso(d));
		d.setDate(d.getDate() + 1);
	}
	return out;
};
