// Isian "Laporan Bulanan BOSP SD" di website dinas, dihitung dari BKU ARKAS satu bulan.
// Nama kunci (r_bj, p_21, ...) mengikuti kunci kotak isian di website tersebut.

/** Kode barang belanja modal, sama dengan pilihan "Kode Barang" di website dinas. */
export const KODE_BARANG: Record<string, string> = {
	"1.3.2.03.02": "ALAT BENGKEL TAK BERMESIN",
	"1.3.2.03.03": "ALAT UKUR",
	"1.3.2.05.01": "ALAT KANTOR",
	"1.3.2.05.02": "ALAT RUMAH TANGGA",
	"1.3.2.05.03": "MEJA DAN KURSI KERJA/ RAPAT PEJABAT",
	"1.3.2.06.01": "ALAT STUDIO",
	"1.3.2.06.02": "ALAT KOMUNIKASI",
	"1.3.2.06.03": "PERALATAN PEMANCAR",
	"1.3.2.06.04": "PERALATAN KOMUNIKASI NAVIGASI",
	"1.3.2.08.01": "UNIT ALAT LABORATORIUM",
	"1.3.2.08.03": "ALAT PERAGA PRAKTEK SEKOLAH",
	"1.3.2.08.04": "ALAT LABORATORIUM FISIKA NUKLIR/ELEKTRONIKA",
	"1.3.2.08.05": "ALAT PROTEKSI RADIASI/ PROTEKSI LINGKUNGAN",
	"1.3.2.08.06": "DESTRUCTIVE TESTING LABORATORY",
	"1.3.2.08.07": "ALAT LABORATORIUM LINGKUNGAN HIDUP",
	"1.3.2.08.08": "PERALATAN LABORATORIUM HYDRODINAMICA",
	"1.3.2.08.09": "ALAT LABORATORIUM STANDARISASI KALIBRASI DAN INSTRUMENTASI",
	"1.3.2.10.01": "KOMPUTER UNIT",
	"1.3.2.10.02": "PERALATAN KOMPUTER",
	"1.3.2.19.01": "PERALATAN OLAH RAGA",
	"1.3.5.01.01.01": "BUKU UMUM",
	"1.3.5.01.01.02": "BUKU FILSAFAT",
	"1.3.5.01.01.03": "BUKU AGAMA",
	"1.3.5.01.01.04": "BUKU ILMU SOSIAL",
	"1.3.5.01.01.05": "BUKU ILMU BAHASA",
	"1.3.5.01.01.06": "BUKU MATEMATIKA DAN PENGETAHUAN ALAM",
	"1.3.5.01.01.07": "BUKU ILMU PENGETAHUAN PRAKTIS",
	"1.3.5.01.01.08": "BUKU ARSITEKTUR, KESENIAN, OLAH RAGA",
	"1.3.5.01.01.09": "BUKU GEOGRAFI, BIOGRAFI, SEJARAH",
	"1.3.5.02.01.01": "ALAT MUSIK",
	"1.3.5.02.01.02": "LUKISAN",
	"1.3.5.02.01.03": "ALAT PERAGA KESENIAN",
	"1.3.5.02.01.04": "BARANG BERCORAK KESENIAN LAINNYA",
	"1.3.5.02.02.01": "PAHATAN",
	"1.3.5.02.02.02": "MAKET, MINIATUR, REPLIKA, FOTO DOKUMEN DAN BENDA BERSEJARAH",
	"1.3.5.02.02.03": "BARANG KERAJINAN",
	"1.3.5.02.02.04": "ALAT BERCORAK KEBUDAYAAN LAINNYA"
};

/**
 * Kode barang dari kode rekening belanja modal ARKAS:
 * 5.2.02.AA.BB.xxxx -> 1.3.2.AA.BB, 5.2.05.AA.BB.00CC -> 1.3.5.AA.BB.CC.
 * `null` bila tidak ada di daftar website (pilih manual di website).
 */
export const kodeBarang = (kodeRekening: string): string | null => {
	const p = kodeRekening.split(".");
	let kode: string | null = null;
	if (p[0] === "5" && p[1] === "2" && p[2] === "02" && p[3] && p[4]) kode = `1.3.2.${p[3]}.${p[4]}`;
	if (p[0] === "5" && p[1] === "2" && p[2] === "05" && p[3] && p[4] && p[5]) kode = `1.3.5.${p[3]}.${p[4]}.${p[5].slice(-2)}`;
	return kode && kode in KODE_BARANG ? kode : null;
};

export const JENIS_MODAL = { pm: "5.2.02. Peralatan dan Mesin", at: "5.2.05. Aset Tetap Lainnya" } as const;

const KINERJA = /kinerja/i;
const MODAL_DINAS = /^5\.2\.0[25]/;

export const isKinerja = (fundName: string) => KINERJA.test(fundName);

export interface RealisasiDinas { bj: number, pm: number, at: number }

export interface PajakDinas { kunci: string, label: string, pungut: number, setor: number }

export interface ModalDinas {
	tanggal: string
	sumber: "BOSP Reguler" | "BOSP Kinerja"
	jenis: string
	kodeRekening: string
	kodeBarang: string | null
	uraian: string
	volume: number
	satuan: string
	hargaSatuan: number
	jumlah: number
	noBukti: string
	/** Volume × harga BKU tidak sama dengan jumlah, jadi diisi 1 × jumlah. */
	disesuaikan: boolean
}

