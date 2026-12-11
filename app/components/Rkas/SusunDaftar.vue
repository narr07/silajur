<template>
	<UTable
		:data="items"
		:columns="kolom"
		:empty="empty"
		class="border border-default max-h-96"
		sticky
		:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
	>
		<template #uraian-cell="{ row }">
			<p class="whitespace-normal">
				{{ row.original.uraian }}
			</p>
			<p class="text-xs text-muted font-mono">
				{{ [row.original.kodeKegiatan, row.original.kodeRekening].filter(Boolean).join(" · ") || "kode belum diisi" }}
			</p>
		</template>
		<template #aksi-cell="{ row }">
			<UButton icon="i-lucide-pencil" size="xs" color="neutral" variant="ghost" aria-label="Ubah item" @click="emit('edit', row.original)" />
		</template>
	</UTable>
</template>

<script lang="ts" setup>
	import type { TableColumn } from "@nuxt/ui";

	defineProps<{
		items: DraftItem[]
		empty?: string
	}>();
	const emit = defineEmits<{ edit: [item: DraftItem] }>();

	const nominal = { th: "text-right", td: "text-right tabular whitespace-nowrap" };
	const bulanDipakai = (it: DraftItem) => {
		const b = it.volumeBulan.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
		if (!b.length) return "-";
		if (b.length === 12) return "Jan–Des";
		return b.length > 3 ? `${b.length} bulan` : b.map((i) => BULAN[i]?.slice(0, 3)).join(", ");
	};
	const kolom: TableColumn<DraftItem>[] = [
		{ accessorKey: "uraian", header: "Uraian", meta: { class: { td: "min-w-64" } } },
		{ id: "bulan", header: "Bulan", cell: ({ row }) => bulanDipakai(row.original), meta: { class: { td: "whitespace-nowrap text-muted" } } },
		...TAHAP_BOSP.map((t): TableColumn<DraftItem> => ({
			id: t.label,
			header: t.label,
			cell: ({ row }) => angka(jumlahRentang(row.original, t.dari, t.sampai)),
			meta: { class: nominal }
		})),
		{ id: "jumlah", header: "Jumlah", cell: ({ row }) => angka(jumlahItem(row.original)), meta: { class: nominal } },
		{ id: "aksi", header: "", meta: { class: { th: "w-10" } } }
	];
</script>
