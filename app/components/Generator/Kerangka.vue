<template>
	<LayoutPageShell :title="title">
		<template #actions>
			<UButton color="neutral" variant="outline" icon="i-lucide-save" :loading="saving" :disabled="!form" @click="save()">
				Simpan
			</UButton>
			<UButton icon="i-lucide-printer" :disabled="!bisaCetak" @click="print">
				Pratinjau & cetak
			</UButton>
		</template>

		<div v-if="!connected" class="py-16 text-center text-muted">
			Hubungkan ARKAS terlebih dahulu.
		</div>

		<div v-else class="grid lg:grid-cols-[22rem_1fr] gap-4">
			<div class="space-y-4">
				<GeneratorDaftarManual :judul="judulManual" :items="itemManual" :selected-key="selectedKey" @buat="buatBaru" @buka="bukaLagi" />
				<GeneratorDaftarBelanja
					v-model:month="month"
					v-model:search="search"
					v-model:hanya="hanyaCocok"
					:groups="filtered"
					:selected-key="selectedKey"
					:tersimpan="saved"
					:loading="loading"
					:error="error"
					:label-saring="labelSaring"
					@pick="pick"
				/>
			</div>

			<div v-if="form && (selected || manual)" class="space-y-4 max-w-4xl pb-12">
				<GeneratorInfoBelanja v-if="selected" :g="selected" :nama-kegiatan="namaKegiatanArkas" />
				<div class="flex items-center justify-between gap-2">
					<UBadge v-if="manual" color="neutral" variant="subtle">
						{{ tersimpanSekarang ? "Isian manual" : "Isian manual · belum disimpan" }}
					</UBadge>
					<span v-else />
					<UButton v-if="manual" size="xs" color="error" variant="ghost" icon="i-lucide-trash-2" :disabled="!tersimpanSekarang" @click="konfirmasiHapus = true">
						Hapus isian ini
					</UButton>
					<UButton v-else size="xs" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" @click="reset">
						Isi ulang dari ARKAS
					</UButton>
				</div>

				<slot :form="form" />

				<UCard>
					<template #header>
						<p class="font-medium">
							Dokumen yang dicetak
						</p>
					</template>
					<div class="flex flex-wrap gap-x-6 gap-y-2">
						<UCheckbox
							v-for="d in dokumen"
							:key="d.value"
							:model-value="jenis.includes(d.value)"
							:label="d.label"
							@update:model-value="(v) => toggleJenis(d.value, !!v)"
						/>
					</div>
				</UCard>
			</div>
			<div v-else class="py-16 text-center text-muted">
				Pilih belanja di sebelah kiri, atau klik <strong>Buat manual</strong> bila belanjanya tidak ada di BKU.
			</div>
		</div>

		<UModal v-model:open="konfirmasiHapus" title="Hapus isian manual?">
			<template #body>
				<p class="text-sm">
					Isian ini akan dihapus dari Lajur. Dokumen yang sudah dicetak tidak terpengaruh.
				</p>
			</template>
			<template #footer>
				<div class="flex justify-end gap-2 w-full">
					<UButton color="neutral" variant="ghost" @click="konfirmasiHapus = false">
						Batal
					</UButton>
					<UButton color="error" icon="i-lucide-trash-2" @click="hapusManual">
						Hapus
					</UButton>
				</div>
			</template>
		</UModal>
	</LayoutPageShell>
</template>

<script lang="ts" setup generic="T, J extends string">
	/** Kerangka halaman generator kegiatan; isi form khusus lewat slot bawaan. */
	const props = defineProps<{
		title: string
		labelSaring: string
		judulManual: string
		gen: ReturnType<typeof useGeneratorKegiatan<T, J>>
	}>();

	const {
		connected,
		saving,
		form,
		save,
		bisaCetak,
		print,
		itemManual,
		selectedKey,
		buatBaru,
		bukaLagi,
		month,
		search,
		hanyaCocok,
		filtered,
		saved,
		loading,
		error,
		pick,
		selected,
		manual,
		namaKegiatanArkas,
		tersimpanSekarang,
		konfirmasiHapus,
		hapusManual,
		reset,
		dokumen,
		jenis,
		toggleJenis
	} = props.gen;
</script>
