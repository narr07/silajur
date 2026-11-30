<template>
	<LayoutPageShell title="Penganggaran RKAS">
		<div v-if="!connected" class="py-16 text-center text-muted">
			Hubungkan ARKAS terlebih dahulu.
		</div>
		<div v-else class="space-y-4">
			<!-- Toolbar: pilih draft & aksi. Dulu kolom kiri tetap; dipindah ke atas agar tabel selebar layar. -->
			<div class="flex flex-wrap items-center gap-2">
				<USelectMenu
					:model-value="selectedId ?? undefined"
					:items="draftOptions"
					value-key="value"
					icon="i-lucide-files"
					placeholder="Pilih draft"
					:search-input="drafts.length > 6 ? { placeholder: 'Cari draft...' } : false"
					class="w-80"
					@update:model-value="(v) => (selectedId = v ?? null)"
				/>
				<UButton icon="i-lucide-file-plus" color="neutral" variant="outline" @click="createOpen = true">
					Draft baru
				</UButton>
				<p class="text-xs text-muted flex items-center gap-1.5">
					<UIcon name="i-lucide-info" class="size-4 shrink-0" />
					Draft hanya disimpan di Lajur untuk simulasi; RKAS di ARKAS tidak berubah.
				</p>
				<div v-if="detail" class="ml-auto flex flex-wrap gap-2">
					<UButton color="neutral" variant="outline" icon="i-lucide-plus" @click="editItem(null)">
						Item
					</UButton>
					<UDropdownMenu :items="draftMenu">
						<UButton color="neutral" variant="outline" icon="i-lucide-ellipsis" aria-label="Aksi draft" />
					</UDropdownMenu>
				</div>
			</div>

			<UEmpty
				v-if="!drafts.length"
				icon="i-lucide-files"
				title="Belum ada draft untuk tahun ini"
				description="Salin RKAS dari ARKAS (tahun ini atau tahun sebelumnya) atau mulai dari kosong, lalu ubah item, harga, dan volumenya di sini."
				:actions="[{ label: 'Draft baru', icon: 'i-lucide-file-plus', onClick: () => { createOpen = true } }]"
			/>

			<div v-else-if="detail" class="space-y-4 min-w-0">
				<p class="text-sm text-muted flex flex-wrap items-center gap-2">
					<UBadge :color="jenisColor[detail.draft.jenis]" variant="subtle" size="sm">
						{{ jenisLabel[detail.draft.jenis] }}
					</UBadge>
					<span>{{ detail.fundName || `Sumber dana ${detail.draft.sumberDana}` }}</span>
					<span v-if="detail.parent">· dari "{{ detail.parent.nama }}"</span>
				</p>

				<div class="grid grid-cols-2 lg:grid-cols-3 gap-3">
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Total draft
						</p>
						<p class="text-lg font-semibold tabular">
							{{ rupiah(total) }}
						</p>
					</UCard>
					<UCard v-if="detail.parent" :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Total versi asal
						</p>
						<p class="text-lg font-semibold tabular">
							{{ rupiah(detail.parent.total) }}
						</p>
					</UCard>
					<UCard v-if="detail.parent" :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Selisih
						</p>
						<p class="text-lg font-semibold tabular" :class="selisih === 0 ? 'text-success' : 'text-warning'">
							{{ rupiah(selisih) }}
						</p>
						<p v-if="detail.draft.jenis === 'pergeseran' && selisih !== 0" class="text-xs text-warning">
							Pergeseran harus berjumlah sama dengan versi asal.
						</p>
					</UCard>
				</div>

				<UAlert
					v-if="pelanggaran.length && tab !== 'pemetaan'"
					color="warning"
					variant="subtle"
					icon="i-lucide-triangle-alert"
					:title="`${pelanggaran.length} aturan porsi anggaran belum terpenuhi`"
					:actions="[{ label: 'Lihat pemetaan', color: 'warning', variant: 'outline', size: 'xs', onClick: () => { tab = 'pemetaan' } }]"
				>
					<template #description>
						<ul class="space-y-0.5">
							<li v-for="p in pelanggaran" :key="p.id">
								<b>{{ p.nama }}</b>: {{ p.pesan }}
							</li>
						</ul>
					</template>
				</UAlert>

				<UTabs v-model="tab" :items="tabItems" :content="false" variant="link" />

				<RkasBandingSiplah v-if="tab === 'siplah'" :draft="detail.draft" :items="detail.items" @applied="onHargaDipakai" />

				<RkasPemetaan
					v-if="tab === 'pemetaan'"
					:draft="detail.draft"
					:items="detail.items"
					:kode-names="detail.kodeNames"
					:rekening-names="detail.rekeningNames"
					:hasil="hasilPemetaan"
					:kode-luar="kodeLuar"
					:matriks="cekMatriksDraft"
					@tambah="tambahDariMatriks"
				/>

				<UInput v-if="tab === 'item'" v-model="search" icon="i-lucide-search" placeholder="Cari item..." class="w-72" />

				<UTable
					v-if="tab === 'item'"
					:data="filteredItems"
					:columns="itemColumns"
					sticky
					empty="Belum ada item."
					class="max-h-[calc(100vh-26rem)] border border-default"
					:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
				>
					<template #kode-cell="{ row }">
						<p class="font-mono text-xs">
							{{ row.original.kodeKegiatan }}
						</p>
						<p class="font-mono text-xs text-muted">
							{{ row.original.kodeRekening }}
						</p>
					</template>
					<template #uraian-cell="{ row }">
						<p class="whitespace-normal">
							{{ row.original.uraian }}
						</p>
						<p class="text-xs text-muted whitespace-normal">
							{{ row.original.kodeKegiatan ? detail.kodeNames[row.original.kodeKegiatan] : "" }}
						</p>
					</template>
					<template #aksi-cell="{ row }">
						<UButton icon="i-lucide-pencil" size="xs" color="neutral" variant="ghost" aria-label="Ubah" @click="editItem(row.original)" />
						<UButton icon="i-lucide-trash-2" size="xs" color="error" variant="ghost" aria-label="Hapus" @click="deleteItem(row.original)" />
					</template>
				</UTable>
			</div>
			<p v-else class="py-16 text-center text-muted">
				Pilih draft RKAS.
			</p>
		</div>

		<!-- Draft baru -->
		<UModal v-model:open="createOpen" :title="`Draft baru RKAS ${year ?? ''}`" description="Draft Awal disalin dari RKAS di ARKAS, atau dimulai kosong. ARKAS tidak diubah.">
			<template #body>
				<div class="space-y-3">
					<UFormField label="Sumber dana">
						<USelect v-model="createForm.fund" :items="fundItems" class="w-full" />
					</UFormField>
					<UFormField label="Dasar draft" :help="dasarHelp">
						<USelect v-model="createForm.dasar" :items="dasarItems" class="w-full" />
					</UFormField>
					<UFormField label="Nama draft">
						<UInput v-model="createForm.nama" class="w-full" />
					</UFormField>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="createOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :loading="busy" @click="create">
						Buat draft
					</UButton>
				</div>
			</template>
		</UModal>

		<!-- Salin versi -->
		<UModal v-model:open="copyOpen" :title="`Buat versi ${copyForm.jenis === 'perubahan' ? 'Perubahan' : 'Pergeseran'}`">
			<template #body>
				<UFormField label="Nama versi">
					<UInput v-model="copyForm.nama" />
				</UFormField>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="copyOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-copy" :loading="busy" @click="copy">
						Buat
					</UButton>
				</div>
			</template>
		</UModal>

		<!-- Ubah item -->
		<UModal v-model:open="itemOpen" :title="itemForm.id ? 'Ubah item' : 'Tambah item'" :ui="{ content: 'max-w-3xl' }">
			<template #body>
				<div class="space-y-3">
					<div class="grid sm:grid-cols-2 gap-3">
						<UFormField label="Kode kegiatan">
							<USelectMenu
								:model-value="itemForm.kodeKegiatan ?? undefined"
								:items="opsiKodeKegiatan"
								value-key="value"
								:filter-fields="['label', 'description']"
								create-item
								placeholder="Cari kode atau nama kegiatan"
								class="w-full"
								:ui="{ content: 'min-w-[32rem]' }"
								@update:model-value="(v) => (itemForm.kodeKegiatan = v ? String(v) : null)"
								@create="(v: string) => (itemForm.kodeKegiatan = kodeKegiatanRapi(v))"
							/>
						</UFormField>
						<UFormField label="Kode rekening">
							<UInput :model-value="itemForm.kodeRekening ?? ''" placeholder="5.1.02.01.01.0024" @update:model-value="(v) => (itemForm.kodeRekening = String(v) || null)" />
						</UFormField>
						<UFormField label="Uraian" class="sm:col-span-2">
							<UInput v-model="itemForm.uraian" />
						</UFormField>
						<UFormField label="Satuan">
							<UInput :model-value="itemForm.satuan ?? ''" @update:model-value="(v) => (itemForm.satuan = String(v) || null)" />
						</UFormField>
						<UFormField label="Harga satuan">
							<UInputNumber v-model="itemForm.hargaSatuan" :min="0" locale="id-ID" :format-options="{ maximumFractionDigits: 0 }" />
						</UFormField>
					</div>
					<p class="text-sm font-medium">
						Volume per bulan
					</p>
					<div class="grid grid-cols-3 sm:grid-cols-6 gap-2">
						<UFormField v-for="(m, i) in BULAN" :key="m" :label="m.slice(0, 3)">
							<UInputNumber v-model="itemForm.volumeBulan[i]" :min="0" :step="1" size="sm" />
						</UFormField>
					</div>
					<p class="text-sm tabular">
						Jumlah: <b>{{ rupiah(jumlah(itemForm)) }}</b> ({{ volume(itemForm).toLocaleString("id-ID") }} × {{ angka(itemForm.hargaSatuan) }})
					</p>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="itemOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :loading="busy" @click="saveItem">
						Simpan
					</UButton>
				</div>
			</template>
		</UModal>
	</LayoutPageShell>
