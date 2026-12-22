<template>
	<GeneratorKerangka :gen="gen" title="Generator Ekstrakurikuler" label-saring="Hanya belanja ekskul / pembina / pramuka" judul-manual="Ekskul manual">
		<template v-if="form">
			<UCard>
				<template #header>
					<p class="font-medium">
						Kegiatan
					</p>
				</template>
				<div class="grid sm:grid-cols-2 gap-3">
					<UFormField label="Nama ekstrakurikuler">
						<div class="flex gap-2">
							<UInput v-model="form.namaEkskul" placeholder="Pramuka" class="flex-1" />
							<UDropdownMenu :items="JENIS_EKSKUL.map((j) => ({ label: j.nama, onSelect: () => gantiEkskul(j.nama) }))">
								<UButton color="neutral" variant="outline" icon="i-lucide-list" aria-label="Pilih jenis ekskul" />
							</UDropdownMenu>
						</div>
					</UFormField>
					<UFormField label="Tempat">
						<UInput v-model="form.tempat" class="w-full" />
					</UFormField>
					<UFormField label="Hari latihan">
						<USelect v-model="form.hariLatihan" :items="HARI.map((h, i) => ({ label: h, value: i }))" class="w-full" />
					</UFormField>
					<UFormField label="Jam latihan">
						<InputJam v-model="form.jamLatihan" />
					</UFormField>
					<UFormField label="Bulan kegiatan" hint="Pertemuan disusun dari hari latihan di bulan ini">
						<InputTanggal v-model="bulanAcuan" />
					</UFormField>
					<UFormField label="Baris daftar hadir murid">
						<UInputNumber v-model="form.barisMurid" :min="1" :max="60" />
					</UFormField>
				</div>
			</UCard>

			<UCard>
				<template #header>
					<p class="font-medium">
						Pembina
					</p>
				</template>
				<div class="space-y-2">
					<div v-for="(p, i) in form.pembina" :key="p.id" class="grid grid-cols-[1.5fr_1fr_auto_auto] gap-2">
						<UInput v-model="p.nama" placeholder="Nama pembina" :aria-label="`Nama pembina ${i + 1}`" />
						<UInput v-model="p.nip" placeholder="NIP (bila ada)" :aria-label="`NIP pembina ${i + 1}`" />
						<UDropdownMenu v-if="guru.length" :items="guru.map((x) => ({ label: x.nama, onSelect: () => Object.assign(p, { nama: x.nama, nip: x.nip }) }))">
							<UButton color="neutral" variant="outline" icon="i-lucide-users-round" aria-label="Pilih dari daftar guru" />
						</UDropdownMenu>
						<UButton color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Hapus pembina" :disabled="form.pembina.length === 1" @click="form.pembina.splice(i, 1)" />
					</div>
				</div>
				<UButton class="mt-3" size="sm" color="neutral" variant="outline" icon="i-lucide-plus" @click="form.pembina.push(pembinaBaru())">
					Tambah pembina
				</UButton>
			</UCard>

			<UCard>
				<template #header>
					<div class="flex items-center justify-between gap-2">
						<p class="font-medium">
							Pertemuan · {{ form.pertemuan.length }} kali
						</p>
						<UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-wand-sparkles" @click="susunUlang">
							Susun ulang dari hari latihan
						</UButton>
					</div>
				</template>
				<div class="space-y-2">
					<div v-for="(p, i) in form.pertemuan" :key="i" class="grid grid-cols-[10rem_1fr_auto] gap-2">
						<InputTanggal v-model="p.tanggal" />
						<UInput v-model="p.materi" placeholder="Materi" :aria-label="`Materi pertemuan ${i + 1}`" />
						<UButton color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Hapus pertemuan" @click="form.pertemuan.splice(i, 1)" />
					</div>
				</div>
				<UButton class="mt-3" size="sm" color="neutral" variant="outline" icon="i-lucide-plus" @click="form.pertemuan.push({ tanggal: form.pertemuan.at(-1)?.tanggal ?? bulanAcuan, materi: '' })">
					Tambah pertemuan
				</UButton>
			</UCard>

			<UCard>
				<template #header>
					<p class="font-medium">
						Laporan bulanan
					</p>
				</template>
				<UTextarea v-model="form.laporan" :rows="3" autoresize class="w-full" />
			</UCard>
		</template>
	</GeneratorKerangka>
</template>

<script lang="ts" setup>
	import Dokumen from "~/components/Print/Ekskul/Dokumen.vue";
	import { generatorUntuk } from "~/utils/spj";

	const gen = useGeneratorKegiatan<EkskulData, JenisDokumenEkskul>({
		setting: settingEkskul,
		cocok: (g, rek) => generatorUntuk(g, rek) === "ekskul",
		pesanSimpan: "Dokumen ekskul tersimpan",
		dokumen: DOKUMEN_EKSKUL,
		bawaan: (g) => ekskulBawaan(g),
		ringkas: (d) => ({ judul: d.namaEkskul, keterangan: `${bulanTahun(d)} · ${d.pertemuan.length} pertemuan` }),
		cetak: (d, jenis) => ({ title: `Ekskul ${d.namaEkskul} ${bulanTahun(d)}`, component: Dokumen, props: { d, jenis } })
	});
	const { form, guru } = gen;

	/** Tanggal acuan bulan kegiatan: pertemuan pertama, atau hari ini. */
	const bulanAcuan = ref(tanggalHariIni());
	watch(() => form.value?.pertemuan[0]?.tanggal, (t) => {
		if (t) bulanAcuan.value = t;
	}, { immediate: true });

	const susunUlang = () => {
		if (form.value) form.value.pertemuan = susunPertemuan(bulanAcuan.value, form.value.hariLatihan, form.value.namaEkskul);
	};
	const gantiEkskul = (nama: string) => {
		if (!form.value) return;
		const lama = laporanEkskul(form.value.namaEkskul);
		if (form.value.laporan.trim() === lama) form.value.laporan = laporanEkskul(nama);
		form.value.namaEkskul = nama;
		susunUlang();
	};
</script>
