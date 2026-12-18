<template>
	<LayoutPageShell title="Permohonan Rekening Koran" :picker="false">
		<template #actions>
			<UButton icon="i-lucide-printer" :disabled="!lengkap" @click="cetak">
				Cetak surat
			</UButton>
		</template>
		<div class="max-w-3xl space-y-4">
			<p class="text-sm text-muted">
				Surat ke bank untuk mencetak rekening koran. Isian selain tanggal diingat untuk permohonan berikutnya.
			</p>
			<UCard>
				<template #header>
					<p class="font-medium">
						Surat
					</p>
				</template>
				<div class="grid sm:grid-cols-2 gap-3">
					<UFormField label="Kota">
						<UInput v-model="form.kota" class="w-full" />
					</UFormField>
					<UFormField label="Tanggal surat" help="Yang dicetak hanya bulan dan tahun.">
						<InputTanggal v-model="form.tanggal" />
					</UFormField>
					<UFormField label="Kepada" class="sm:col-span-2">
						<UInput v-model="form.kepada" placeholder="Pimpinan Bank BJB KCP ..." class="w-full" />
					</UFormField>
				</div>
			</UCard>
			<UCard>
				<template #header>
					<p class="font-medium">
						Yang bertanda tangan
					</p>
				</template>
				<div class="grid sm:grid-cols-2 gap-3">
					<UFormField label="Nama">
						<UInput v-model="form.nama" class="w-full" />
					</UFormField>
					<UFormField label="Pekerjaan">
						<UInput v-model="form.pekerjaan" class="w-full" />
					</UFormField>
					<UFormField label="Alamat">
						<UInput v-model="form.alamat" class="w-full" />
					</UFormField>
					<UFormField label="No. HP">
						<UInput v-model="form.noHp" class="w-full font-mono" />
					</UFormField>
				</div>
			</UCard>
			<UCard>
				<template #header>
					<p class="font-medium">
						Rekening koran
					</p>
				</template>
				<div class="grid sm:grid-cols-2 gap-3">
					<UFormField label="Nama rekening">
						<UInput v-model="form.namaRekening" class="w-full" />
					</UFormField>
					<UFormField label="No. rekening">
						<UInput v-model="form.noRekening" class="w-full font-mono" />
					</UFormField>
					<UFormField label="Dari tanggal">
						<InputTanggal v-model="form.dari" />
					</UFormField>
					<UFormField label="Sampai tanggal" :error="form.dari > form.sampai ? 'Lebih awal dari tanggal mulai' : undefined">
						<InputTanggal v-model="form.sampai" />
					</UFormField>
					<UFormField label="Untuk keperluan" class="sm:col-span-2">
						<UInput v-model="form.keperluan" class="w-full" />
					</UFormField>
				</div>
			</UCard>
		</div>
	</LayoutPageShell>
</template>

<script lang="ts" setup>
	import type { RekeningKoranData } from "~/components/Print/Si/RekeningKoran.vue";
	import RekeningKoran from "~/components/Print/Si/RekeningKoran.vue";

	const KUNCI = "generator.rekening-koran";
	const { open } = usePrint();
	const { pengaturan, load: loadDoc } = useDocContext();
	const toast = useToast();

	const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
	const hariIni = new Date();
	const form = reactive<RekeningKoranData>({
		kota: "",
		tanggal: iso(hariIni),
		kepada: "",
		nama: "",
		alamat: "",
		pekerjaan: "Guru",
		noHp: "",
		namaRekening: "",
		noRekening: "",
		dari: iso(new Date(hariIni.getFullYear(), hariIni.getMonth(), 1)),
		sampai: iso(hariIni),
		keperluan: "Laporan BOS"
	});

	const lengkap = computed(() => !!(form.nama && form.namaRekening && form.noRekening && form.kepada && form.dari && form.sampai && form.dari <= form.sampai));

	onMounted(async () => {
		await loadDoc().catch(() => {});
		const p = pengaturan.value;
		const tersimpan = await api.settingsGet<Partial<RekeningKoranData>>(KUNCI).catch(() => null);
		// Isian pertama kali diambil dari Pengaturan (data tetap Generator SI & pejabat).
		Object.assign(form, {
			kota: p?.si.kota || p?.cetak.kota || "",
			kepada: p?.si.bankTujuan ? `Pimpinan ${p.si.bankTujuan}` : "",
			nama: p?.pejabat.bendahara ?? "",
			namaRekening: p?.si.namaRekening ?? "",
			noRekening: p?.si.noRekening ?? ""
		}, tersimpan ?? {}, { tanggal: form.tanggal, dari: form.dari, sampai: form.sampai });
	});

	const cetak = async () => {
		const { tanggal: _t, dari: _d, sampai: _s, ...ingat } = toRaw(form);
		await api.settingsSet(KUNCI, ingat).catch((err) => toast.add({ title: "Isian gagal diingat", description: errorMessage(err), color: "warning" }));
		open({ title: "Permohonan Rekening Koran", component: RekeningKoran, props: { data: { ...toRaw(form) } } });
	};
</script>
