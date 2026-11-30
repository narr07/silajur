<template>
	<div class="space-y-4">
		<div class="flex flex-wrap items-center gap-2">
			<p class="text-sm text-muted flex items-center gap-1.5">
				<UIcon name="i-lucide-info" class="size-4 shrink-0" />
				Porsi dihitung dari total draft ({{ rupiah(total) }}). Aturan berasal dari paket aktif di menu Aturan Anggaran.
			</p>
			<div class="ml-auto flex gap-2">
				<UButton icon="i-lucide-plus" color="neutral" variant="outline" @click="bukaEditor(null)">
					Aturan sekolah
				</UButton>
				<UButton icon="i-lucide-scale" color="neutral" variant="outline" to="/penganggaran/aturan">
					Kelola paket aturan
				</UButton>
			</div>
		</div>

		<UCard v-for="k in kodeLuar" :key="k.paketId" :ui="{ body: 'p-4 sm:p-4 space-y-2' }">
			<p class="font-semibold text-highlighted flex flex-wrap items-center gap-2">
				Kode kegiatan di luar daftar pilihan
				<UBadge color="info" variant="soft" size="sm">
					{{ k.paketNama }}
				</UBadge>
				<UBadge color="warning" variant="subtle" size="sm">
					{{ k.item.length }} item
				</UBadge>
				<UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-list" class="ml-auto" @click="lihatDaftar(`Kode di luar daftar ${k.paketNama}`, k.item)">
					Lihat item
				</UButton>
			</p>
			<p class="text-sm text-muted">
				Paket ini mewajibkan kode kegiatan dari daftar pilihannya. Ganti kode item tersebut, atau matikan pilihan "wajib" di menu Aturan Anggaran.
			</p>
		</UCard>

		<!-- Matriks kegiatan kabupaten: kegiatan yang belum terlihat di draft + tambah ke draft -->
		<UCard v-for="pk in matriksPerPaket" :key="pk.paketId" :ui="{ body: 'p-4 sm:p-4 space-y-3' }">
			<div class="flex flex-wrap items-center gap-2">
				<p class="font-semibold text-highlighted">
					Matriks kegiatan
				</p>
				<UBadge color="info" variant="soft" size="sm">
					{{ pk.paketNama }}
				</UBadge>
				<UBadge :color="pk.belum.length ? 'warning' : 'success'" variant="subtle" size="sm">
					{{ pk.belum.length ? `${pk.belum.length} belum ada di draft` : "Semua sudah ada" }}
				</UBadge>
				<div class="ml-auto flex gap-2">
					<UButton size="xs" color="neutral" variant="ghost" @click="tampilSemuaMatriks = !tampilSemuaMatriks">
						{{ tampilSemuaMatriks ? "Sembunyikan yang sudah ada" : `Tampilkan yang sudah ada (${pk.ada.length})` }}
					</UButton>
					<UButton v-if="pk.belum.length" size="xs" icon="i-lucide-list-plus" :loading="menambah === pk.paketId" @click="tambahKegiatan(pk.paketId, pk.belum)">
						Tambah semua yang belum ({{ pk.belum.length }})
					</UButton>
				</div>
			</div>
			<p class="text-xs text-muted">
				Dicocokkan dari kata kunci nama kegiatan dengan uraian item draft. Item baru memakai harga dan bulan dari matriks; kode kegiatan & rekening diisi sendiri.
			</p>
			<div class="divide-y divide-default border border-default">
				<div v-for="k in (tampilSemuaMatriks ? [...pk.belum, ...pk.ada] : pk.belum)" :key="`${k.kegiatan.no}-${k.kegiatan.nama}`" class="flex items-start gap-3 px-3 py-2 text-sm">
					<UIcon :name="k.itemCocok.length ? 'i-lucide-circle-check' : 'i-lucide-circle-dashed'" class="size-4 mt-0.5 shrink-0" :class="k.itemCocok.length ? 'text-success' : 'text-warning'" />
					<div class="min-w-0 flex-1">
						<p class="whitespace-normal">
							{{ tanpaPenanda(k.kegiatan.nama) }}
						</p>
						<p class="text-xs text-muted">
							{{ k.kegiatan.kelompok || "Kegiatan umum" }}
							<span v-if="k.kegiatan.bulan.length"> · {{ k.kegiatan.bulan.map((b) => BULAN[b - 1]?.slice(0, 3)).join(", ") }}</span>
							<span v-if="k.kegiatan.harga"> · {{ rupiah(k.kegiatan.harga) }}</span>
							<span v-if="k.rincian.length"> · {{ k.rincian.length }} rincian</span>
							<span v-if="k.itemCocok.length"> · ada: {{ namaItem(k.itemCocok) }}</span>
						</p>
					</div>
					<UButton
						v-if="!k.itemCocok.length"
						size="xs"
						color="neutral"
						variant="outline"
						icon="i-lucide-plus"
						:loading="menambah === kunciKegiatan(k)"
						@click="tambahKegiatan(kunciKegiatan(k), [k])"
					>
						Tambah ke draft
					</UButton>
				</div>
				<p v-if="!pk.belum.length && !tampilSemuaMatriks" class="px-3 py-2 text-sm text-muted">
					Semua kegiatan matriks sudah terlihat di draft.
				</p>
			</div>
		</UCard>

		<UEmpty
			v-if="!hasil.length"
			icon="i-lucide-chart-pie"
			title="Belum ada aturan yang berlaku untuk draft ini"
			description="Aktifkan paket Nasional atau tambah aturan sekolah, misalnya buku minimal 10%."
			:actions="[{ label: 'Tambah aturan', icon: 'i-lucide-plus', onClick: () => bukaEditor(null) }]"
		/>

		<div v-else class="grid lg:grid-cols-2 gap-3">
			<UCard v-for="h in hasil" :key="h.id" :ui="{ body: 'p-4 sm:p-4 space-y-3' }">
				<div class="flex items-start gap-2">
					<div class="min-w-0">
						<p class="font-semibold text-highlighted flex flex-wrap items-center gap-2">
							{{ h.nama }}
							<UBadge v-if="h.asal" :color="h.asal.tingkat === 'nasional' ? 'primary' : 'info'" variant="soft" size="sm" :title="h.asal.paketNama">
								{{ labelAsal(h.asal) }}
							</UBadge>
							<UBadge color="neutral" variant="outline" size="sm">
								{{ labelBatas(h) }}
							</UBadge>
							<UBadge :color="warnaStatus[h.status]" variant="subtle" size="sm">
								{{ labelStatus[h.status] }}
							</UBadge>
						</p>
					</div>
					<div class="ml-auto flex shrink-0">
						<UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-list" @click="lihatItem(h)">
							{{ h.itemIds.length }} item
						</UButton>
						<UButton
							v-if="h.asal?.paketId === PAKET_SEKOLAH"
							size="xs"
							color="neutral"
							variant="ghost"
							icon="i-lucide-pencil"
							aria-label="Ubah aturan"
							@click="bukaEditor(h.asal.aturanId)"
						/>
					</div>
				</div>

				<RkasBarisPorsi :h="h" />

				<p v-if="h.status !== 'aman'" class="text-sm text-warning">
					{{ saran(h) }}
				</p>

				<div v-if="h.rincian.length" class="space-y-2 border-l-2 border-default pl-3">
					<p class="text-xs text-muted">
						Rincian: {{ persenTeks(h.persenRincian) }} dari {{ persenTeks(h.persen) }}
						<span v-if="h.jenis === 'min' && h.persenRincian < h.persen" class="text-warning">(rincian belum menutup batas induk)</span>
					</p>
					<div v-for="r in h.rincian" :key="r.id" class="space-y-1">
						<p class="text-sm flex flex-wrap items-center gap-2">
							{{ r.nama }}
							<span class="text-xs text-muted">{{ labelBatas(r) }}</span>
							<UBadge :color="warnaStatus[r.status]" variant="subtle" size="xs">
								{{ labelStatus[r.status] }}
							</UBadge>
							<UButton size="xs" color="neutral" variant="link" class="ml-auto p-0" @click="lihatItem(r)">
								{{ r.itemIds.length }} item
							</UButton>
						</p>
						<RkasBarisPorsi :h="r" kecil />
					</div>
				</div>

				<p v-if="h.catatan" class="text-xs text-muted">
					{{ h.catatan }}
				</p>
			</UCard>
		</div>

		<div v-if="tidakBerlaku.length" class="text-sm text-muted flex flex-wrap items-center gap-2">
			<span>Tidak berlaku untuk draft ini:</span>
			<UButton
				v-for="a in tidakBerlaku"
				:key="a.id"
				size="xs"
				color="neutral"
				variant="soft"
				:icon="a.asal?.paketId === PAKET_SEKOLAH ? 'i-lucide-pencil' : 'i-lucide-info'"
				@click="a.asal?.paketId === PAKET_SEKOLAH ? bukaEditor(a.asal.aturanId) : navigateTo('/penganggaran/aturan')"
			>
				{{ a.nama }} ({{ a.aktif ? "sumber dana lain" : "nonaktif" }})
			</UButton>
		</div>

		<div class="space-y-2">
			<p class="text-sm font-medium">
				Peta per komponen BOS
			</p>
			<UTable
				:data="peta"
				:columns="kolomPeta"
				empty="Belum ada item."
				class="border border-default"
				:ui="{ td: 'py-1.5 text-sm', th: 'py-2 text-xs' }"
			/>
		</div>

		<!-- Item yang terhitung pada satu aturan -->
		<UModal v-model:open="itemOpen" :title="itemJudul" :ui="{ content: 'max-w-4xl' }">
			<template #body>
				<UTable
					:data="itemTerpilih"
					:columns="kolomItem"
					sticky
					empty="Tidak ada item yang cocok dengan kriteria aturan ini."
					class="max-h-[60vh]"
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
					</template>
				</UTable>
			</template>
		</UModal>

		<!-- Editor aturan -->
		<UModal v-model:open="editorOpen" :title="form.id && aturanAda(form.id) ? 'Ubah aturan porsi' : 'Aturan porsi baru'" :ui="{ content: 'max-w-4xl' }">
			<template #body>
				<div class="space-y-4">
					<div class="grid sm:grid-cols-4 gap-3">
						<UFormField label="Nama" class="sm:col-span-2">
							<UInput v-model="form.nama" placeholder="mis. Buku" class="w-full" />
						</UFormField>
						<UFormField label="Batas">
							<USelect v-model="form.jenis" :items="jenisItems" class="w-full" />
						</UFormField>
						<UFormField label="Persen dari total">
							<UInputNumber v-model="form.persen" :min="0" :max="100" :step="0.5" locale="id-ID" class="w-full" />
						</UFormField>
						<UFormField label="Berlaku untuk sumber dana" class="sm:col-span-3" help="Kosong = semua sumber dana.">
							<USelectMenu
								v-model="form.sumberDana"
								:items="fundItems"
								value-key="value"
								multiple
								placeholder="Semua sumber dana"
								class="w-full"
							/>
						</UFormField>
						<UFormField label="Aktif">
							<USwitch v-model="form.aktif" />
						</UFormField>
					</div>

					<div class="space-y-2">
						<p class="text-sm font-medium">
							Item yang dihitung
						</p>
						<p class="text-xs text-muted">
							Item terhitung bila cocok dengan salah satu isian. "*.02." = komponen 02 di standar mana pun; "05.02.03." = satu kegiatan.
						</p>
						<RkasKriteriaPorsi v-model="form.kriteria" :kode-names="kodeNames" :rekening-names="rekeningNames" :items="items" />
						<p v-if="pratinjau" class="text-sm tabular">
							Pada draft ini: <b>{{ pratinjau.itemIds.length }} item</b>, {{ rupiah(pratinjau.nilai) }} ({{ persenTeks(pratinjau.persenAktual) }})
							<UBadge :color="warnaStatus[pratinjau.status]" variant="subtle" size="sm" class="ml-1">
								{{ labelStatus[pratinjau.status] }}
							</UBadge>
						</p>
					</div>

					<div class="space-y-3">
						<div class="flex items-center gap-2">
							<p class="text-sm font-medium">
								Rincian
							</p>
							<p class="text-xs text-muted">
								Pecah aturan ini, mis. buku 10% = buku teks 5% + buku nonteks 5%. Rincian hanya menghitung item yang sudah masuk aturan di atas.
							</p>
							<UButton size="xs" color="neutral" variant="outline" icon="i-lucide-plus" class="ml-auto shrink-0" @click="tambahRincian">
								Rincian
							</UButton>
						</div>
						<UCard v-for="(r, i) in form.rincian" :key="r.id" variant="subtle" :ui="{ body: 'p-3 sm:p-3 space-y-3' }">
							<div class="grid sm:grid-cols-[1fr_10rem_8rem_auto] gap-3 items-end">
								<UFormField label="Nama rincian">
									<UInput v-model="r.nama" placeholder="mis. Buku teks" class="w-full" />
								</UFormField>
								<UFormField label="Batas">
									<USelect v-model="r.jenis" :items="jenisItems" class="w-full" />
								</UFormField>
								<UFormField label="Persen">
									<UInputNumber v-model="r.persen" :min="0" :max="100" :step="0.5" locale="id-ID" class="w-full" />
								</UFormField>
								<UButton icon="i-lucide-trash-2" color="error" variant="ghost" aria-label="Hapus rincian" @click="form.rincian.splice(i, 1)" />
							</div>
							<RkasKriteriaPorsi v-model="r.kriteria" :kode-names="kodeNames" :rekening-names="rekeningNames" :items="items" />
							<p v-if="pratinjau?.rincian[i]" class="text-xs text-muted tabular">
								{{ pratinjau.rincian[i].itemIds.length }} item, {{ rupiah(pratinjau.rincian[i].nilai) }} ({{ persenTeks(pratinjau.rincian[i].persenAktual) }})
							</p>
						</UCard>
						<p v-if="form.rincian.length" class="text-xs" :class="sumRincian === form.persen ? 'text-muted' : 'text-warning'">
							Jumlah rincian {{ persenTeks(sumRincian) }} dari {{ persenTeks(form.persen) }}.
						</p>
					</div>

					<UFormField label="Catatan">
						<UTextarea v-model="form.catatan" :rows="2" autoresize placeholder="Dasar aturan, mis. pasal Juknis BOSP" class="w-full" />
					</UFormField>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full gap-2">
					<UButton v-if="aturanAda(form.id)" color="error" variant="ghost" icon="i-lucide-trash-2" @click="hapusAturan">
						Hapus aturan
					</UButton>
					<UButton color="neutral" variant="outline" class="ml-auto" @click="editorOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :loading="sibuk" :disabled="kriteriaKosongkah(form.kriteria)" @click="simpanAturan">
						Simpan
					</UButton>
				</div>
			</template>
		</UModal>
	</div>
