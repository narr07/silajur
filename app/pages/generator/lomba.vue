<template>
	<GeneratorKerangka :gen="gen" title="Generator Lomba & Jambore" label-saring="Hanya belanja lomba / jambore" judul-manual="Lomba manual">
		<template v-if="form">
			<UCard>
				<template #header>
					<p class="font-medium">
						Lomba
					</p>
				</template>
				<div class="grid sm:grid-cols-2 gap-3">
					<UFormField label="Nama lomba" class="sm:col-span-2">
						<div class="flex gap-2">
							<UInput v-model="form.namaLomba" class="flex-1" />
							<UDropdownMenu :items="JENIS_LOMBA.map((j) => ({ label: j.nama, onSelect: () => gantiLomba(j.nama) }))">
								<UButton color="neutral" variant="outline" icon="i-lucide-list" trailing-icon="i-lucide-chevron-down">
									Pilih
								</UButton>
							</UDropdownMenu>
						</div>
					</UFormField>
					<UFormField label="Tingkat">
						<USelect v-model="form.tingkat" :items="['Gugus', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Nasional']" class="w-full" />
					</UFormField>
					<UFormField label="Penyelenggara">
						<UInput v-model="form.penyelenggara" placeholder="Korwil Pendidikan Kecamatan ..." class="w-full" />
					</UFormField>
					<UFormField label="Tempat" class="sm:col-span-2">
						<UInput v-model="form.tempat" class="w-full" />
					</UFormField>
					<UFormField label="Tanggal mulai" :hint="hariDari(form.tanggalMulai)">
						<InputTanggal v-model="form.tanggalMulai" />
					</UFormField>
					<UFormField label="Tanggal selesai" :hint="hariDari(form.tanggalSelesai)">
						<InputTanggal v-model="form.tanggalSelesai" />
					</UFormField>
					<UFormField label="Nomor surat tugas">
						<UInput v-model="form.nomorSuratTugas" class="w-full" />
						<PenomoranAmbilNomor v-model:nomor="form.nomorSuratTugas" :sumber="`lomba:${selectedKey}:tugas`" urutan="surat-tugas" :perihal="`Surat Tugas ${form.namaLomba}`" :tgl-surat="form.tanggalSurat" class="mt-1.5" />
					</UFormField>
					<UFormField label="Tanggal surat" :hint="hariDari(form.tanggalSurat)">
						<InputTanggal v-model="form.tanggalSurat" />
					</UFormField>
				</div>
			</UCard>

			<UCard>
				<template #header>
					<p class="font-medium">
						Guru pendamping
					</p>
				</template>
				<p v-if="!guru.length" class="text-sm">
					Daftar guru masih kosong. Isi di menu Pengaturan.
				</p>
				<div v-else class="grid sm:grid-cols-2 gap-x-4 gap-y-2">
					<UCheckbox
						v-for="g in guru"
						:key="g.id"
						:model-value="form.pendamping.includes(g.id)"
						:label="g.nama"
						:description="peranGuru(g)"
						@update:model-value="(v) => setPendamping(g.id, !!v)"
					/>
				</div>
			</UCard>

			<UCard>
				<template #header>
					<p class="font-medium">
						Murid peserta
					</p>
				</template>
				<div class="space-y-2">
					<div v-for="(p, i) in form.peserta" :key="p.id" class="grid grid-cols-[1.5fr_4rem_1fr_1fr_auto] gap-2">
						<UInput v-model="p.nama" placeholder="Nama murid" :aria-label="`Nama peserta ${i + 1}`" />
						<UInput v-model="p.kelas" placeholder="Kelas" :aria-label="`Kelas peserta ${i + 1}`" />
						<UInput v-model="p.cabang" placeholder="Cabang / bidang" :aria-label="`Cabang peserta ${i + 1}`" />
						<UInput v-model="p.hasil" placeholder="Hasil, mis. Juara 2" :aria-label="`Hasil peserta ${i + 1}`" />
						<UButton color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Hapus peserta" :disabled="form.peserta.length === 1" @click="form.peserta.splice(i, 1)" />
					</div>
				</div>
				<UButton class="mt-3" size="sm" color="neutral" variant="outline" icon="i-lucide-plus" @click="form.peserta.push(pesertaBaru())">
					Tambah peserta
				</UButton>
			</UCard>

			<UCard>
				<template #header>
					<p class="font-medium">
						Laporan hasil lomba
					</p>
				</template>
				<UTextarea v-model="form.laporan" :rows="3" autoresize class="w-full" />
			</UCard>
		</template>
	</GeneratorKerangka>
</template>

<script lang="ts" setup>
	import Dokumen from "~/components/Print/Lomba/Dokumen.vue";
	import { generatorUntuk } from "~/utils/spj";

	const gen = useGeneratorKegiatan<LombaData, JenisDokumenLomba>({
		setting: settingLomba,
		cocok: (g, rek) => generatorUntuk(g, rek) === "lomba",
		pesanSimpan: "Dokumen lomba tersimpan",
		dokumen: DOKUMEN_LOMBA,
		bawaan: (g, ctx) => lombaBawaan(g, ctx.guru.map((x) => x.id)),
		rapikan: (d, ctx) => {
			const ids = new Set(ctx.guru.map((x) => x.id));
			return { ...d, pendamping: d.pendamping.filter((id) => ids.has(id)) };
		},
		ringkas: (d) => ({ judul: d.namaLomba, keterangan: `${tanggalId(d.tanggalMulai)} · ${d.peserta.filter((p) => p.nama.trim()).length} murid` }),
		cetak: (d, jenis, guru) => ({ title: d.namaLomba, component: Dokumen, props: { d, jenis, guru } })
	});
	const { form, guru, selectedKey } = gen;

	const setPendamping = (id: string, on: boolean) => {
		if (form.value) form.value.pendamping = guru.value.map((g) => g.id).filter((x) => (x === id ? on : form.value!.pendamping.includes(x)));
	};
	const gantiLomba = (nama: string) => {
		if (!form.value) return;
		if (form.value.laporan.trim() === laporanLomba(form.value.namaLomba)) form.value.laporan = laporanLomba(nama);
		form.value.namaLomba = nama;
	};
</script>
