// Paket aturan anggaran (nasional bawaan, aturan sekolah, hasil impor kabupaten/lainnya),
// disimpan di pengaturan Lajur. ARKAS tidak disentuh.

export const useAturanAnggaran = () => {
	const { funds } = useArkas();
	const simpanan = useState<PengaturanAturan | null>("aturan-anggaran", () => null);

	/** Sumber dana BOS Reguler: aturan nasional dan hasil impor bawaannya berlaku untuk dana ini. */
	const sumberReguler = computed(() => funds.value.filter((f) => POLA_REGULER.test(f.name)).map((f) => f.id));
	const paket = computed(() => susunPaket(simpanan.value, sumberReguler.value));
	const porsi = computed(() => porsiGabungan(paket.value));

	const muat = async () => {
		const s = await api.settingsGet<PengaturanAturan>(SETTING_ATURAN_ANGGARAN).catch(() => null);
		simpanan.value = { paket: Array.isArray(s?.paket) ? s.paket : [], nasionalAktif: s?.nasionalAktif !== false };
		return paket.value;
	};

	/** Muat sekali per sesi; halaman lain memakai state yang sama. */
	const pastikanDimuat = async () => (simpanan.value ? paket.value : muat());

	const tulis = async (daftar: PaketAturan[], nasionalAktif = simpanan.value?.nasionalAktif !== false) => {
		const next: PengaturanAturan = { paket: daftar.filter((p) => p.id !== PAKET_NASIONAL), nasionalAktif };
		await api.settingsSet(SETTING_ATURAN_ANGGARAN, next);
		simpanan.value = next;
	};

	/** Tambah atau ganti paket (selain nasional). */
	const simpanPaket = (p: PaketAturan) => {
		const ada = paket.value.some((x) => x.id === p.id);
		return tulis(ada ? paket.value.map((x) => (x.id === p.id ? p : x)) : [...paket.value, p]);
	};

	const hapusPaket = (id: string) => tulis(paket.value.filter((p) => p.id !== id && p.id !== PAKET_NASIONAL));

	const setAktif = (id: string, aktif: boolean) => id === PAKET_NASIONAL
		? tulis(paket.value, aktif)
		: tulis(paket.value.map((p) => (p.id === id ? { ...p, aktif } : p)));

	/** Aturan porsi buatan sekolah (diubah dari tab Pemetaan di draft RKAS). */
	const simpanPorsiSekolah = (daftar: AturanPorsi[]) => {
		const sekolah = paket.value.find((p) => p.id === PAKET_SEKOLAH) ?? paketSekolah();
		return simpanPaket({ ...sekolah, porsi: daftar.map(({ asal: _, ...a }) => rapikanAturan(a)) });
	};

	return { paket, porsi, sumberReguler, muat, pastikanDimuat, simpanPaket, hapusPaket, setAktif, simpanPorsiSekolah };
};
