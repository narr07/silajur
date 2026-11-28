<template>
	<LayoutPageShell title="Cetak SPTJM">
		<template #actions>
			<UButton icon="i-lucide-printer" :disabled="!summary" @click="print">
				Cetak SPTJM
			</UButton>
		</template>
		<div v-if="!connected" class="py-16 text-center text-muted">
			Hubungkan ARKAS terlebih dahulu.
		</div>
		<div v-else class="space-y-4">
			<LaporanPeriodPicker v-model="range" :modes="['semester', 'bulan', 'triwulan', 'tahun']" initial="semester" />
			<UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-triangle-alert" :title="error" />

			<UCard>
				<div class="grid gap-4 sm:grid-cols-2">
					<UFormField label="Nomor SPTJM" help="Kosongkan bila ingin ditulis tangan. Tersimpan per periode dan sumber dana.">
						<UInput v-model="nomor" :disabled="!siap" placeholder="mis. 900/12/SDN1/2026" class="w-full font-mono" />
						<PenomoranAmbilNomor
							v-model:nomor="nomor"
							:sumber="`sptjm:${year}:${kunciPeriode}`"
							:perihal="`SPTJM ${fundLabel} ${periodLabel}`"
							:tgl-surat="tglSurat"
							tujuan="Dinas Pendidikan"
							class="mt-1.5"
						/>
					</UFormField>
					<UFormField label="Nomor/Tanggal DPA SKPD" help="Berlaku untuk semua SPTJM tahun anggaran ini. Kosongkan bila ingin ditulis tangan.">
						<UInput v-model="isian.dpa" :disabled="!siap" class="w-full" />
					</UFormField>
				</div>
			</UCard>

			<p class="text-sm text-muted">
				Surat Pernyataan Tanggung Jawab Mutlak · {{ fundLabel }} · {{ periodLabel }}
			</p>
			<LaporanSummaryView v-if="summary" :s="summary" />
		</div>
	</LayoutPageShell>
</template>

<script lang="ts" setup>
	import Sptjm from "~/components/Print/Laporan/Sptjm.vue";

	/** Isian SPTJM per tahun anggaran: DPA satu untuk setahun, nomor per periode + sumber dana. */
	interface IsianSptjm {
		dpa: string
		nomor: Record<string, string>
	}

	const { connected, year, range, summary, error, fundLabel, periodLabel } = usePeriodSummary();
	const { fund } = useArkas();
	const { open } = usePrint();
	const toast = useToast();

	const isian = ref<IsianSptjm>({ dpa: "", nomor: {} });
	const siap = ref(false);
	const kunciSetting = computed(() => `laporan.sptjm.${year.value}`);
	const kunciPeriode = computed(() => `${fund.value || "semua"}:${range.value.start}-${range.value.end}`);
	const nomor = computed({
		get: () => isian.value.nomor[kunciPeriode.value] ?? "",
		set: (v: string) => {
			isian.value.nomor[kunciPeriode.value] = v;
		}
	});
	/** Tanggal surat = akhir periode, sama dengan tanggal tanda tangan di cetakan. */
	const tglSurat = computed(() => (year.value ? akhirBulan(year.value, range.value.end) : ""));

	const muat = async () => {
		siap.value = false;
		if (!year.value) return;
		const tersimpan = await api.settingsGet<IsianSptjm>(kunciSetting.value).catch(() => null);
		isian.value = { dpa: tersimpan?.dpa ?? "", nomor: { ...tersimpan?.nomor } };
		// Tunggu watcher isian lewat dulu supaya memuat tidak ikut menyimpan.
		await nextTick();
		siap.value = true;
	};
	watch(year, muat, { immediate: true });

	const simpan = useDebounceFn(async () => {
		try {
			await api.settingsSet(kunciSetting.value, toRaw(isian.value));
		} catch (err) {
			toast.add({ title: "Isian SPTJM gagal disimpan", description: errorMessage(err), color: "error" });
		}
	}, 600);
	watch(isian, () => {
		if (siap.value) simpan();
	}, { deep: true });

	const print = () => {
		if (!summary.value) return;
		open({
			title: "SPTJM",
			component: Sptjm,
			props: { s: summary.value, fundLabel: fundLabel.value, periodLabel: periodLabel.value, nomor: nomor.value, dpa: isian.value.dpa }
		});
	};
</script>
