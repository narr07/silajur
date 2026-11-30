<template>
	<div class="flex min-h-0 flex-1 flex-col gap-3 max-w-6xl">
		<div>
			<UInput
				v-model="cari"
				icon="i-lucide-search"
				size="lg"
				placeholder="Cari kode kegiatan, komponen, atau uraian"
				aria-label="Cari kode kegiatan"
				class="w-full"
			/>
			<p class="text-xs text-muted mt-1.5">
				Referensi kode kegiatan nasional ditambah daftar dari paket aturan yang diimpor (menu Aturan Anggaran). Contoh: buku, honor, 05.02., literasi.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<UBadge color="neutral" variant="subtle">
				{{ hasil.length }} kode
			</UBadge>
			<UCheckbox v-if="adaPilihan" v-model="hanyaPilihan" label="Hanya kode di daftar pilihan" />
		</div>
		<UTable
			:data="hasil"
			:columns="kolom"
			sticky
			empty="Tidak ada kode yang cocok."
			class="min-h-60 flex-1 border border-default"
			:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
		>
			<template #kode-cell="{ row }">
				<UButton
					size="xs"
					color="neutral"
					variant="ghost"
					:icon="disalin === row.original.kode ? 'i-lucide-check' : 'i-lucide-copy'"
					class="font-mono"
					:aria-label="`Salin kode ${row.original.kode}`"
					title="Salin kode kegiatan"
					@click="salin(row.original.kode)"
				>
					{{ row.original.kode }}
				</UButton>
			</template>
			<template #uraian-cell="{ row }">
				<p class="whitespace-normal">
					{{ row.original.uraian }}
				</p>
				<p class="text-xs text-muted whitespace-normal">
					{{ row.original.program }} · {{ row.original.subProgram }}
				</p>
			</template>
			<template #paket-cell="{ row }">
				<div class="flex flex-wrap gap-1">
					<UBadge
						v-for="p in row.original.paket.filter((x) => x.tingkat !== 'nasional')"
						:key="p.id"
						:color="p.wajib ? 'info' : 'neutral'"
						variant="soft"
						size="sm"
						:icon="p.wajib ? 'i-lucide-star' : undefined"
					>
						{{ p.nama }}
					</UBadge>
				</div>
			</template>
		</UTable>
	</div>
</template>

<script lang="ts" setup>
	import type { TableColumn } from "@nuxt/ui";

	const toast = useToast();
	const { copy } = useClipboard();
	const { paket, pastikanDimuat } = useAturanAnggaran();
	onMounted(() => {
		pastikanDimuat().catch(() => null);
	});

	const cari = ref("");
	const hanyaPilihan = ref(false);
	const disalin = ref("");

	const semua = computed(() => kodeGabungan(paket.value));
	const adaPilihan = computed(() => semua.value.some((k) => k.paket.some((p) => p.wajib)));
	const hasil = computed(() => {
		const q = cari.value.trim().toLowerCase();
		return semua.value.filter((k) =>
			(!hanyaPilihan.value || k.paket.some((p) => p.wajib))
			&& (!q || [k.kode, k.uraian, k.subProgram, k.program].some((v) => v.toLowerCase().includes(q))));
	});

	const kolom: TableColumn<KodeGabungan>[] = [
		{ accessorKey: "kode", header: "Kode", meta: { class: { td: "w-32" } } },
		{ accessorKey: "uraian", header: "Uraian" },
		{ id: "paket", header: "Daftar pilihan", meta: { class: { td: "w-56" } } }
	];

	const salin = async (kode: string) => {
		await copy(kode);
		disalin.value = kode;
		toast.add({ title: "Kode kegiatan disalin", description: kode, color: "success" });
	};
</script>
