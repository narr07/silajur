<template>
	<LayoutPageShell title="Laporan Bulanan Dinas" :picker="false">
		<div v-if="!connected" class="py-16 text-center text-muted">
			Hubungkan ARKAS terlebih dahulu.
		</div>
		<div v-else class="space-y-4">
			<div class="flex flex-wrap items-center gap-2">
				<USelect :model-value="year ?? undefined" :items="yearItems" class="w-32" @update:model-value="(v) => v && setYear(Number(v))" />
				<USelect v-model="month" :items="monthItems" icon="i-lucide-calendar-days" class="w-44" />
				<UButton color="neutral" variant="ghost" icon="i-lucide-refresh-cw" :loading="loading" @click="load">
					Muat ulang
				</UButton>
			</div>
			<p class="text-sm text-muted">
				Isian website Laporan Bulanan BOSP SD, dihitung dari BKU ARKAS bulan {{ BULAN[month - 1] }}. Klik angka untuk menyalin, lalu tempel (Ctrl+V) di kotak yang sama di website.
			</p>
			<UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-triangle-alert" :title="error" />

			<template v-if="r">
				<UAlert
					v-if="r.modalLain"
					color="warning"
					variant="subtle"
					icon="i-lucide-circle-alert"
					:title="`Ada belanja modal di luar 5.2.02/5.2.05 sebesar ${rupiah(r.modalLain)}`"
					description="Website hanya punya kotak Peralatan dan Mesin serta Aset Tetap Lainnya. Angka ini tidak dimasukkan ke kotak mana pun."
				/>

				<UCard>
					<template #header>
						<p class="font-medium">
							Saldo awal &amp; penerimaan dana
						</p>
						<p class="text-xs text-muted">
							Diisi otomatis oleh website. Cocokkan saja; bila beda, cek BKU atau tanyakan ke dinas.
						</p>
					</template>
					<div class="grid sm:grid-cols-4 gap-3 text-sm">
						<div v-for="it in infoDana" :key="it.label">
							<p class="text-muted text-xs">
								{{ it.label }}
							</p>
							<p class="tabular font-medium">
								{{ angka(it.nilai) }}
							</p>
						</div>
					</div>
				</UCard>

				<div class="grid lg:grid-cols-2 gap-4">
					<UCard v-for="blok in realisasi" :key="blok.judul">
						<template #header>
							<p class="font-medium">
								{{ blok.judul }}
							</p>
						</template>
						<div class="space-y-2">
							<UFormField v-for="f in blok.isian" :key="f.label" :label="f.label">
								<LaporanSalinNilai :nilai="f.nilai" :label="f.label" class="w-full" />
							</UFormField>
						</div>
					</UCard>
				</div>

				<UCard>
					<template #header>
						<p class="font-medium">
							Pungutan dan Potongan Pajak
						</p>
						<p class="text-xs text-muted">
							Nominal dari buku pajak (termasuk pajak manual). NTPN tidak tercatat di ARKAS: salin dari bukti setor.
						</p>
					</template>
					<UTable :data="r.pajak" :columns="pajakColumns" class="border border-default" :ui="{ td: 'py-1.5 text-sm', th: 'py-2 text-xs' }">
						<template #pungut-cell="{ row }">
							<LaporanSalinNilai :nilai="row.original.pungut" :label="`${row.original.label} dipungut`" size="xs" class="w-36" />
						</template>
						<template #setor-cell="{ row }">
							<LaporanSalinNilai :nilai="row.original.setor" :label="`${row.original.label} disetor`" size="xs" class="w-36" />
						</template>
					</UTable>
				</UCard>

				<UCard>
					<template #header>
						<p class="font-medium">
							Saldo
						</p>
					</template>
					<div class="grid sm:grid-cols-2 gap-4">
						<UFormField label="Saldo Bank" help="Saldo bank akhir bulan menurut BKU. Samakan dengan rekening koran bila berbeda.">
							<LaporanSalinNilai :nilai="r.saldoBank" label="Saldo Bank" class="w-full" />
						</UFormField>
						<UFormField label="Saldo Tunai (cek)" help="Website menghitung Saldo Tunai sendiri. Harus sama dengan angka ini, tidak boleh minus.">
							<p class="tabular font-medium py-1.5">
								{{ angka(r.saldoTunai) }}
							</p>
						</UFormField>
					</div>
				</UCard>

				<UCard>
					<template #header>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<p class="font-medium">
								Uraian Barang Belanja Modal (5.2.02 &amp; 5.2.05)
							</p>
							<div class="flex flex-wrap gap-1">
								<UBadge v-for="c in cekModal" :key="c.label" :color="c.cocok ? 'success' : 'warning'" variant="subtle">
									{{ c.label }}: {{ angka(c.rincian) }} / {{ angka(c.realisasi) }}
								</UBadge>
							</div>
						</div>
						<p class="text-xs text-muted">
							Tambah satu per satu di website: pilih Sumber Dana, Jenis, dan Kode Barang, lalu salin uraian, volume, satuan, dan harga.
						</p>
					</template>
					<UTable :data="r.modal" :columns="modalColumns" empty="Tidak ada belanja modal bulan ini." class="border border-default" :ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }">
						<template #jenis-cell="{ row }">
							<p>{{ row.original.jenis }}</p>
							<UBadge :color="row.original.sumber === 'BOSP Kinerja' ? 'secondary' : 'primary'" variant="subtle" size="sm">
								{{ row.original.sumber }}
							</UBadge>
						</template>
						<template #kodeBarang-cell="{ row }">
							<template v-if="row.original.kodeBarang">
								<p class="font-mono text-xs">
									{{ row.original.kodeBarang }}
								</p>
								<p class="text-xs text-muted whitespace-normal">
									{{ KODE_BARANG[row.original.kodeBarang] }}
								</p>
							</template>
							<UBadge v-else color="warning" variant="subtle" size="sm">
								Pilih manual
							</UBadge>
							<p class="font-mono text-[11px] text-dimmed">
								{{ row.original.kodeRekening }}
							</p>
						</template>
						<template #uraian-cell="{ row }">
							<LaporanSalinNilai :nilai="row.original.uraian" label="Uraian" size="xs" class="w-64 max-w-full" />
							<p v-if="row.original.noBukti" class="text-xs text-muted mt-1">
								Bukti {{ row.original.noBukti }}
							</p>
						</template>
						<template #volume-cell="{ row }">
							<div class="space-y-1">
								<LaporanSalinNilai :nilai="formatVolume(row.original.volume)" label="Volume" size="xs" class="w-20" />
								<LaporanSalinNilai :nilai="row.original.satuan" label="Satuan" size="xs" class="w-20" />
							</div>
						</template>
						<template #hargaSatuan-cell="{ row }">
							<LaporanSalinNilai :nilai="row.original.hargaSatuan" label="Harga satuan" size="xs" class="w-32" />
							<UTooltip v-if="row.original.disesuaikan" text="Volume × harga di BKU tidak sama dengan jumlah belanja, jadi harga disesuaikan agar diterima website.">
								<UBadge color="warning" variant="subtle" size="sm" class="mt-1">
									Disesuaikan
								</UBadge>
							</UTooltip>
						</template>
					</UTable>
				</UCard>
			</template>
		</div>
	</LayoutPageShell>