</template>

<script lang="ts" setup>
	import type { TableColumn } from "@nuxt/ui";

	const props = defineProps<{
		draft: Draft
		items: DraftItem[]
		kodeNames: Record<string, string>
		rekeningNames: Record<string, string>
		hasil: HasilAturan[]
		kodeLuar: KodeDiLuarDaftar[]
		matriks: CekMatriks[]
	}>();
	const emit = defineEmits<{
		/** Simpan item baru dari matriks ke draft; `selesai` dipanggil setelah tersimpan. */
		tambah: [items: Omit<DraftItem, "id" | "urutan">[], selesai: () => void]
	}>();

	// ---- Matriks kegiatan kabupaten ----
	const tampilSemuaMatriks = ref(false);
	const menambah = ref<string | null>(null);
	const matriksPerPaket = computed(() => {
		const peta = new Map<string, { paketId: string, paketNama: string, belum: CekMatriks[], ada: CekMatriks[] }>();
		for (const m of props.matriks) {
			const p = peta.get(m.paketId) ?? { paketId: m.paketId, paketNama: m.paketNama, belum: [], ada: [] };
			(m.itemCocok.length ? p.ada : p.belum).push(m);
			peta.set(m.paketId, p);
		}
		return [...peta.values()];
	});
	const kunciKegiatan = (k: CekMatriks) => `${k.paketId}:${k.kegiatan.no}:${k.kegiatan.nama}`;
	const namaItem = (ids: string[]) => props.items.filter((i) => ids.includes(i.id)).map((i) => i.uraian).slice(0, 2).join("; ");
	const tambahKegiatan = (kunci: string, daftar: CekMatriks[]) => {
		menambah.value = kunci;
		emit("tambah", daftar.flatMap(itemKegiatan), () => {
			menambah.value = null;
		});
	};

	const toast = useToast();
	const { funds } = useArkas();
	const { paket, porsi, pastikanDimuat, simpanPorsiSekolah } = useAturanAnggaran();
	/** Aturan porsi buatan sekolah (id asli, tanpa awalan paket). */
	const aturan = computed(() => paket.value.find((p) => p.id === PAKET_SEKOLAH)?.porsi ?? []);
	const labelAsal = (a: AsalAturan) => (a.tingkat === "sekolah" || a.tingkat === "nasional" ? TINGKAT_LABEL[a.tingkat] : a.paketNama);

	const itemPorsi = computed(() => props.items.map(keItemPorsi));
	const total = computed(() => itemPorsi.value.reduce((s, i) => s + i.jumlah, 0));

	const warnaStatus: Record<StatusPorsi, "success" | "warning"> = { aman: "success", kurang: "warning", lebih: "warning" };
	const labelStatus: Record<StatusPorsi, string> = { aman: "Sesuai", kurang: "Kurang", lebih: "Melebihi" };
	const labelBatas = (h: Pick<HasilPorsi, "jenis" | "persen">) => `${h.jenis === "min" ? "Min." : "Maks."} ${persenTeks(h.persen)}`;
	const saran = (h: HasilPorsi) => h.status === "kurang"
		? `Tambah ${rupiah(h.selisih)} lagi supaya mencapai ${persenTeks(h.persen)} (${rupiah(h.batas)}).`
		: `Kurangi ${rupiah(h.selisih)} supaya tidak lebih dari ${persenTeks(h.persen)} (${rupiah(h.batas)}).`;

	// Aturan yang tersimpan tetapi tidak dihitung untuk draft ini.
	const tidakBerlaku = computed(() => {
		const ids = new Set(props.hasil.map((h) => h.id));
		return porsi.value.filter((a) => !ids.has(a.id));
	});

	const peta = computed(() => petaKomponen(itemPorsi.value, props.kodeNames));
	const nominal = { th: "text-right", td: "text-right tabular whitespace-nowrap" };
	const kolomPeta: TableColumn<PetaKomponen>[] = [
		{ accessorKey: "kode", header: "Komponen", cell: ({ row }) => (row.original.kode ? `*.${row.original.kode}.` : "-"), meta: { class: { td: "font-mono text-xs w-24" } } },
		{ accessorKey: "nama", header: "Nama", meta: { class: { td: "whitespace-normal" } } },
		{ accessorKey: "jumlahItem", header: "Item", meta: { class: nominal } },
		{ accessorKey: "nilai", header: "Jumlah", cell: ({ row }) => angka(row.original.nilai), meta: { class: nominal } },
		{ accessorKey: "persen", header: "Porsi", cell: ({ row }) => persenTeks(row.original.persen), meta: { class: nominal } }
	];

	// Daftar item terhitung
	const itemOpen = ref(false);
	const itemJudul = ref("");
	const itemTerpilih = ref<ItemPorsi[]>([]);
	const kolomItem: TableColumn<ItemPorsi>[] = [
		{ id: "kode", header: "Kegiatan / Rekening" },
		{ accessorKey: "uraian", header: "Uraian", meta: { class: { td: "min-w-64" } } },
		{ accessorKey: "jumlah", header: "Jumlah", cell: ({ row }) => angka(row.original.jumlah), meta: { class: nominal } }
	];
	const lihatDaftar = (judul: string, daftar: ItemPorsi[]) => {
		itemJudul.value = judul;
		itemTerpilih.value = daftar;
		itemOpen.value = true;
	};
	const lihatItem = (h: HasilPorsi) => {
		const ids = new Set(h.itemIds);
		lihatDaftar(`Item terhitung: ${h.nama}`, itemPorsi.value.filter((i) => ids.has(i.id)));
	};

	// Editor
	const jenisItems = [
		{ label: "Minimal", value: "min" },
		{ label: "Maksimal", value: "maks" }
	];
	const fundItems = computed(() => funds.value.map((f) => ({ label: f.name, value: f.id })));
	const editorOpen = ref(false);
	const sibuk = ref(false);
	const aturanBaru = (): AturanPorsi => ({
		id: idBaru(),
		nama: "",
		jenis: "min",
		persen: 10,
		aktif: true,
		sumberDana: [props.draft.sumberDana],
		kriteria: kriteriaKosong(),
		rincian: [],
		catatan: ""
	});
	const form = reactive<AturanPorsi>(aturanBaru());
	const aturanAda = (id: string) => aturan.value.some((a) => a.id === id);
	const sumRincian = computed(() => form.rincian.reduce((s, r) => s + (Number(r.persen) || 0), 0));

	/** Hitung ulang selagi diketik; aktif & sumber dana diabaikan supaya pratinjau selalu tampil. */
	const pratinjau = computed(() => hitungPemetaan([{ ...toRaw(form), aktif: true, sumberDana: [] }], props.draft.sumberDana, itemPorsi.value)[0]);

	const bukaEditor = async (id: string | null) => {
		await pastikanDimuat();
		const daftar = aturan.value;
		const a = id ? daftar.find((x) => x.id === id) : null;
		Object.assign(form, a ? structuredClone(toRaw(a)) : aturanBaru());
		form.catatan ??= "";
		editorOpen.value = true;
	};

	const tambahRincian = () => {
		form.rincian.push({ id: idBaru(), nama: "", jenis: form.jenis, persen: 0, kriteria: kriteriaKosong() });
	};

	const simpanDaftar = async (next: AturanPorsi[], pesan: string) => {
		sibuk.value = true;
		try {
			await simpanPorsiSekolah(next);
			toast.add({ title: pesan, color: "success" });
			editorOpen.value = false;
		} catch (err) {
			toast.add({ title: "Gagal menyimpan aturan", description: errorMessage(err), color: "error" });
		} finally {
			sibuk.value = false;
		}
	};

	const simpanAturan = () => {
		const data = structuredClone(toRaw(form));
		const daftar = aturan.value;
		const next = aturanAda(data.id) ? daftar.map((a) => (a.id === data.id ? data : a)) : [...daftar, data];
		return simpanDaftar(next, "Aturan disimpan");
	};

	const hapusAturan = () => simpanDaftar(aturan.value.filter((a) => a.id !== form.id), "Aturan dihapus");
</script>