export interface RekapDinas {
	reguler: RealisasiDinas
	kinerja: RealisasiDinas
	/** Belanja modal di luar 5.2.02 dan 5.2.05 (tidak ada kotaknya di website). */
	modalLain: number
	saldoAwal: number
	penerimaanReguler: number
	penerimaanKinerja: number
	saldoBank: number
	saldoTunai: number
	pajak: PajakDinas[]
	modal: ModalDinas[]
}

type Summary = Pick<PeriodSummary, "saldoAwalBank" | "saldoAwalTunai" | "saldoAkhirBank" | "saldoAkhirTunai" | "totalPenerimaan" | "belanjaRekening">;
type Line = Pick<BookLine, "tanggal" | "kodeRekening" | "uraian" | "fundName" | "penerimaan" | "pengeluaran" | "isTax" | "jenisPajak" | "noBukti" | "volume" | "satuan" | "hargaSatuan">;

const PAJAK: { kunci: string, label: string, jenis: string[] }[] = [
	{ kunci: "p_21", label: "PPh Pasal 21", jenis: ["PPh 21"] },
	{ kunci: "p_22", label: "PPh Pasal 22", jenis: ["PPh 22"] },
	{ kunci: "p_23", label: "PPh Pasal 23", jenis: ["PPh 23"] },
	{ kunci: "p_ppn", label: "PPN", jenis: ["PPN"] },
	{ kunci: "p_pb1", label: "PB1 / Pajak Daerah", jenis: ["Pajak Daerah"] },
	{ kunci: "p_lain", label: "Lainnya (PPh 4(2), dll.)", jenis: [] }
];

const modalItem = (l: Line): ModalDinas => {
	const jumlah = l.pengeluaran;
	let volume = l.volume && l.volume > 0 ? l.volume : 1;
	let harga = l.hargaSatuan ?? Math.round(jumlah / volume);
	let disesuaikan = false;
	if (Math.round(volume * harga) !== jumlah) {
		// Website menolak bila volume × harga ≠ realisasi.
		if (Number.isInteger(jumlah / volume)) harga = jumlah / volume;
		else [volume, harga] = [1, jumlah];
		disesuaikan = true;
	}
	const kode = l.kodeRekening ?? "";
	return {
		tanggal: l.tanggal,
		sumber: isKinerja(l.fundName) ? "BOSP Kinerja" : "BOSP Reguler",
		jenis: kode.startsWith("5.2.05") ? JENIS_MODAL.at : JENIS_MODAL.pm,
		kodeRekening: kode,
		kodeBarang: kodeBarang(kode),
		uraian: l.uraian,
		volume,
		satuan: l.satuan || "Unit",
		hargaSatuan: harga,
		jumlah,
		noBukti: l.noBukti ?? "",
		disesuaikan
	};
};

/**
 * @param funds ringkasan satu bulan per sumber dana (period_summary_by_fund)
 * @param umum baris BKU umum bulan itu (semua sumber dana)
 * @param pajak baris buku pajak bulan itu (termasuk pajak manual)
 */
export const rekapDinas = (funds: [FundSource, Summary][], umum: Line[], pajak: Line[]): RekapDinas => {
	const r: RekapDinas = {
		reguler: { bj: 0, pm: 0, at: 0 },
		kinerja: { bj: 0, pm: 0, at: 0 },
		modalLain: 0,
		saldoAwal: 0,
		penerimaanReguler: 0,
		penerimaanKinerja: 0,
		saldoBank: 0,
		saldoTunai: 0,
		pajak: [],
		modal: []
	};
	for (const [fund, s] of funds) {
		const kin = isKinerja(fund.name);
		const real = kin ? r.kinerja : r.reguler;
		for (const t of s.belanjaRekening) {
			if (t.kode.startsWith("5.2.02")) real.pm += t.total;
			else if (t.kode.startsWith("5.2.05")) real.at += t.total;
			else if (t.kode.startsWith("5.2")) r.modalLain += t.total;
			else real.bj += t.total;
		}
		r.saldoAwal += s.saldoAwalBank + s.saldoAwalTunai;
		if (kin) r.penerimaanKinerja += s.totalPenerimaan;
		else r.penerimaanReguler += s.totalPenerimaan;
		r.saldoBank += s.saldoAkhirBank;
		r.saldoTunai += s.saldoAkhirTunai;
	}
	r.pajak = PAJAK.map(({ kunci, label }) => ({ kunci, label, pungut: 0, setor: 0 }));
	const lain = r.pajak.at(-1)!;
	for (const l of pajak) {
		if (!l.isTax) continue;
		const idx = PAJAK.findIndex((p) => p.jenis.includes(l.jenisPajak ?? ""));
		const p = idx >= 0 ? r.pajak[idx]! : lain;
		p.pungut += l.penerimaan;
		p.setor += l.pengeluaran;
	}
	r.modal = umum
		.filter((l) => !l.isTax && l.pengeluaran > 0 && MODAL_DINAS.test(l.kodeRekening ?? ""))
		.map(modalItem);
	return r;
};
