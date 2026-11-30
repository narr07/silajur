<template>
	<LayoutPageShell title="Bandingkan Semua Toko">
		<template #actions>
			<USelect v-model="sourceMode" :items="sourceOptions" class="w-56" />
			<USelect
				v-if="sourceMode === 'draft'"
				v-model="draftId"
				:items="draftItems"
				placeholder="Pilih draft"
				icon="i-lucide-files"
				class="w-56"
			/>
			<UButton icon="i-lucide-refresh-cw" color="neutral" variant="outline" :loading="memuat" @click="muat">
				Bandingkan ulang
			</UButton>
			<UButton icon="i-lucide-file-spreadsheet" color="neutral" variant="outline" :disabled="!hasil" @click="eksporExcel">
				Export Excel
			</UButton>
			<UButton v-if="sourceMode === 'draft'" icon="i-lucide-badge-check" :disabled="!perubahanHarga.length" @click="terapkanOpen = true">
				Pakai harga termurah ke draft
			</UButton>
		</template>

		<UEmpty
			v-if="!connected"
			icon="i-lucide-plug-zap"
			title="ARKAS belum terhubung"
			description="Hubungkan ARKAS untuk membandingkan rencana belanja dengan toko SIPLah."
			:actions="[{ label: 'Hubungkan', icon: 'i-lucide-plug', to: '/setup' }]"
			class="py-16"
		/>

		<UEmpty
			v-else-if="!memuat && !tokoSiap.length"
			icon="i-lucide-store"
			title="Belum ada toko dengan produk tersimpan"
			description="Tambahkan toko dan sinkronkan produknya di menu Toko SIPLah, lalu kembali ke sini."
			:actions="[{ label: 'Buka Toko SIPLah', icon: 'i-lucide-store', to: '/penganggaran/siplah' }]"
			class="py-16"
		/>

		<div v-else class="space-y-4">
			<UTabs v-model="tab" :items="tabItems" :content="false" variant="link" />

			<UProgress v-if="tab === 'rkas' && memuat" :model-value="progres" :max="Math.max(1, tokoSiap.length)" status size="sm" />
			<p v-if="tab === 'rkas' && memuat" class="text-sm text-muted">
				Membandingkan {{ tokoProses || "..." }}
			</p>

			<!-- Cari produk di semua toko -->
			<template v-if="tab === 'produk'">
				<div class="flex flex-wrap items-end gap-2">
					<UFormField label="Toko">
						<USelectMenu
							v-model="tokoDipilih"
							:items="tokoItems"
							value-key="value"
							multiple
							size="sm"
							placeholder="Semua toko"
							icon="i-lucide-store"
							class="w-64"
						/>
					</UFormField>
				</div>
				<SiplahSaringProduk v-model="saringSemua" :jumlah="produkTampil.length" placeholder="Cari produk di semua toko..." />
				<div class="border border-default overflow-x-auto">
					<UTable
						:data="produkTampil"
						:columns="kolomProduk"
						:loading="memuatProduk"
						sticky
						empty="Tidak ada produk yang cocok dengan saringan."
						class="max-h-[calc(100vh-22rem)]"
						:ui="{ td: 'py-2 text-xs align-top', th: 'py-2.5 text-xs font-semibold' }"
					>
						<template #gambar-cell="{ row }">
							<div class="size-10 bg-neutral-500/10 shrink-0 overflow-hidden border border-default">
								<img v-if="row.original.gambar" :src="row.original.gambar" :alt="row.original.nama" class="size-full object-cover" loading="lazy">
								<UIcon v-else name="i-lucide-box" class="size-5 m-2.5 text-muted" />
							</div>
						</template>
						<template #nama-cell="{ row }">
							<div class="min-w-64 whitespace-normal">
								<p class="font-medium text-highlighted text-sm wrap-break-word">
									{{ row.original.nama }}
								</p>
								<ULink :to="urlProduk(row.original)" target="_blank" class="text-[11px] text-muted hover:underline">
									Lihat di situs toko
								</ULink>
							</div>
						</template>
						<template #tokoNama-cell="{ row }">
							<UBadge color="neutral" variant="outline" size="sm">
								{{ row.original.tokoNama }}
							</UBadge>
						</template>
						<template #harga-cell="{ row }">
							<div class="text-right tabular-nums">
								<p class="font-bold text-highlighted whitespace-nowrap">
									{{ labelHarga(row.original) }}
								</p>
								<UBadge v-if="row.original.kenaPajak" color="neutral" variant="subtle" size="xs">
									PPN
								</UBadge>
							</div>
						</template>
					</UTable>
				</div>
			</template>

			<template v-if="tab === 'rkas' && hasil">
				<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Item RKAS
						</p>
						<p class="text-lg font-semibold tabular">
							{{ hasil.ringkas.totalItem }}
						</p>
						<p class="text-xs text-muted">
							dibandingkan di {{ tokoSiap.length }} toko
						</p>
					</UCard>
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Ada di minimal satu toko
						</p>
						<p class="text-lg font-semibold tabular text-success">
							{{ hasil.ringkas.adaDiToko }} item
						</p>
						<p class="text-xs text-muted">
							{{ hasil.ringkas.tidakAdaDiToko }} item tidak ada di toko mana pun
						</p>
					</UCard>
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Total bila beli di toko termurah
						</p>
						<p class="text-lg font-semibold tabular">
							{{ rupiah(hasil.ringkas.totalTermurah) }}
						</p>
						<p class="text-xs text-muted">
							pagu item yang sama {{ rupiah(hasil.ringkas.paguCocok) }}
						</p>
					</UCard>
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							{{ hasil.ringkas.hemat >= 0 ? "Hemat dibanding pagu" : "Lebih mahal dari pagu" }}
						</p>
						<p class="text-lg font-semibold tabular" :class="hasil.ringkas.hemat >= 0 ? 'text-success' : 'text-error'">
							{{ rupiah(Math.abs(hasil.ringkas.hemat)) }}
						</p>
						<p class="text-xs text-muted">
							untuk {{ hasil.ringkas.adaDiToko }} item yang ada di toko
						</p>
					</UCard>
				</div>

				<div class="flex flex-wrap gap-2">
					<UBadge v-for="t in hasil.ringkas.perToko" :key="t.tokoId" color="neutral" variant="outline" size="lg">
						<span class="font-medium">{{ t.tokoNama }}</span>
						<span class="text-muted">· {{ t.cocok }} item ada · termurah di {{ t.termurah }} item</span>
					</UBadge>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<UInput v-model="cari" icon="i-lucide-search" size="sm" placeholder="Cari barang atau produk..." class="w-full sm:w-64" />
					<UButton
						v-for="f in filterItems"
						:key="f.value"
						size="xs"
						:color="filter === f.value ? 'primary' : 'neutral'"
						:variant="filter === f.value ? 'solid' : 'outline'"
						@click="filter = f.value"
					>
						{{ f.label }} ({{ f.jumlah }})
					</UButton>
				</div>

				<div class="border border-default overflow-x-auto">
					<UTable
						:data="barisTampil"
						:columns="kolom"
						sticky
						:empty="filter === 'ada' ? 'Belum ada item RKAS yang cocok dengan produk toko mana pun.' : 'Tidak ada item.'"
						class="max-h-[calc(100vh-24rem)]"
						:ui="{ td: 'py-2 text-xs align-top', th: 'py-2.5 text-xs font-semibold' }"
					>
						<template #no-cell="{ row }">
							<span class="text-muted tabular-nums">{{ row.index + 1 }}</span>
						</template>
						<template #namaRkas-cell="{ row }">
							<div class="w-60 whitespace-normal">
								<p class="font-medium text-highlighted text-sm line-clamp-2 wrap-break-word" :title="row.original.namaRkas">
									{{ row.original.namaRkas }}
								</p>
								<p class="text-[11px] text-muted">
									{{ row.original.volume.toLocaleString("id-ID") }} {{ row.original.satuan ?? "" }}
									<span v-if="row.original.kodeRekening" class="font-mono"> · {{ row.original.kodeRekening }}</span>
								</p>
							</div>
						</template>
						<template #hargaRkas-cell="{ row }">
							<p class="text-right tabular-nums font-medium">
								Rp {{ angka(row.original.hargaRkas) }}
							</p>
						</template>
						<template v-for="t in tokoSiap" :key="t.id" #[`toko-${t.id}-cell`]="{ row }">
							<div v-if="row.original.toko[t.id]" class="w-44 whitespace-normal">
								<p class="tabular-nums font-semibold" :class="row.original.termurah?.tokoId === t.id ? 'text-success' : 'text-highlighted'">
									{{ labelHarga(row.original.toko[t.id]!.produk) }}
									<UBadge v-if="row.original.termurah?.tokoId === t.id && Object.keys(row.original.toko).length > 1" color="success" variant="subtle" size="xs" class="ml-1">
										Termurah
									</UBadge>
								</p>
								<p class="text-[11px] text-muted line-clamp-2 wrap-break-word" :title="row.original.toko[t.id]!.produk.nama">
									{{ row.original.toko[t.id]!.produk.nama }}
								</p>
							</div>
							<span v-else class="text-muted">-</span>
						</template>
						<template #hemat-cell="{ row }">
							<p v-if="row.original.termurah" class="text-right tabular-nums font-medium" :class="row.original.hemat >= 0 ? 'text-success' : 'text-error'">
								{{ row.original.hemat >= 0 ? "" : "+" }}Rp {{ angka(Math.abs(row.original.hemat)) }}
							</p>
							<p v-else class="text-right text-muted">
								-
							</p>
						</template>
					</UTable>
				</div>
				<p class="text-xs text-muted">
					Produk yang dicocokkan sama dengan di menu Toko SIPLah; ganti produk yang kurang tepat di sana per toko, lalu klik Bandingkan ulang.
				</p>
			</template>
		</div>

		<UModal v-model:open="terapkanOpen" title="Pakai harga termurah ke draft?" :ui="{ content: 'max-w-3xl' }">
			<template #body>
				<p class="text-sm mb-3">
					Harga satuan {{ perubahanHarga.length }} item di draft diganti dengan harga toko termurah. Volume per bulan tidak berubah. Draft hanya disimpan di Lajur; ARKAS tidak berubah.
				</p>
				<UTable
					:data="perubahanHarga"
					:columns="kolomPerubahan"
					sticky
					class="max-h-[50vh] border border-default"
					:ui="{ td: 'py-1.5 text-xs', th: 'py-2 text-xs' }"
				/>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="terapkanOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :loading="menerapkan" @click="terapkan">
						Perbarui {{ perubahanHarga.length }} harga
					</UButton>
				</div>
			</template>
		</UModal>
	</LayoutPageShell>
