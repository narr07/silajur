import type { AgendaSurat, JenisNaskah, PenomoranLokal, SuratKeluar } from "~/utils/agenda/agendaSurat";
import type { BerkasDipilih } from "~/utils/api";
import type { PengaturanSurat } from "~/utils/bosp/profil";
import { ambilNomorLokal, catatNomorDokumen, entriSumber, gabungAntrean, ingatAgenda, nomorUrutLokalBerikut, normalisasiAgenda, penomoranLokalKosong, singkatanCeklis, urutkan } from "~/utils/agenda/agendaSurat";
import { pengaturanSuratBawaan, SETTING_SURAT } from "~/utils/bosp/profil";

/** Galat dari Rust saat berkas di Drive berubah sejak dibaca (lihat gdrive.rs). */
const KONFLIK = "KONFLIK: ";
/** Catatan penomoran di komputer ini (lihat PenomoranLokal). */
const SETTING_LOKAL = "penomoran.lokal";
/** Agenda yang dibagikan operator (akun sekolah) bila komputer ini login dengan akun lain. */
const SETTING_AGENDA_BERSAMA = "penomoran.agendaBersama";

export interface PermintaanNomor {
	/** Penanda dokumen asal; dokumen yang sama memakai entri agenda yang sama. */
	sumber: string
	jenisNaskah: JenisNaskah
	kodeKlasifikasi: string
	tglSurat: string
	perihal: string
	tujuan: string
	manual?: boolean
	/** Jenis dokumen (mis. "si"): nomor urut (N) berurutan sendiri per jenis & tahun. */
	urutan: string
}

/** Permintaan nomor saat tidak terhubung; `noUrut` boleh lebih besar dari usulan (menyamakan buku agenda). */
export interface PermintaanNomorManual extends PermintaanNomor {
	noUrut?: number
}

/**
 * Penomoran surat keluar SiLajur memakai Agenda Surat Ceklis SD di Google Drive sekolah,
 * sehingga kedua aplikasi berbagi satu urutan nomor (SE Bupati Majalengka 7/2025).
 */
