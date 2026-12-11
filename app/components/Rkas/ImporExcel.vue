<template>
	<UModal
		v-model:open="open"
		title="Impor RKAS dari Excel"
		:description="data ? `Berkas: ${data.berkas}. File Excel tidak diubah; hasilnya menjadi draft baru di Lajur.` : ''"
		:ui="{ content: 'max-w-6xl' }"
	>
		<template #body>
			<div v-if="data && lembar" class="space-y-4">
				<div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
					<UFormField label="Lembar">
						<USelect v-model="namaLembar" :items="lembarItems" class="w-full" />
					</UFormField>
					<UFormField label="Sumber dana">
						<USelect v-model="form.fund" :items="fundItems" class="w-full" />
					</UFormField>
					<UFormField label="Nama draft" class="lg:col-span-2">
						<UInput v-model="form.nama" class="w-full" />
					</UFormField>
				</div>

				<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
					<USwitch v-model="form.lewatiKosong" label="Lewati item bervolume 0" :description="`${jumlahKosong} item tanpa volume (daftar cadangan)`" />
					<p class="text-xs text-muted">
						Kolom bulan dibaca sebagai <b>{{ kolomBulanLabel[lembar.kolomBulan] }}</b>.
						<template v-if="tanpaHarga">
							{{ tanpaHarga }} baris tanpa harga satuan tidak ikut.
						</template>
					</p>
					<p v-if="data.siswa" class="text-xs text-muted flex items-center gap-1.5">
						<UIcon name="i-lucide-users" class="size-4 shrink-0" />
						Siswa kelas 1–6: {{ data.siswa.join(", ") }} (total {{ totalSiswa(data.siswa) }}).
						<template v-if="berumus">
							{{ berumus }} item volumenya mengikuti jumlah siswa dan ikut berubah bila data siswa diubah.
						</template>
					</p>
				</div>

				<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Item diimpor
						</p>
						<p class="text-lg font-semibold tabular">
							{{ diimpor.length.toLocaleString("id-ID") }}
						</p>
					</UCard>
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Total
						</p>
						<p class="text-lg font-semibold tabular">
							{{ rupiah(total) }}
						</p>
					</UCard>
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Kegiatan belum berkode
						</p>
						<p class="text-lg font-semibold tabular" :class="kegiatanKosong ? 'text-warning' : 'text-success'">
							{{ kegiatanKosong }} dari {{ barisKegiatan.length }}
						</p>
					</UCard>
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Rekening belum berkode
						</p>
						<p class="text-lg font-semibold tabular" :class="rekeningKosong ? 'text-warning' : 'text-success'">
							{{ rekeningKosong }} dari {{ barisRekening.length }}
						</p>
					</UCard>
				</div>

				<UAlert
					v-if="kegiatanKosong || rekeningKosong"
					color="warning"
					variant="subtle"
					icon="i-lucide-triangle-alert"
					title="Ada kode yang belum terisi"
					description="Pilih kodenya di tab Kegiatan dan Rekening; satu pilihan berlaku untuk semua item di kelompok itu. Yang dibiarkan kosong tetap diimpor dan bisa dilengkapi nanti di tab Item draft."
				/>

				<UTabs v-model="tab" :items="tabItems" :content="false" variant="link" />

				<UTable
					v-if="tab === 'kegiatan'"
					:data="barisKegiatan"
					:columns="kolomKelompok"
					sticky
					class="max-h-[50vh] border border-default"
					:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
				>
					<template #nama-cell="{ row }">
						<p class="whitespace-normal">
							{{ row.original.nama }}
						</p>
						<p v-if="row.original.induk" class="text-xs text-muted whitespace-normal">
							{{ row.original.induk }}
						</p>
					</template>
					<template #kode-cell="{ row }">
						<div class="flex items-center gap-2">
							<USelectMenu
								:model-value="row.original.kode ?? undefined"
								:items="opsiKegiatan"
								value-key="value"
								:filter-fields="['label', 'description']"
								placeholder="Pilih kode kegiatan"
								class="w-64"
								:ui="{ content: 'min-w-[32rem]' }"
								@update:model-value="(v) => setKegiatan(row.original.nama, v ? String(v) : null)"
							/>
							<UBadge :color="asalWarna[row.original.asal]" variant="subtle" size="sm">
								{{ asalLabel[row.original.asal] }}
							</UBadge>
						</div>
						<p v-if="row.original.kode" class="text-xs text-muted whitespace-normal mt-0.5">
							{{ namaKegiatan(row.original.kode) }}
						</p>
					</template>
				</UTable>

				<UTable
					v-if="tab === 'rekening'"
					:data="barisRekening"
					:columns="kolomKelompok"
					sticky
					class="max-h-[50vh] border border-default"
					:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
				>
					<template #nama-cell="{ row }">
						<p class="whitespace-normal">
							{{ row.original.nama }}
						</p>
					</template>
					<template #kode-cell="{ row }">
						<div class="flex items-center gap-2">
							<USelectMenu
								:model-value="row.original.kode ?? undefined"
								:items="opsiRekening"
								value-key="value"
								:filter-fields="['label', 'description']"
								placeholder="Pilih kode rekening"
								class="w-64"
								:ui="{ content: 'min-w-[36rem]' }"
								@update:model-value="(v) => setRekening(row.original.nama, v ? String(v) : null)"
							/>
							<UBadge :color="asalWarna[row.original.asal]" variant="subtle" size="sm">
								{{ asalLabel[row.original.asal] }}
							</UBadge>
						</div>
						<p v-if="row.original.kode" class="text-xs text-muted whitespace-normal mt-0.5">
							{{ data.rekeningNames[row.original.kode] ?? "" }}
						</p>
					</template>
				</UTable>

				<UTable
					v-if="tab === 'item'"
					:data="diimpor"
					:columns="kolomItem"
					sticky
					class="max-h-[50vh] border border-default"
					:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
				>
					<template #uraian-cell="{ row }">
						<p class="whitespace-normal">
							{{ row.original.uraian }}
						</p>
						<p class="text-xs text-muted whitespace-normal">
							{{ kunciKegiatan(row.original) }}
						</p>
						<p v-if="row.original.rumusVolume" class="text-xs text-info flex items-center gap-1">
							<UIcon name="i-lucide-users" class="size-3.5 shrink-0" />
							Volume = {{ labelRumus(row.original.rumusVolume) }}
						</p>
						<p v-for="c in row.original.catatan" :key="c" class="text-xs text-warning whitespace-normal flex items-start gap-1">
							<UIcon name="i-lucide-triangle-alert" class="size-3.5 shrink-0 mt-0.5" />
							{{ c }}
						</p>
					</template>
					<template #kode-cell="{ row }">
						<p class="font-mono text-xs" :class="kegiatanItem(row.original) ? '' : 'text-warning'">
							{{ kegiatanItem(row.original) ?? "belum ada" }}
						</p>
						<p class="font-mono text-xs" :class="rekeningItem(row.original) ? 'text-muted' : 'text-warning'">
							{{ rekeningItem(row.original) ?? "belum ada" }}
						</p>
					</template>
				</UTable>
			</div>
		</template>
		<template #footer>
			<div class="flex w-full justify-end gap-2">
				<UButton color="neutral" variant="outline" @click="open = false">
					Batal
				</UButton>
				<UButton icon="i-lucide-check" :loading="sibuk" :disabled="!diimpor.length || !form.fund || !form.nama.trim()" @click="buat">
					Buat draft ({{ diimpor.length.toLocaleString("id-ID") }} item)
				</UButton>
			</div>
		</template>
	</UModal>