</template>

<script lang="ts" setup>
	import type { TableColumn } from "@nuxt/ui";

	const { connected, year, years, setYear } = useArkas();

	const month = ref(new Date().getMonth() + 1);
	const monthItems = BULAN.map((label, i) => ({ label, value: i + 1 }));
	const yearItems = computed(() => years.value.map((y) => ({ label: `TA ${y}`, value: y })));
	const r = ref<RekapDinas | null>(null);
	const error = ref("");
	const loading = ref(false);

	const load = async () => {
		if (!connected.value || !year.value) return;
		loading.value = true;
		error.value = "";
		try {
			const [funds, umum, pajak] = await Promise.all([
				api.periodSummaryByFund(year.value, month.value, month.value),
				api.book({ kind: "umum", year: year.value, month: month.value }),
				api.book({ kind: "pajak", year: year.value, month: month.value })
			]);
			r.value = rekapDinas(funds, umum.lines, pajak.lines);
		} catch (err) {
			r.value = null;
			error.value = errorMessage(err);
		} finally {
			loading.value = false;
		}
	};
	watch([month, year, connected], load, { immediate: true });

	const infoDana = computed(() => {
		const x = r.value;
		if (!x) return [];
		return [
			{ label: "Saldo Awal", nilai: x.saldoAwal },
			{ label: "Penerimaan BOS Reguler", nilai: x.penerimaanReguler },
			{ label: "Penerimaan BOS Kinerja", nilai: x.penerimaanKinerja },
			{ label: "Jumlah", nilai: x.saldoAwal + x.penerimaanReguler + x.penerimaanKinerja }
		];
	});

	const isian = (x: RealisasiDinas) => [
		{ label: "Belanja Barang dan Jasa", nilai: x.bj },
		{ label: "Belanja Modal Peralatan dan Mesin", nilai: x.pm },
		{ label: "Belanja Modal Aset Tetap Lainnya", nilai: x.at }
	];
	const realisasi = computed(() => {
		const x = r.value;
		if (!x) return [];
		const k = x.kinerja;
		return [
			{ judul: "Realisasi BOSP Reguler", isian: isian(x.reguler) },
			...(k.bj + k.pm + k.at > 0 || x.penerimaanKinerja > 0 ? [{ judul: "Realisasi BOSP Kinerja", isian: isian(k) }] : [])
		];
	});

	// Website menolak simpan bila total rincian per sumber & jenis ≠ realisasi.
	const cekModal = computed(() => {
		const x = r.value;
		if (!x) return [];
		const sum = (sumber: string, jenis: string) => x.modal.filter((m) => m.sumber === sumber && m.jenis === jenis).reduce((a, m) => a + m.jumlah, 0);
		return [
			{ label: "Reguler 5.2.02", realisasi: x.reguler.pm, rincian: sum("BOSP Reguler", JENIS_MODAL.pm) },
			{ label: "Reguler 5.2.05", realisasi: x.reguler.at, rincian: sum("BOSP Reguler", JENIS_MODAL.at) },
			{ label: "Kinerja 5.2.02", realisasi: x.kinerja.pm, rincian: sum("BOSP Kinerja", JENIS_MODAL.pm) },
			{ label: "Kinerja 5.2.05", realisasi: x.kinerja.at, rincian: sum("BOSP Kinerja", JENIS_MODAL.at) }
		].filter((c) => c.realisasi || c.rincian).map((c) => ({ ...c, cocok: c.realisasi === c.rincian }));
	});

	const nominal = { th: "text-right", td: "text-right" };
	const pajakColumns: TableColumn<PajakDinas>[] = [
		{ accessorKey: "label", header: "Jenis pajak" },
		{ accessorKey: "pungut", header: "Dipungut", meta: { class: nominal } },
		{ accessorKey: "setor", header: "Disetor", meta: { class: nominal } }
	];
	const modalColumns: TableColumn<ModalDinas>[] = [
		{ accessorKey: "tanggal", header: "Tanggal", cell: ({ row }) => tanggalId(row.original.tanggal), meta: { class: { td: "whitespace-nowrap tabular" } } },
		{ accessorKey: "jenis", header: "Jenis / sumber" },
		{ accessorKey: "kodeBarang", header: "Kode barang" },
		{ accessorKey: "uraian", header: "Uraian" },
		{ accessorKey: "volume", header: "Volume / satuan" },
		{ accessorKey: "hargaSatuan", header: "Harga satuan" },
		{ accessorKey: "jumlah", header: "Jumlah", cell: ({ row }) => angka(row.original.jumlah), meta: { class: { th: "text-right", td: "text-right tabular" } } }
	];
</script>
