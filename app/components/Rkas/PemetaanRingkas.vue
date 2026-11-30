<template>
	<UCard v-if="perDana.length" :ui="{ body: 'p-3 sm:p-3 space-y-3' }">
		<div class="flex flex-wrap items-center gap-2">
			<UIcon name="i-lucide-chart-pie" class="size-4 text-muted" />
			<p class="text-sm font-medium">
				Pemetaan anggaran RKAS
			</p>
			<UBadge :color="jumlahMasalah ? 'warning' : 'success'" variant="subtle" size="sm">
				{{ jumlahMasalah ? `${jumlahMasalah} aturan belum terpenuhi` : "Sesuai aturan" }}
			</UBadge>
			<UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-scale" to="/penganggaran/aturan" class="ml-auto">
				Kelola aturan
			</UButton>
		</div>
		<div v-for="d in perDana" :key="d.fundId" class="space-y-2">
			<p v-if="perDana.length > 1" class="text-xs font-medium text-muted">
				{{ d.nama }} · {{ rupiah(d.total) }}
			</p>
			<div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
				<div v-for="h in d.hasil" :key="h.id" class="space-y-1">
					<p class="text-sm flex flex-wrap items-center gap-1.5">
						<span class="font-medium">{{ h.nama }}</span>
						<span class="text-xs text-muted">{{ h.jenis === "min" ? "min." : "maks." }} {{ persenTeks(h.persen) }}</span>
						<UBadge :color="h.status === 'aman' ? 'success' : 'warning'" variant="subtle" size="xs">
							{{ h.status === "aman" ? "Sesuai" : h.status === "kurang" ? `Kurang ${rupiah(h.selisih)}` : `Lebih ${rupiah(h.selisih)}` }}
						</UBadge>
					</p>
					<RkasBarisPorsi :h="h" kecil />
				</div>
				<p v-for="k in d.kodeLuar" :key="k.paketId" class="text-sm text-warning">
					{{ k.item.length }} item memakai kode kegiatan di luar daftar pilihan {{ k.paketNama }}.
				</p>
			</div>
		</div>
	</UCard>
</template>

<script lang="ts" setup>
	/** Cek aturan porsi (buku min. 10%, dst.) pada RKAS ARKAS yang sudah disahkan, per sumber dana. Hanya baca. */
	const props = defineProps<{ items: RkasItem[] }>();

	const { funds } = useArkas();
	const { paket, porsi, pastikanDimuat } = useAturanAnggaran();
	onMounted(() => {
		pastikanDimuat().catch(() => null);
	});

	const perDana = computed(() => {
		const grup = new Map<number, ItemPorsi[]>();
		for (const it of props.items) {
			const daftar = grup.get(it.fundId) ?? [];
			daftar.push({ id: it.idRapbs, kodeKegiatan: it.kodeKegiatan, kodeRekening: it.kodeRekening, uraian: it.uraian, jumlah: it.jumlah });
			grup.set(it.fundId, daftar);
		}
		return Array.from(grup.entries(), ([fundId, items]) => ({
			fundId,
			nama: funds.value.find((f) => f.id === fundId)?.name ?? `Sumber dana ${fundId}`,
			total: items.reduce((s, i) => s + i.jumlah, 0),
			hasil: hitungPemetaan(porsi.value, fundId, items),
			kodeLuar: cekKodePilihan(paket.value, fundId, items)
		}))
			.filter((d) => d.hasil.length || d.kodeLuar.length);
	});
	const jumlahMasalah = computed(() => perDana.value.reduce((s, d) => s + d.hasil.filter((h) => h.status !== "aman").length + d.kodeLuar.length, 0));
</script>