</template>

<script lang="ts" setup>
	import type { TableColumn } from "@nuxt/ui";

	interface BarisKelompok { nama: string, induk: string | null, jumlahItem: number, nilai: number, kode: string | null, asal: AsalKode }

	const props = defineProps<{ data: ImporRkasExcel | null, year: number | null }>();
	const emit = defineEmits<{ selesai: [id: string] }>();
	const open = defineModel<boolean>("open", { default: false });

	const toast = useToast();
	const { funds } = useArkas();
	const { paket } = useAturanAnggaran();

	const sibuk = ref(false);
	const tab = ref<"kegiatan" | "rekening" | "item">("kegiatan");
	const namaLembar = ref("");
	const form = reactive({ fund: 0, nama: "", lewatiKosong: true });
	/** Pilihan pengguna per kelompok; menimpa hasil pencocokan otomatis. */
	const pilihKegiatan = ref(new Map<string, string | null>());
	const pilihRekening = ref(new Map<string, string | null>());

	const kolomBulanLabel = { volume: "volume per bulan", rupiah: "rupiah per bulan (dibagi harga satuan)", "tidak ada": "tidak ada (volume dimasukkan ke Januari)" };
	const asalLabel: Record<AsalKode, string> = { excel: "dari Excel", cocok: "nama sama", mirip: "nama mirip", induk: "dari judul induk", pilih: "dipilih", kosong: "belum ada" };
	const asalWarna: Record<AsalKode, "neutral" | "success" | "info" | "warning" | "primary"> = { excel: "neutral", cocok: "success", mirip: "info", induk: "info", pilih: "primary", kosong: "warning" };

	const fundItems = computed(() => funds.value.map((f) => ({ label: f.name, value: f.id })));
	const lembar = computed(() => props.data?.lembar.find((l) => l.nama === namaLembar.value) ?? null);
	const lembarItems = computed(() => (props.data?.lembar ?? []).map((l) => ({
		label: `${l.nama}${l.tersembunyi ? " (tersembunyi)" : ""} · ${l.items.length} baris`,
		value: l.nama
	})));

	watch(() => props.data, (d) => {
		if (!d) return;
		namaLembar.value = lembarUtama(d.lembar)?.nama ?? "";
		form.fund = funds.value.find((f) => POLA_REGULER.test(f.name))?.id ?? funds.value[0]?.id ?? 0;
		form.nama = `RKAS ${props.year ?? ""} dari Excel`.replace("  ", " ");
		form.lewatiKosong = true;
		pilihKegiatan.value = new Map();
		pilihRekening.value = new Map();
		tab.value = "kegiatan";
	}, { immediate: true });

	// ---- Referensi kode ----
	const refKegiatan = computed<RefKode[]>(() => {
		const peta = new Map<string, string>();
		for (const k of kodeGabungan(paket.value.filter((p) => p.aktif))) {
			if (k.uraian) peta.set(k.kode, k.uraian);
		}
		for (const [kode, uraian] of Object.entries(props.data?.kodeNames ?? {})) {
			if (kodeTingkatKegiatan(kode) && !peta.has(kode)) peta.set(kode, uraian);
		}
		return Array.from(peta, ([kode, uraian]) => ({ kode, uraian })).sort((a, b) => a.kode.localeCompare(b.kode, undefined, { numeric: true }));
	});
	const refRek = computed(() => refRekening(props.data?.rekeningNames ?? {}));
	const namaKegiatan = (kode: string) => refKegiatan.value.find((r) => r.kode === kode)?.uraian ?? props.data?.kodeNames[kode] ?? "";

	const opsiKegiatan = computed(() => refKegiatan.value.map((r) => ({ label: r.kode, value: r.kode, description: r.uraian })));
	const opsiRekening = computed(() => refRek.value.map((r) => ({ label: r.kode, value: r.kode, description: r.uraian })));

	// ---- Item & pemetaan ----
	const semua = computed(() => lembar.value?.items ?? []);
	const diimpor = computed(() => itemDiimpor(semua.value, form.lewatiKosong));
	const berumus = computed(() => diimpor.value.filter((it) => it.rumusVolume).length);
	const tanpaHarga = computed(() => semua.value.filter((it) => it.hargaSatuan <= 0).length);
	const jumlahKosong = computed(() => semua.value.filter((it) => it.hargaSatuan > 0 && volumeTotal(it) <= 0).length);

	const otoKegiatan = computed(() => petaKegiatan(diimpor.value, refKegiatan.value));
	const otoRekening = computed(() => petaRekening(diimpor.value, refRek.value));
	const gabung = (oto: Map<string, Pemetaan>, pilih: Map<string, string | null>) => {
		const hasil = new Map(oto);
		for (const [k, kode] of pilih) {
			if (hasil.has(k)) hasil.set(k, { kode, asal: kode ? "pilih" : "kosong" });
		}
		return hasil;
	};
	const petaKeg = computed(() => gabung(otoKegiatan.value, pilihKegiatan.value));
	const petaRek = computed(() => gabung(otoRekening.value, pilihRekening.value));
	const setKegiatan = (nama: string, kode: string | null) => {
		pilihKegiatan.value = new Map(pilihKegiatan.value).set(nama, kode);
	};
	const setRekening = (nama: string, kode: string | null) => {
		pilihRekening.value = new Map(pilihRekening.value).set(nama, kode);
	};
	const kegiatanItem = (it: BarisRkasExcel) => petaKeg.value.get(kunciKegiatan(it))?.kode ?? null;
	const rekeningItem = (it: BarisRkasExcel) => petaRek.value.get(kunciRekening(it))?.kode ?? null;

	const nilai = (it: BarisRkasExcel) => Math.round(volumeTotal(it) * it.hargaSatuan);
	const total = computed(() => diimpor.value.reduce((s, it) => s + nilai(it), 0));

	const kelompok = (kunci: (it: BarisRkasExcel) => string, peta: Map<string, Pemetaan>, induk: (it: BarisRkasExcel) => string | null) => {
		const hasil = new Map<string, BarisKelompok>();
		for (const it of diimpor.value) {
			const k = kunci(it);
			const ada = hasil.get(k);
			if (ada) {
				ada.jumlahItem++;
				ada.nilai += nilai(it);
				continue;
			}
			const p = peta.get(k) ?? { kode: null, asal: "kosong" as const };
			hasil.set(k, { nama: k, induk: induk(it), jumlahItem: 1, nilai: nilai(it), kode: p.kode, asal: p.asal });
		}
		return [...hasil.values()];
	};
	const barisKegiatan = computed(() => kelompok(kunciKegiatan, petaKeg.value, (it) => it.kegiatan[1]?.uraian ?? null));
	const barisRekening = computed(() => kelompok(kunciRekening, petaRek.value, () => null));
	const kegiatanKosong = computed(() => barisKegiatan.value.filter((b) => !b.kode).length);
	const rekeningKosong = computed(() => barisRekening.value.filter((b) => !b.kode).length);

	const tabItems = computed(() => [
		{ label: "Kegiatan", value: "kegiatan", icon: "i-lucide-list-tree", badge: kegiatanKosong.value ? { label: String(kegiatanKosong.value), color: "warning" as const, variant: "subtle" as const } : undefined },
		{ label: "Rekening", value: "rekening", icon: "i-lucide-book-open", badge: rekeningKosong.value ? { label: String(rekeningKosong.value), color: "warning" as const, variant: "subtle" as const } : undefined },
		{ label: "Item", value: "item", icon: "i-lucide-list" }
	]);

	const nominal = { th: "text-right", td: "text-right tabular whitespace-nowrap" };
	const kolomKelompok: TableColumn<BarisKelompok>[] = [
		{ id: "nama", header: "Di Excel", meta: { class: { td: "min-w-72" } } },
		{ accessorKey: "jumlahItem", header: "Item", meta: { class: nominal } },
		{ accessorKey: "nilai", header: "Jumlah", cell: ({ row }) => angka(row.original.nilai), meta: { class: nominal } },
		{ id: "kode", header: "Kode" }
	];
	const kolomItem: TableColumn<BarisRkasExcel>[] = [
		{ accessorKey: "baris", header: "Baris", meta: { class: { td: "tabular text-muted" } } },
		{ id: "uraian", header: "Uraian", meta: { class: { td: "min-w-72" } } },
		{ id: "kode", header: "Kegiatan / Rekening" },
		{ id: "volume", header: "Volume", cell: ({ row }) => `${volumeTotal(row.original).toLocaleString("id-ID")} ${row.original.satuan ?? ""}`, meta: { class: nominal } },
		{ accessorKey: "hargaSatuan", header: "Harga", cell: ({ row }) => angka(row.original.hargaSatuan), meta: { class: nominal } },
		{ id: "jumlah", header: "Jumlah", cell: ({ row }) => angka(nilai(row.original)), meta: { class: nominal } }
	];

	const buat = async () => {
		const year = props.year;
		if (!year) return;
		const items = diimpor.value.map((it, i) => keItemDraft(it, petaKeg.value, petaRek.value, i));
		sibuk.value = true;
		try {
			const id = await api.rkasDraftFromItems(year, form.fund, form.nama, items, props.data?.siswa ?? null);
			toast.add({ title: "Draft dibuat dari Excel", description: `${items.length} item, ${rupiah(total.value)}`, color: "success" });
			open.value = false;
			emit("selesai", id);
		} catch (err) {
			toast.add({ title: "Gagal membuat draft", description: errorMessage(err), color: "error" });
		} finally {
			sibuk.value = false;
		}
	};
</script>