export const usePenomoranSurat = () => {
	const { school } = useArkas();
	const status = useState<StatusGoogle | null>("google-status", () => null);
	const keluar = useState<SuratKeluar[]>("agenda-keluar", () => []);
	/** Singkatan unit kerja (S) yang diisi di SiLajur (Surat BOSP); cadangan bila Ceklis SD belum punya surat. */
	const singkatanLokal = useState<string>("penomoran-singkatan", () => pengaturanSuratBawaan().kodeSurat);
	/** Singkatan dari surat Ceklis SD di agenda bersama; diutamakan agar kedua aplikasi seragam. */
	const singkatanAgenda = computed(() => singkatanCeklis(keluar.value));
	const lokal = useState<PenomoranLokal>("penomoran-lokal", penomoranLokalKosong);
	/** Urutan: Ceklis SD di agenda terbaru, lalu yang terakhir diingat dari agenda, lalu isian Surat BOSP. */
	const singkatan = computed(() => singkatanAgenda.value ?? (lokal.value.singkatanCeklis || singkatanLokal.value));
	const antrean = computed(() => lokal.value.antrean);
	/** Agenda milik akun sekolah yang dipilih lewat Google Picker; null = Agenda di Drive akun yang login. */
	const agendaBersama = useState<BerkasDipilih | null>("agenda-bersama", () => null);
	const berkas = () => agendaBersama.value?.id ?? null;
	const memuat = ref(false);

	const npsn = computed(() => (school.value?.npsn ?? "").trim());
	const siap = computed(() => !!status.value?.terhubung && !!npsn.value);

	const muatStatus = async () => {
		try {
			status.value = await api.googleStatus();
		} catch {
			status.value = null;
		}
		const s = await api.settingsGet<PengaturanSurat>(SETTING_SURAT).catch(() => null);
		singkatanLokal.value = s?.kodeSurat || pengaturanSuratBawaan().kodeSurat;
		const l = await api.settingsGet<PenomoranLokal>(SETTING_LOKAL).catch(() => null);
		lokal.value = { ...penomoranLokalKosong(), ...l };
		agendaBersama.value = await api.settingsGet<BerkasDipilih>(SETTING_AGENDA_BERSAMA).catch(() => null);
	};

	const simpanAgendaBersama = async (b: BerkasDipilih | null) => {
		await api.settingsSet(SETTING_AGENDA_BERSAMA, b);
		agendaBersama.value = b;
		keluar.value = [];
	};

	const simpanLokal = async (v: PenomoranLokal) => {
		lokal.value = v;
		await api.settingsSet(SETTING_LOKAL, toRaw(v));
	};

	const masuk = async () => {
		status.value = await api.googleMasuk();
	};
	const batalMasuk = () => api.googleBatalMasuk().catch(() => {});
	const putus = async () => {
		status.value = await api.googlePutus();
		// Izin berkas pilihan melekat pada akun yang login; akun lain harus memilih ulang.
		await simpanAgendaBersama(null).catch(() => {});
	};
	const bukaFolder = () => api.agendaBukaFolder(berkas());

	/** Muat daftar surat keluar terbaru dari Drive (untuk melihat nomor yang sudah dipakai). */
	const muatAgenda = async () => {
		if (!siap.value) return null;
		memuat.value = true;
		try {
			const remote = await api.agendaAmbil(npsn.value, berkas());
			const agenda = normalisasiAgenda(remote?.data ?? null, npsn.value, school.value?.nama ?? "");
			keluar.value = agenda.keluar;
			// Ingat nomor tertinggi & singkatan Ceklis SD untuk penomoran saat tidak terhubung.
			await simpanLokal(ingatAgenda(lokal.value, agenda.keluar)).catch(() => {});
			return { agenda, versi: remote?.versi ?? "" };
		} finally {
			memuat.value = false;
		}
	};

	/** Pilih Agenda yang dibagikan operator; sesudahnya nomor diambil dari berkas itu. */
	const pilihAgenda = async () => {
		if (!npsn.value) throw new Error("NPSN sekolah belum terbaca; hubungkan ARKAS terlebih dahulu.");
		await simpanAgendaBersama(await api.agendaPilih(npsn.value));
		await muatAgenda();
	};
	/** Kembali memakai Agenda di Drive akun yang login. */
	const lepasAgenda = async () => {
		await simpanAgendaBersama(null);
		await muatAgenda().catch(() => null);
	};

	/**
	 * Ubah daftar surat keluar di Drive. Selalu dari JSON terbaru; bila berkas diubah aplikasi lain
	 * di sela-selanya, ulangi sampai 3 kali agar nomor urut tidak ganda. Antrean nomor manual ikut
	 * dicatat lalu dikosongkan.
	 */
	const ubahAgenda = async <T>(ubah: (daftar: SuratKeluar[]) => { daftar: SuratKeluar[], hasil: T }): Promise<T> => {
		if (!status.value?.terhubung) throw new Error("Hubungkan Google Drive sekolah di Pengaturan untuk mengambil nomor dari Agenda Surat.");
		if (!npsn.value) throw new Error("NPSN sekolah belum terbaca; hubungkan ARKAS terlebih dahulu.");
		for (let coba = 0; coba < 3; coba++) {
			const muat = await muatAgenda();
			if (!muat) break;
			const { agenda, versi } = muat;
			const tertunda = lokal.value.antrean;
			const { daftar, hasil } = ubah(gabungAntrean(agenda.keluar, tertunda));
			const isi: AgendaSurat = { ...agenda, npsn: npsn.value, sekolah: agenda.sekolah || school.value?.nama || "", keluar: daftar, diperbarui: new Date().toISOString() };
			try {
				await api.agendaKirim(npsn.value, isi, versi, false, berkas());
				keluar.value = daftar;
				if (tertunda.length) await simpanLokal({ ...ingatAgenda(lokal.value, daftar), antrean: [] });
				return hasil;
			} catch (err) {
				if (!errorMessage(err).startsWith(KONFLIK)) throw err;
			}
		}
		throw new Error("Agenda Surat sedang diubah dari komputer lain. Coba lagi sebentar.");
	};

	/** Ambil (atau perbarui) nomor untuk satu dokumen dari Agenda Surat di Drive. */
	const ambilNomor = (p: PermintaanNomor): Promise<SuratKeluar> => ubahAgenda((daftar) => {
		const lama = entriSumber(daftar, p.sumber);
		const s = catatNomorDokumen(daftar, { ...p, id: lama?.id, singkatan: singkatanCeklis(daftar) ?? (lokal.value.singkatanCeklis || singkatanLokal.value) });
		return { daftar: urutkan([...daftar.filter((x) => x.id !== s.id), s]), hasil: s };
	});

	/** Catat nomor manual yang diambil saat tidak terhubung ke Agenda Surat. */
	const kirimAntrean = async () => {
		if (!siap.value || !lokal.value.antrean.length) return 0;
		const n = lokal.value.antrean.length;
		await ubahAgenda((daftar) => ({ daftar, hasil: undefined }));
		return n;
	};

	/**
	 * Nomor manual saat Google Drive tidak terhubung: melanjutkan nomor urut tertinggi yang pernah
	 * terlihat di komputer ini, tidak pernah mundur, lalu menunggu di antrean sampai terhubung.
	 */
	const ambilNomorManual = async (p: PermintaanNomorManual): Promise<SuratKeluar> => {
		const { entri, lokal: baru } = ambilNomorLokal(lokal.value, { ...p, manual: p.manual ?? false, singkatan: singkatan.value });
		await simpanLokal(baru);
		return entri;
	};

	/** Nomor urut (N) berikutnya untuk nomor manual satu jenis dokumen pada tahun itu. */
	const nomorManualBerikut = (urutan: string, tahun: number) => nomorUrutLokalBerikut(lokal.value, urutan, tahun);

	/** Sekali per sesi: muat status & agenda agar tombol menampilkan nomor agenda yang sudah diambil. */
	const termuat = useState<boolean>("agenda-termuat", () => false);
	const pastikanTermuat = async () => {
		if (termuat.value) return;
		termuat.value = true;
		await muatStatus();
		await muatAgenda().catch(() => null);
		await kirimAntrean().catch(() => {});
	};

	return { agendaBersama, pilihAgenda, lepasAgenda, status, keluar, antrean, singkatan, singkatanAgenda, singkatanLokal, npsn, siap, memuat, muatStatus, masuk, batalMasuk, putus, bukaFolder, muatAgenda, pastikanTermuat, ambilNomor, ambilNomorManual, nomorManualBerikut, kirimAntrean };
};