</template>

<script lang="ts" setup>
	import type { DropdownMenuItem, TableColumn } from "@nuxt/ui";
	import RkasTahunan from "~/components/Print/Laporan/RkasTahunan.vue";

	/** Kode kegiatan yang diketik tanpa titik penutup, mis. "05.02.03". */
	const POLA_KODE_ANGKA = /^\d+(?:\.\d+)*$/;

	const { connected, year, years, funds } = useArkas();
	const toast = useToast();
	const { xlsx } = useSaveFile();
	const { paket: paketAturan, porsi: porsiAturan, pastikanDimuat: muatAturan } = useAturanAnggaran();

	const drafts = ref<Draft[]>([]);
	const selectedId = ref<string | null>(null);
	const detail = ref<DraftDetail | null>(null);
	const busy = ref(false);
	const search = ref("");
	const tab = ref<"item" | "pemetaan" | "siplah">("item");

	// Pemetaan porsi anggaran (buku min. 10%, honor maks. 20%, dst.) dihitung dari item draft.
	onMounted(() => {
		muatAturan().catch(() => null);
	});
	const itemPorsiDraft = computed(() => (detail.value?.items ?? []).map(keItemPorsi));
	const hasilPemetaan = computed(() => {
		const d = detail.value;
		return d ? hitungPemetaan(porsiAturan.value, d.draft.sumberDana, itemPorsiDraft.value) : [];
	});
	const kodeLuar = computed(() => {
		const d = detail.value;
		return d ? cekKodePilihan(paketAturan.value, d.draft.sumberDana, itemPorsiDraft.value) : [];
	});
	const cekMatriksDraft = computed(() => {
		const d = detail.value;
		return d ? cekMatriks(paketAturan.value, { tahun: d.draft.tahun, sumberDana: d.draft.sumberDana }, itemPorsiDraft.value) : [];
	});
	const pelanggaran = computed(() => [
		...daftarPelanggaran(hasilPemetaan.value),
		...pelanggaranKode(kodeLuar.value),
		...pelanggaranMatriks(cekMatriksDraft.value)
	]);
	const tabItems = computed(() => [
		{ label: "Item draft", value: "item", icon: "i-lucide-list" },
		{ label: "Pemetaan anggaran", value: "pemetaan", icon: "i-lucide-chart-pie", badge: pelanggaran.value.length ? { label: String(pelanggaran.value.length), color: "warning" as const, variant: "subtle" as const } : undefined },
		{ label: "Bandingkan harga SIPLah", value: "siplah", icon: "i-lucide-scale" }
	]);

	/** Beri tahu lewat toast bila perubahan item membuat aturan porsi baru tidak terpenuhi. */
	const beriTahuPelanggaranBaru = (sebelum: Set<string>) => {
		const baru = pelanggaran.value.filter((p) => !sebelum.has(p.id));
		if (!baru.length) return;
		toast.add({
			title: "Porsi anggaran belum sesuai aturan",
			description: baru.map((p) => `${p.nama}: ${p.pesan}`).join("\n"),
			color: "warning",
			icon: "i-lucide-triangle-alert"
		});
	};

	const jenisLabel: Record<Draft["jenis"], string> = { awal: "Awal", perubahan: "Perubahan", pergeseran: "Pergeseran" };
	const jenisColor: Record<Draft["jenis"], "neutral" | "info" | "warning"> = { awal: "neutral", perubahan: "info", pergeseran: "warning" };
	const fundItems = computed(() => funds.value.map((f) => ({ label: f.name, value: f.id })));
	const draftOptions = computed(() => drafts.value.map((d) => ({
		label: d.nama,
		description: `${jenisLabel[d.jenis]} · ${d.itemCount} item · ${rupiah(d.total)}`,
		value: d.id
	})));

	const volume = (it: Pick<DraftItem, "volumeBulan">) => it.volumeBulan.reduce((a, b) => a + (b || 0), 0);
	const jumlah = (it: Pick<DraftItem, "volumeBulan" | "hargaSatuan">) => Math.round(volume(it) * it.hargaSatuan);
	const total = computed(() => (detail.value?.items ?? []).reduce((s, i) => s + jumlah(i), 0));
	const selisih = computed(() => total.value - (detail.value?.parent?.total ?? 0));

	const nominal = { th: "text-right", td: "text-right tabular whitespace-nowrap" };
	const itemColumns: TableColumn<DraftItem>[] = [
		{ id: "kode", header: "Kegiatan / Rekening" },
		{ accessorKey: "uraian", header: "Uraian", meta: { class: { td: "min-w-64" } } },
		{ id: "volume", header: "Volume", cell: ({ row }) => `${volume(row.original).toLocaleString("id-ID")} ${row.original.satuan ?? ""}`, meta: { class: nominal } },
		{ accessorKey: "hargaSatuan", header: "Harga", cell: ({ row }) => angka(row.original.hargaSatuan), meta: { class: nominal } },
		{ id: "jumlah", header: "Jumlah", cell: ({ row }) => angka(jumlah(row.original)), meta: { class: nominal } },
		{ id: "aksi", header: "", meta: { class: { th: "w-20", td: "whitespace-nowrap" } } }
	];

	const filteredItems = computed(() => {
		const q = search.value.trim().toLowerCase();
		const items = detail.value?.items ?? [];
		return q ? items.filter((i) => [i.uraian, i.kodeRekening, i.kodeKegiatan].some((v) => v?.toLowerCase().includes(q))) : items;
	});

	const loadList = async () => {
		if (!year.value) return;
		drafts.value = await api.rkasDraftList(year.value).catch(() => []);
		if (selectedId.value && !drafts.value.some((d) => d.id === selectedId.value)) selectedId.value = null;
		if (!selectedId.value && drafts.value.length) selectedId.value = drafts.value.at(-1)?.id ?? null;
	};
	const loadDetail = async () => {
		detail.value = selectedId.value ? await api.rkasDraftDetail(selectedId.value).catch(() => null) : null;
	};
	watch([year, connected], loadList, { immediate: true });
	watch(selectedId, loadDetail);

	const run = async (fn: () => Promise<unknown>, ok?: string) => {
		busy.value = true;
		try {
			await fn();
			if (ok) toast.add({ title: ok, color: "success" });
			return true;
		} catch (err) {
			toast.add({ title: "Gagal", description: errorMessage(err), color: "error" });
			return false;
		} finally {
			busy.value = false;
		}
	};

	// Draft baru
	const createOpen = ref(false);
	const KOSONG = "kosong";
	const createForm = reactive<{ fund: number, nama: string, dasar: string }>({ fund: 0, nama: "", dasar: "" });
	/** Tahun RKAS ARKAS yang bisa disalin: tahun draft dan tahun-tahun sebelumnya. */
	const dasarItems = computed(() => [
		...[...years.value].filter((y) => !year.value || y <= year.value).sort((a, b) => b - a).map((y) => ({ label: `Salin RKAS ${y} dari ARKAS`, value: String(y) })),
		{ label: "Mulai kosong", value: KOSONG }
	]);
	const dasarHelp = computed(() => {
		if (createForm.dasar === KOSONG) return "Item ditambah satu per satu lewat tombol Item.";
		if (year.value && createForm.dasar !== String(year.value)) return `Item, harga, dan volume RKAS ${createForm.dasar} disalin sebagai rencana ${year.value}.`;
		return "RKAS tahun ini harus sudah disahkan di ARKAS.";
	});
	watch(createOpen, (o) => {
		if (!o) return;
		const y = year.value;
		createForm.fund = funds.value.find((f) => POLA_REGULER.test(f.name))?.id ?? funds.value[0]?.id ?? 0;
		createForm.nama = `RKAS ${y ?? ""} Awal`;
		// Tahun depan biasanya belum punya RKAS yang disahkan: pakai RKAS tahun sebelumnya sebagai dasar.
		const lalu = y && y > new Date().getFullYear() && years.value.includes(y - 1) ? y - 1 : y;
		createForm.dasar = lalu ? String(lalu) : KOSONG;
	});
	const create = async () => {
		if (!year.value) return;
		const y = year.value;
		let id = "";
		if (await run(async () => {
			id = createForm.dasar === KOSONG
				? await api.rkasDraftEmpty(y, createForm.fund, createForm.nama)
				: await api.rkasDraftFromArkas(y, createForm.fund, createForm.nama, Number(createForm.dasar));
		}, "Draft dibuat")) {
			createOpen.value = false;
			await loadList();
			selectedId.value = id;
		}
	};

	// Salin versi
	const copyOpen = ref(false);
	const copyForm = reactive<{ jenis: "perubahan" | "pergeseran", nama: string }>({ jenis: "perubahan", nama: "" });
	const openCopy = (jenis: "perubahan" | "pergeseran") => {
		copyForm.jenis = jenis;
		copyForm.nama = `${jenis === "perubahan" ? "Perubahan" : "Pergeseran"} ${(drafts.value.filter((d) => d.jenis === jenis).length + 1)}`;
		copyOpen.value = true;
	};
	const copy = async () => {
		if (!selectedId.value) return;
		const source = selectedId.value;
		let id = "";
		if (await run(async () => {
			id = await api.rkasDraftCopy(source, copyForm.jenis, copyForm.nama);
		}, "Versi dibuat")) {
			copyOpen.value = false;
			await loadList();
			selectedId.value = id;
		}
	};

	// Item
	const itemOpen = ref(false);
	const emptyItem = (): DraftItem => ({ id: "", urutan: 0, kodeKegiatan: null, kodeRekening: null, uraian: "", satuan: null, hargaSatuan: 0, volumeBulan: Array.from<number>({ length: 12 }).fill(0), sumberIdRapbs: null });
	const itemForm = reactive<DraftItem>(emptyItem());
	/** Pilihan kode kegiatan: referensi nasional + daftar paket impor + kode ARKAS tahun draft. */
	const opsiKodeKegiatan = computed(() => {
		const opsi = kodeGabungan(paketAturan.value.filter((p) => p.aktif)).map((k) => {
			const pilihan = k.paket.filter((p) => p.wajib).map((p) => p.nama);
			return { label: k.kode, value: k.kode, description: `${pilihan.length ? `★ ${pilihan.join(", ")} · ` : ""}${k.uraian}` };
		});
		const ada = new Set(opsi.map((o) => o.value));
		for (const [kode, nama] of Object.entries(detail.value?.kodeNames ?? {})) {
			if (kode.split(".").filter(Boolean).length === 3 && !ada.has(kode)) {
				opsi.push({ label: kode, value: kode, description: `ARKAS · ${nama}` });
				ada.add(kode);
			}
		}
		const kini = itemForm.kodeKegiatan;
		if (kini && !ada.has(kini)) opsi.unshift({ label: kini, value: kini, description: "Isian sendiri" });
		return opsi.sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true }));
	});
	/** "05.02.03" → "05.02.03." supaya sama dengan format ARKAS. */
	const kodeKegiatanRapi = (v: string) => {
		const t = v.trim();
		return POLA_KODE_ANGKA.test(t) ? `${t}.` : t || null;
	};

	const editItem = (it: DraftItem | null) => {
		Object.assign(itemForm, it ? structuredClone(toRaw(it)) : emptyItem());
		itemOpen.value = true;
	};
	const saveItem = async () => {
		if (!selectedId.value) return;
		const id = selectedId.value;
		const item = { ...itemForm, volumeBulan: itemForm.volumeBulan.map((v) => Number(v) || 0) };
		const sebelum = new Set(pelanggaran.value.map((p) => p.id));
		if (await run(() => api.rkasDraftItemSave(id, item))) {
			itemOpen.value = false;
			await loadDetail();
			await loadList();
			beriTahuPelanggaranBaru(sebelum);
		}
	};
	/** Item dari matriks kegiatan kabupaten (tab Pemetaan): disimpan satu per satu lalu draft dimuat ulang. */
	const tambahDariMatriks = async (items: Omit<DraftItem, "id" | "urutan">[], selesai: () => void) => {
		const id = selectedId.value;
		if (!id) return selesai();
		try {
			for (const it of items) await api.rkasDraftItemSave(id, { ...it, id: "", urutan: 0 });
			toast.add({ title: `${items.length} item ditambahkan dari matriks`, description: "Lengkapi kode kegiatan, kode rekening, satuan, dan volumenya di tab Item draft.", color: "success" });
			await loadDetail();
			await loadList();
		} catch (err) {
			toast.add({ title: "Gagal menambah item", description: errorMessage(err), color: "error" });
		} finally {
			selesai();
		}
	};
	// Harga toko dipakai dari tab SIPLah: muat ulang total draft tanpa mengosongkan hasil perbandingan.
	const onHargaDipakai = async () => {
		await loadDetail();
		await loadList();
	};
	const deleteItem = async (it: DraftItem) => {
		if (!selectedId.value) return;
		const id = selectedId.value;
		const sebelum = new Set(pelanggaran.value.map((p) => p.id));
		await run(() => api.rkasDraftItemDelete(id, it.id));
		await loadDetail();
		await loadList();
		beriTahuPelanggaranBaru(sebelum);
	};

	const { open: openPrint } = usePrint();
	/** PDF draft memakai lembar RKAS yang sama dengan Kertas Kerja. */
	const printDraft = () => {
		const d = detail.value;
		if (!d) return;
		const items: RkasItem[] = d.items.map((it) => ({
			idRapbs: it.id,
			fundId: d.draft.sumberDana,
			fundName: d.fundName,
			kodeKegiatan: it.kodeKegiatan,
			kodeRekening: it.kodeRekening,
			uraian: it.uraian,
			satuan: it.satuan,
			volume: volume(it),
			hargaSatuan: it.hargaSatuan,
			jumlah: jumlah(it),
			bulan: it.volumeBulan.map((v) => Math.round((v || 0) * it.hargaSatuan)),
			volumeBulan: it.volumeBulan
		}));
		openPrint({
			title: `Draft RKAS ${d.draft.nama}`,
			landscape: true,
			component: RkasTahunan,
			props: {
				items,
				kodeNames: d.kodeNames,
				fundLabel: d.fundName,
				year: d.draft.tahun,
				funds: funds.value,
				judul: `Draft ${jenisLabel[d.draft.jenis]} - ${d.draft.nama}`
			}
		});
	};

	const exportDraft = () => {
		if (!detail.value) return;
		const { id, nama } = detail.value.draft;
		xlsx(`Draft_RKAS_${nama}`, (path) => api.rkasDraftExportXlsx(id, path));
	};

	const removeDraft = async () => {
		if (!selectedId.value) return;
		const id = selectedId.value;
		if (await run(() => api.rkasDraftDelete(id), "Draft dihapus")) {
			selectedId.value = null;
			await loadList();
		}
	};

	const draftMenu = computed<DropdownMenuItem[][]>(() => [
		[
			{ label: "Buat versi Perubahan", icon: "i-lucide-file-plus", onSelect: () => openCopy("perubahan") },
			{ label: "Buat versi Pergeseran", icon: "i-lucide-arrow-left-right", onSelect: () => openCopy("pergeseran") }
		],
		[
			{ label: "Export Excel", icon: "i-lucide-file-spreadsheet", onSelect: exportDraft },
			{ label: "Cetak PDF", icon: "i-lucide-printer", onSelect: printDraft }
		],
		[{ label: "Hapus draft", icon: "i-lucide-trash-2", color: "error", onSelect: removeDraft }]
	]);
</script>
