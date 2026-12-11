<template>
	<UModal v-model:open="open" title="Cetak dokumen RKAS" description="Dokumen kelengkapan RKAS seperti template kecamatan. Penanda tangan diambil dari Pengaturan." :ui="{ content: 'max-w-2xl' }">
		<template #body>
			<div class="space-y-4">
				<UFormField label="Dokumen">
					<URadioGroup v-model="jenis" :items="jenisItems" />
				</UFormField>

				<UAlert
					v-if="rekap.tanpaKode"
					color="warning"
					variant="subtle"
					icon="i-lucide-triangle-alert"
					:title="`${rekap.tanpaKode} item belum punya kode rekening`"
					description="Item tanpa kode rekening dihitung sebagai belanja barang dan jasa."
				/>
				<UAlert
					v-if="!pagu"
					color="neutral"
					variant="subtle"
					icon="i-lucide-info"
					title="Pagu belum diketahui"
					description="Jumlah penerimaan memakai total belanja."
				/>

				<div class="grid sm:grid-cols-2 gap-3">
					<UFormField label="Tanggal dokumen" help="Ditulis setelah nama kota; kosongkan tanggalnya untuk ditulis tangan.">
						<UInput v-model="isian.tanggal" class="w-full" />
					</UFormField>
					<UFormField v-if="jenis === 'pengesahan'" label="Dasar (opsional)" help="Mis. Sesuai Permendikdasmen Nomor 8 Tahun 2026.">
						<UInput v-model="isian.dasar" class="w-full" />
					</UFormField>
				</div>

				<template v-if="jenis === 'pengesahan'">
					<p class="text-sm font-medium">
						Pengesah dari dinas
					</p>
					<div class="grid sm:grid-cols-2 gap-3">
						<UFormField label="Atas nama">
							<UInput v-model="isian.pengesah.atasNama" placeholder="An." class="w-full" />
						</UFormField>
						<UFormField label="Jabatan">
							<UInput v-model="isian.pengesah.jabatan" class="w-full" />
						</UFormField>
						<UFormField label="Instansi" help="Kosong = Kabupaten sesuai data sekolah.">
							<UInput v-model="isian.pengesah.instansi" class="w-full" />
						</UFormField>
						<UFormField label="Sebagai">
							<UInput v-model="isian.pengesah.sebagai" placeholder="Sekretaris," class="w-full" />
						</UFormField>
						<UFormField label="Nama">
							<UInput v-model="isian.pengesah.nama" class="w-full" />
						</UFormField>
						<UFormField label="Pangkat/golongan">
							<UInput v-model="isian.pengesah.pangkat" class="w-full" />
						</UFormField>
						<UFormField label="NIP">
							<UInput v-model="isian.pengesah.nip" class="w-full" />
						</UFormField>
					</div>
				</template>

				<template v-else>
					<p class="text-sm font-medium">
						Kode rekening
					</p>
					<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
						<UFormField label="Pegawai">
							<UInput v-model="isian.kodeK1.pegawai" class="w-full" />
						</UFormField>
						<UFormField label="Barang & jasa">
							<UInput v-model="isian.kodeK1.barangJasa" class="w-full" />
						</UFormField>
						<UFormField label="Modal">
							<UInput v-model="isian.kodeK1.modal" class="w-full" />
						</UFormField>
						<UFormField v-if="jenis === 'k1'" label="BOS Pusat">
							<UInput v-model="isian.kodeK1.bosPusat" placeholder="3.1" class="w-full" />
						</UFormField>
					</div>
					<div v-if="jenis === 'k1'" class="grid sm:grid-cols-2 gap-3">
						<UFormField label="Jumlah siswa penerima">
							<UInputNumber v-model="siswaPenerima" :min="0" class="w-full" />
						</UFormField>
						<UFormField label="Satuan biaya per siswa" :help="siswaPenerima && satuanBiaya && pagu && siswaPenerima * satuanBiaya !== pagu ? `Hasil ${rupiah(siswaPenerima * satuanBiaya)} berbeda dengan pagu ${rupiah(pagu)}.` : undefined">
							<UInputNumber v-model="satuanBiaya" :min="0" :step="1000" locale="id-ID" class="w-full" />
						</UFormField>
					</div>
				</template>

				<p class="text-sm text-muted tabular">
					Belanja {{ rupiah(jumlahSemester(rekap.total)) }} · Semester I {{ rupiah(rekap.total[0]) }} · Semester II {{ rupiah(rekap.total[1]) }}
				</p>
			</div>
		</template>
		<template #footer>
			<div class="flex w-full justify-end gap-2">
				<UButton color="neutral" variant="outline" @click="open = false">
					Batal
				</UButton>
				<UButton icon="i-lucide-printer" @click="cetak">
					Pratinjau cetak
				</UButton>
			</div>
		</template>
	</UModal>