</template>

<script lang="ts" setup>
	import type { TableColumn } from "@nuxt/ui";

	const { connected, year } = useArkas();
	const toast = useToast();

	const tab = ref<"rkas" | "produk">("rkas");
	const tabItems = [
		{ label: "Bandingkan item RKAS", value: "rkas", icon: "i-lucide-columns-3" },
		{ label: "Cari produk di semua toko", value: "produk", icon: "i-lucide-package-search" }
	];

	const sourceMode = ref<SiplahSourceMode>("rkas");
	const sourceOptions = [
		{ label: "Kertas Kerja RKAS (tahun ini)", value: "rkas" },
		{ label: "Draft RKAS (Penganggaran)", value: "draft" },
		{ label: "Katalog Standar Harga", value: "standar_harga" }
	];

	// Draft RKAS sebagai sumber: harga termurah bisa langsung dipakai ke item draft.
	const drafts = ref<Draft[]>([]);
	const draftId = ref<string | undefined>(undefined);
	const draftItems = computed(() => drafts.value.map((d) => ({ label: d.nama, value: d.id, description: `${d.itemCount} item` })));
	const muatDraft = async () => {
		drafts.value = year.value ? await api.rkasDraftList(year.value).catch(() => []) : [];
		if (!drafts.value.some((d) => d.id === draftId.value)) draftId.value = drafts.value.at(-1)?.id;
	};
	watch([year, sourceMode], () => {
		if (sourceMode.value === "draft") muatDraft();
	}, { immediate: true });

	const tokoList = ref<SiplahToko[]>([]);
	/** Hanya toko yang sudah punya produk tersinkron yang bisa dibandingkan. */
	const tokoSiap = computed(() => tokoList.value.filter((t) => t.totalProduk > 0));
	const hasil = ref<ReturnType<typeof gabungSemuaToko> | null>(null);
	const memuat = ref(false);
	const progres = ref(0);
	const tokoProses = ref("");

	// ---- Cari produk di semua toko ----
	type ProdukToko = SiplahProduk & { tokoNama: string };
	const semuaProduk = ref<ProdukToko[]>([]);
	const memuatProduk = ref(false);
	const tokoDipilih = ref<number[]>([]);
	const saringSemua = ref<SaringProduk>(saringanKosong("murah"));
	const tokoItems = computed(() => tokoSiap.value.map((t) => ({ label: t.nama, value: t.id, description: `${t.totalProduk} produk` })));

	const muatProduk = async () => {
		memuatProduk.value = true;
		try {
			if (!tokoList.value.length) tokoList.value = await api.siplahTokoList();
			const per = await Promise.all(tokoSiap.value.map(async (t) =>
				(await api.siplahProdukList(t.id)).map((p): ProdukToko => ({ ...p, tokoNama: t.nama }))));
			semuaProduk.value = per.flat();
		} catch (err) {
			toast.add({ title: "Gagal memuat produk toko", description: errorMessage(err), color: "error" });
		} finally {
			memuatProduk.value = false;
		}
	};
	// Dimuat saat tab dibuka pertama kali; "Bandingkan ulang" juga memuat ulang produk.
	watch(tab, (t) => {
		if (t === "produk" && !semuaProduk.value.length) muatProduk();
	});

	const produkTampil = computed(() => {
		const pilih = new Set(tokoDipilih.value);
		const daftar = pilih.size ? semuaProduk.value.filter((p) => pilih.has(p.tokoId)) : semuaProduk.value;
		return saringProduk([...daftar], saringSemua.value);
	});
	const kolomProduk: TableColumn<ProdukToko>[] = [
		{ accessorKey: "gambar", header: "Foto", meta: { class: { td: "w-12" } } },
		{ accessorKey: "nama", header: "Nama produk" },
		{ accessorKey: "tokoNama", header: "Toko" },
		{ accessorKey: "harga", header: "Harga", meta: { class: { th: "text-right" } } },
		{ accessorKey: "stok", header: "Stok", meta: { class: { th: "text-right", td: "text-right tabular-nums text-muted" } } },
		{ accessorKey: "terjual", header: "Terjual", meta: { class: { th: "text-right", td: "text-right tabular-nums text-muted" } } }
	];

	const muat = async () => {
		if (!connected.value || !year.value) return;
		const y = year.value;
		const mode = sourceMode.value;
		if (mode === "draft" && !draftId.value) {
			hasil.value = null;
			return;
		}
		memuat.value = true;
		progres.value = 0;
		try {
			tokoList.value = await api.siplahTokoList();
			const laporan: SiplahMatchReport[] = [];
			// Satu per satu: pencocokan memakai database yang sama, dan progres jadi jelas.
			for (const t of tokoSiap.value) {
				tokoProses.value = t.nama;
				// Draft: semua item dibandingkan (belum ada realisasi); kertas kerja: hanya yang belum dibelanjakan.
				laporan.push(await api.siplahMatchPrices(y, t.id, mode, null, null, mode === "draft" ? false : null, mode === "draft" ? draftId.value : null));
				progres.value++;
			}
			hasil.value = laporan.length ? gabungSemuaToko(laporan) : null;
			if (semuaProduk.value.length) await muatProduk();
		} catch (err) {
			toast.add({ title: "Perbandingan gagal", description: errorMessage(err), color: "error" });
		} finally {
			memuat.value = false;
			tokoProses.value = "";
		}
	};
	watch([connected, year, sourceMode, draftId], muat, { immediate: true });

	// Filter: bawaan hanya item yang ada di minimal satu toko.
	const filter = ref<"ada" | "tidak" | "semua">("ada");
	const cari = ref("");
	const filterItems = computed(() => {
		const r = hasil.value?.ringkas;
		return [
			{ label: "Ada di toko", value: "ada" as const, jumlah: r?.adaDiToko ?? 0 },
			{ label: "Tidak ada di toko mana pun", value: "tidak" as const, jumlah: r?.tidakAdaDiToko ?? 0 },
			{ label: "Semua item RKAS", value: "semua" as const, jumlah: r?.totalItem ?? 0 }
		];
	});
	const barisTampil = computed(() => {
		let list = hasil.value?.baris ?? [];
		if (filter.value === "ada") list = list.filter((b) => b.termurah);
		else if (filter.value === "tidak") list = list.filter((b) => !b.termurah);
		const q = cari.value.trim().toLowerCase();
		if (q) {
			list = list.filter((b) => b.namaRkas.toLowerCase().includes(q)
				|| (b.kodeRekening ?? "").includes(q)
				|| Object.values(b.toko).some((h) => h.produk.nama.toLowerCase().includes(q)));
		}
		return list;
	});

	const kolom = computed<TableColumn<BarisSemuaToko>[]>(() => [
		{ id: "no", header: "No" },
		{ accessorKey: "namaRkas", header: "Uraian Belanja RKAS" },
		{ accessorKey: "hargaRkas", header: "Harga RKAS", meta: { class: { th: "text-right" } } },
		...tokoSiap.value.map((t): TableColumn<BarisSemuaToko> => ({ id: `toko-${t.id}`, header: t.nama })),
		{ id: "hemat", header: "Hemat (termurah)", meta: { class: { th: "text-right" } } }
	]);
	// ---- Export Excel (bukti pembanding penyedia) ----
	const { xlsx } = useSaveFile();
	const labelSumber = computed(() => (sourceMode.value === "draft"
		? `Draft RKAS: ${drafts.value.find((d) => d.id === draftId.value)?.nama ?? "-"}`
		: sourceOptions.find((o) => o.value === sourceMode.value)?.label ?? ""));
	const eksporExcel = () => {
		const h = hasil.value;
		if (!h || !year.value) return;
		const tabel = tabelSemuaToko(barisTampil.value, tokoSiap.value, h.ringkas, { judul: "PERBANDINGAN HARGA PENYEDIA SIPLAH", sumber: labelSumber.value, tahun: year.value });
		xlsx(`Perbandingan_Toko_SIPLah_${year.value}`, (path) => api.exportTabelXlsx(path, tabel));
	};

	// ---- Pakai harga termurah ke draft ----
	const terapkanOpen = ref(false);
	const menerapkan = ref(false);
	/** Item draft yang harganya berubah bila memakai harga toko termurah. */
	const perubahanHarga = computed(() => (sourceMode.value === "draft" ? hasil.value?.baris ?? [] : [])
		.filter((b) => b.termurah && hargaBanding(b.termurah.produk) !== b.hargaRkas)
		.map((b) => ({ id: b.sourceId, nama: b.namaRkas, lama: b.hargaRkas, baru: hargaBanding(b.termurah!.produk), toko: b.termurah!.tokoNama })));
	const terapkan = async () => {
		const id = draftId.value;
		if (!id) return;
		menerapkan.value = true;
		try {
			const detail = await api.rkasDraftDetail(id);
			let n = 0;
			for (const p of perubahanHarga.value) {
				const item = detail.items.find((i) => i.id === p.id);
				if (!item) continue;
				await api.rkasDraftItemSave(id, { ...item, hargaSatuan: p.baru });
				n++;
			}
			toast.add({ title: `${n} harga item draft diperbarui`, description: "Harga satuan memakai toko termurah; volume per bulan tidak berubah.", color: "success" });
			terapkanOpen.value = false;
			await muat();
		} catch (err) {
			toast.add({ title: "Gagal memperbarui harga draft", description: errorMessage(err), color: "error" });
		} finally {
			menerapkan.value = false;
		}
	};

	const kolomPerubahan: TableColumn<{ nama: string, lama: number, baru: number, toko: string }>[] = [
		{ accessorKey: "nama", header: "Item draft", meta: { class: { td: "whitespace-normal min-w-56" } } },
		{ accessorKey: "lama", header: "Harga lama", cell: ({ row }) => rupiah(row.original.lama), meta: { class: { th: "text-right", td: "text-right tabular-nums" } } },
		{ accessorKey: "baru", header: "Harga baru", cell: ({ row }) => rupiah(row.original.baru), meta: { class: { th: "text-right", td: "text-right tabular-nums font-medium" } } },
		{ accessorKey: "toko", header: "Toko" }
	];
</script>
