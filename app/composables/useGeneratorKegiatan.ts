import type { Component } from "vue";

/** Belanja minimal yang dipakai isian awal (belanja BKU atau isian manual kosong). */
export type BelanjaDasar = Pick<NotaGroup, "tanggal" | "uraian" | "items" | "nota" | "noBukti">;

/**
 * Generator dokumen kegiatan di atas `useGeneratorBelanja`: isian manual, pilihan dokumen yang
 * dicetak, hapus isian manual, dan cetak. Dipakai bersama komponen `GeneratorKerangka`.
 */
export const useGeneratorKegiatan = <T, J extends string>(opts: {
	setting: (year: number) => string
	cocok: (g: NotaGroup, rekeningNames: Record<string, string>) => boolean
	pesanSimpan: string
	dokumen: { value: J, label: string }[]
	bawaan: (g: BelanjaDasar, ctx: KonteksGenerator<T>) => T
	/** Rapikan gabungan isian tersimpan + bawaan, mis. buang id guru yang sudah dihapus. */
	rapikan?: (d: T, ctx: KonteksGenerator<T>) => T
	/** Judul dan keterangan isian manual di daftar kiri. */
	ringkas: (d: T) => { judul: string, keterangan: string }
	cetak: (d: T, jenis: J[], guru: Guru[]) => { title: string, component: Component, props: Record<string, unknown> }
}) => {
	const gabung = (b: T, t: T | undefined, ctx: KonteksGenerator<T>) => {
		if (!t) return b;
		const d = { ...b, ...t };
		return opts.rapikan ? opts.rapikan(d, ctx) : d;
	};
	const g = useGeneratorBelanja<T>({
		setting: opts.setting,
		cocok: opts.cocok,
		pesanSimpan: opts.pesanSimpan,
		buat: (nota, tersimpan, ctx) => gabung(opts.bawaan(nota, ctx), tersimpan, ctx)
	});
	const { open: openPrint } = usePrint();

	const konteksManual = (): KonteksGenerator<T> => ({
		guru: g.guru.value,
		saved: g.saved.value,
		pejabat: g.pengaturan.value?.pejabat ?? null,
		sekolah: g.sekolah.value?.nama ?? "",
		namaKegiatan: ""
	});
	const isianManual = (tersimpan?: T) => {
		const ctx = konteksManual();
		return gabung(opts.bawaan({ tanggal: tanggalHariIni(), uraian: "", items: [], nota: null, noBukti: "" }, ctx), tersimpan, ctx);
	};
	const itemManual = computed(() => g.daftarManual.value.map(({ key, data }) => ({ key, ...opts.ringkas(data) })));
	const buatBaru = () => g.buatManual(isianManual());
	const bukaLagi = (key: string) => g.bukaManual(key, isianManual);

	const jenis = ref<J[]>(opts.dokumen.map((d) => d.value)) as Ref<J[]>;
	const toggleJenis = (j: J, on: boolean) => {
		jenis.value = opts.dokumen.map((d) => d.value).filter((v) => (v === j ? on : jenis.value.includes(v)));
	};

	const konfirmasiHapus = ref(false);
	const hapusManual = async () => {
		if (g.selectedKey.value && await g.hapus(g.selectedKey.value)) konfirmasiHapus.value = false;
	};

	const bisaCetak = computed(() => !!g.form.value && (!!g.selected.value || g.manual.value) && jenis.value.length > 0);
	const print = async () => {
		if (!g.form.value || !bisaCetak.value) return;
		await g.save(true);
		const job = opts.cetak(structuredClone(toRaw(g.form.value)), [...jenis.value], toRaw(g.guru.value));
		openPrint({ ...job, arsip: arsipBelanja(g.selected.value, job.title) });
	};

	return { ...g, dokumen: opts.dokumen, itemManual, buatBaru, bukaLagi, jenis, toggleJenis, konfirmasiHapus, hapusManual, bisaCetak, print };
};
