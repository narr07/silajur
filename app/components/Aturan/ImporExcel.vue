<template>
	<UModal v-model:open="open" title="Impor aturan dari Excel" :description="data ? `Berkas: ${data.berkas}` : ''" :ui="{ content: 'max-w-3xl' }">
		<template #body>
			<div v-if="data" class="space-y-4">
				<div class="grid sm:grid-cols-4 gap-3">
					<UFormField label="Nama paket" class="sm:col-span-2">
						<UInput v-model="form.nama" class="w-full" />
					</UFormField>
					<UFormField label="Tingkat">
						<USelect v-model="form.tingkat" :items="tingkatItems" class="w-full" />
					</UFormField>
					<UFormField label="Tahun anggaran">
						<UInputNumber v-model="form.tahun" :min="2020" :max="2100" :format-options="{ useGrouping: false }" placeholder="Semua" class="w-full" />
					</UFormField>
				</div>

				<div class="space-y-2">
					<p class="text-sm font-medium">
						Lembar yang terbaca
					</p>
					<UCard v-for="(l, i) in data.lembar" :key="l.namaLembar" variant="subtle" :ui="{ body: 'p-3 sm:p-3 space-y-1' }">
						<UCheckbox v-model="pilih[i]" :label="`${l.namaLembar} · ${ringkas(l)}`" :description="l.judul" />
						<p v-if="l.jenis === 'kode' && samaDenganNasional(l.kode)" class="text-xs text-muted pl-6">
							Isinya sama dengan referensi kode kegiatan nasional yang sudah ada di aplikasi, jadi tidak perlu diimpor.
						</p>
						<USwitch
							v-if="l.jenis === 'kode' && pilih[i]"
							v-model="form.kodeWajib"
							size="sm"
							class="pl-6"
							label="Wajibkan kode kegiatan dari daftar ini"
							description="Item draft dengan kode di luar daftar akan diberi peringatan."
						/>
					</UCard>
					<p v-if="data.dilewati.length" class="text-xs text-muted">
						Lembar tidak dikenali (dilewati): {{ data.dilewati.join(", ") }}
					</p>
				</div>

				<UFormField v-if="adaLomba" label="Iuran lomba per siswa (opsional)" help="Target biaya lomba dari kecamatan per siswa, mis. Rp35.000. Dipakai untuk membandingkan total biaya lomba di draft.">
					<UInputNumber v-model="form.iuranLomba" :min="0" locale="id-ID" :format-options="{ maximumFractionDigits: 0 }" placeholder="Tidak ada" class="w-60" />
				</UFormField>

				<UFormField v-if="adaPorsiAtauKode" label="Berlaku untuk sumber dana" help="Kosong = semua sumber dana.">
					<USelectMenu v-model="form.sumberDana" :items="fundItems" value-key="value" multiple placeholder="Semua sumber dana" class="w-full" />
				</UFormField>
			</div>
		</template>
		<template #footer>
			<div class="flex w-full justify-end gap-2">
				<UButton color="neutral" variant="outline" @click="open = false">
					Batal
				</UButton>
				<UButton icon="i-lucide-check" :loading="sibuk" :disabled="!pilih.some(Boolean)" @click="impor">
					Impor
				</UButton>
			</div>
		</template>
	</UModal>
</template>