</template>

<script lang="ts" setup>
	import RkasK1 from "~/components/Print/Laporan/RkasK1.vue";
	import RkasPengesahan from "~/components/Print/Laporan/RkasPengesahan.vue";
	import RkasRekapSemester from "~/components/Print/Laporan/RkasRekapSemester.vue";

	const props = defineProps<{
		items: Pick<DraftItem, "kodeRekening" | "volumeBulan" | "hargaSatuan">[]
		pagu: number | null
		siswa: number[] | null
		year: number
		fundLabel: string
		/** Nama dokumen di judul pratinjau, mis. nama draft. */
		nama: string
	}>();
	const open = defineModel<boolean>("open", { default: false });

	type Jenis = "pengesahan" | "rekap" | "k1";
	const jenis = ref<Jenis>("pengesahan");
	const jenisItems = [
		{ label: "Lembar Pengesahan", description: "Tanda tangan komite, kepala sekolah, bendahara, dan pengesah dinas", value: "pengesahan" },
		{ label: "Rekapitulasi RKAS per semester", description: "Belanja pegawai, barang dan jasa, modal (peralatan, aset tetap lainnya, gedung) per semester", value: "rekap" },
		{ label: "Formulir BOS K-1", description: "Penerimaan dan pengeluaran/belanja", value: "k1" }
	];

	const rekap = computed(() => rekapRkas(props.items));
	const isian = ref<IsianCetakRkas>(isianCetakBawaan(props.year));
	const siswaPenerima = ref<number | undefined>(undefined);
	const satuanBiaya = ref<number | undefined>(undefined);

	watch(open, async (o) => {
		if (!o) return;
		const simpanan = await api.settingsGet<Partial<IsianCetakRkas>>(SETTING_CETAK_RKAS).catch(() => null);
		isian.value = rapikanIsianCetak(simpanan, props.year);
		const n = props.siswa ? totalSiswa(props.siswa) : 0;
		siswaPenerima.value = n || undefined;
		satuanBiaya.value = n && props.pagu ? Math.round(props.pagu / n) : undefined;
	});

	const { open: bukaCetak } = usePrint();
	const cetak = () => {
		const isi = structuredClone(toRaw(isian.value));
		// Isian disimpan untuk cetak berikutnya; gagal simpan tidak menghalangi cetak.
		api.settingsSet(SETTING_CETAK_RKAS, isi).catch(() => null);
		const pagu = props.pagu || jumlahSemester(rekap.value.total);
		const dasar = { year: props.year, isian: isi };
		if (jenis.value === "pengesahan") {
			bukaCetak({ title: `Lembar Pengesahan RKAS ${props.nama}`, component: RkasPengesahan, props: { ...dasar, fundLabel: props.fundLabel, total: pagu } });
		} else if (jenis.value === "rekap") {
			bukaCetak({ title: `Rekap RKAS per Semester ${props.nama}`, component: RkasRekapSemester, props: { ...dasar, fundLabel: props.fundLabel, rekap: rekap.value, pagu } });
		} else {
			bukaCetak({ title: `Formulir BOS K-1 ${props.nama}`, component: RkasK1, landscape: true, props: { ...dasar, rekap: rekap.value, pagu, siswa: siswaPenerima.value ?? null, satuanBiaya: satuanBiaya.value ?? null } });
		}
		open.value = false;
	};
</script>
