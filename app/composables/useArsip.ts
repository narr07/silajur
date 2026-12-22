import type { HasilArsip } from "~/utils/api";
import type { ArsipCetak, PengaturanArsip } from "~/utils/arsip";
import { arsipKosong, jenisDariHalaman, segmenArsip, SETTING_ARSIP } from "~/utils/arsip";

/** Pengaturan arsip (folder laptop, unggah Drive, folder operator) dan simpan PDF pratinjau ke arsip. */
export const useArsip = () => {
	const arsip = useState<PengaturanArsip>("arsip", arsipKosong);
	const termuat = useState<boolean>("arsip-termuat", () => false);
	const { status } = usePenomoranSurat();
	const { year } = useArkas();

	const muat = async () => {
		const s = await api.settingsGet<PengaturanArsip>(SETTING_ARSIP).catch(() => null);
		arsip.value = { ...arsipKosong(), ...s };
		termuat.value = true;
	};
	const simpanPengaturan = async (v: PengaturanArsip) => {
		await api.settingsSet(SETTING_ARSIP, v);
		arsip.value = v;
	};

	/** Drive ikut dipakai bila dicentang dan akun Google terhubung. */
	const pakaiDrive = computed(() => arsip.value.unggahDrive && !!status.value?.terhubung);
	const siap = computed(() => !!arsip.value.folderLokal || pakaiDrive.value);

	/** Segmen folder & nama berkas untuk pekerjaan cetak di halaman `path`. */
	const tujuan = (judul: string, path: string, info?: ArsipCetak) => {
		const jenis = info?.jenis ?? jenisDariHalaman(path);
		return { segmen: segmenArsip(jenis, info?.tanggal, year.value ?? new Date().getFullYear(), tanggalHariIni()), nama: info?.nama || judul };
	};

	const simpan = async (judul: string, path: string, info?: ArsipCetak): Promise<HasilArsip & { segmen: string[] }> => {
		if (!termuat.value) await muat();
		const { segmen, nama } = tujuan(judul, path, info);
		const hasil = await api.arsipSimpan({
			rootLokal: arsip.value.folderLokal || null,
			unggahDrive: pakaiDrive.value,
			folderDrive: arsip.value.folderDrive?.id ?? null,
			segmen,
			nama
		});
		return { ...hasil, segmen };
	};

	return { arsip, termuat, muat, simpanPengaturan, pakaiDrive, siap, tujuan, simpan };
};