<script lang="ts" setup>
	const props = defineProps<{ data: ImporExcel | null }>();
	const emit = defineEmits<{ selesai: [id: string] }>();
	const AKHIRAN_SALINAN = /\s*\(\d+\)$/;
	const LEMBAR_PILIHAN = /pilihan|wajib/i;
	const open = defineModel<boolean>("open", { default: false });

	const toast = useToast();
	const { funds } = useArkas();
	const { sumberReguler, simpanPaket } = useAturanAnggaran();

	const tingkatItems: { label: string, value: TingkatPaket }[] = (["kabupaten", "provinsi", "lainnya"] as const).map((t) => ({ label: TINGKAT_LABEL[t], value: t }));
	const fundItems = computed(() => funds.value.map((f) => ({ label: f.name, value: f.id })));
	const sibuk = ref(false);
	const pilih = ref<boolean[]>([]);
	const form = reactive<{ nama: string, tingkat: TingkatPaket, tahun: number | null, kodeWajib: boolean, sumberDana: number[], iuranLomba: number | null }>({
		nama: "",
		tingkat: "kabupaten",
		tahun: null,
		kodeWajib: true,
		sumberDana: [],
		iuranLomba: null
	});

	const ringkas = (l: LembarImpor) => l.jenis === "kode"
		? `${l.kode.length} kode kegiatan`
		: l.jenis === "matriks"
			? `${l.baris.length} baris matriks kegiatan`
			: l.jenis === "lomba"
				? `${new Set(l.lomba.map((x) => x.kelompok)).size} kelompok, ${l.lomba.length} cabang lomba`
				: `${l.aturan.length} aturan porsi`;

	const adaPorsiAtauKode = computed(() => props.data?.lembar.some((l, i) => pilih.value[i] && (l.jenis === "kode" || l.jenis === "porsi")) ?? false);
	const adaLomba = computed(() => props.data?.lembar.some((l, i) => pilih.value[i] && l.jenis === "lomba") ?? false);

	watch(() => props.data, (d) => {
		if (!d) return;
		// Lembar kode yang sama dengan referensi nasional tidak dicentang; sisanya dicentang.
		// Lembar kode sama dengan nasional tidak dicentang; dari beberapa lembar lomba hanya yang pertama.
		const lombaPertama = d.lembar.findIndex((l) => l.jenis === "lomba");
		pilih.value = d.lembar.map((l, i) => !(l.jenis === "kode" && samaDenganNasional(l.kode)) && (l.jenis !== "lomba" || i === lombaPertama));
		form.iuranLomba = null;
		const judul = d.lembar.map((l) => l.judul);
		form.nama = d.berkas.replace(AKHIRAN_SALINAN, "").trim() || "Paket aturan";
		form.tingkat = "kabupaten";
		form.tahun = tahunDariTeks(d.berkas, ...judul, ...d.lembar.map((l) => l.namaLembar));
		form.kodeWajib = d.lembar.some((l, i) => pilih.value[i] && l.jenis === "kode" && LEMBAR_PILIHAN.test(l.namaLembar));
		form.sumberDana = [...sumberReguler.value];
	}, { immediate: true });

	const impor = async () => {
		const d = props.data;
		if (!d) return;
		const dipilih = d.lembar.filter((_, i) => pilih.value[i]);
		const kode = new Map<string, KodeKegiatanRef>();
		for (const l of dipilih) {
			if (l.jenis !== "kode") continue;
			for (const k of l.kode) {
				if (!kode.has(k.kode)) kode.set(k.kode, k);
			}
		}
		const paket = rapikanPaket({
			id: idBaru(),
			nama: form.nama,
			tingkat: form.tingkat,
			sumber: [d.berkas, ...dipilih.map((l) => l.namaLembar)].join(" · "),
			tahun: form.tahun,
			aktif: true,
			sumberDana: form.sumberDana,
			porsi: dipilih.flatMap((l) => (l.jenis === "porsi" ? porsiDariImpor(l.aturan, form.sumberDana) : [])),
			kodeKegiatan: [...kode.values()],
			kodeWajib: kode.size > 0 && form.kodeWajib,
			matriks: dipilih.flatMap((l) => (l.jenis === "matriks" ? l.baris : [])),
			// Beberapa lembar lomba: cabang yang sama (kelompok + nama) diambil sekali.
			lomba: dipilih.flatMap((l) => (l.jenis === "lomba" ? l.lomba : [])).filter((x, i, arr) => arr.findIndex((y) => y.kelompok === x.kelompok && y.nama === x.nama) === i),
			iuranLombaPerSiswa: form.iuranLomba,
			diimpor: new Date().toISOString()
		});
		if (!paket) return;
		sibuk.value = true;
		try {
			await simpanPaket(paket);
			toast.add({ title: `Paket "${paket.nama}" diimpor`, color: "success" });
			open.value = false;
			emit("selesai", paket.id);
		} catch (err) {
			toast.add({ title: "Gagal mengimpor", description: errorMessage(err), color: "error" });
		} finally {
			sibuk.value = false;
		}
	};
</script>
