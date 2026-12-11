<template>
	<LayoutPageShell title="Aturan Anggaran">
		<div class="space-y-4">
			<div class="flex flex-wrap items-center gap-2">
				<UButton icon="i-lucide-file-up" @click="pilihExcel">
					Impor dari Excel
				</UButton>
				<UDropdownMenu :items="menu">
					<UButton icon="i-lucide-ellipsis" color="neutral" variant="outline" aria-label="Aksi lain" />
				</UDropdownMenu>
				<p class="text-xs text-muted flex items-center gap-1.5">
					<UIcon name="i-lucide-info" class="size-4 shrink-0" />
					Paket aktif dipakai untuk mengecek draft di Penganggaran RKAS (tab Pemetaan anggaran). Aturan hanya disimpan di Lajur.
				</p>
			</div>

			<div class="grid lg:grid-cols-[20rem_1fr] gap-4 items-start">
				<!-- Daftar paket -->
				<div class="space-y-2">
					<UCard
						v-for="p in paket"
						:key="p.id"
						:variant="p.id === terpilihId ? 'subtle' : 'outline'"
						class="cursor-pointer"
						:class="p.id === terpilihId ? 'ring-1 ring-primary' : ''"
						:ui="{ body: 'p-3 sm:p-3 space-y-1' }"
						@click="terpilihId = p.id"
					>
						<div class="flex items-start gap-2">
							<div class="min-w-0">
								<p class="font-medium text-highlighted truncate">
									{{ p.nama }}
								</p>
								<p class="text-xs text-muted flex flex-wrap items-center gap-1.5">
									<UBadge :color="warnaTingkat(p.tingkat)" variant="soft" size="xs">
										{{ TINGKAT_LABEL[p.tingkat] }}
									</UBadge>
									<span v-if="p.tahun">{{ p.tahun }}</span>
									<span>{{ ringkas(p) }}</span>
								</p>
							</div>
							<USwitch
								class="ml-auto shrink-0"
								:model-value="p.aktif"
								:aria-label="`Aktifkan ${p.nama}`"
								@click.stop
								@update:model-value="(v) => ubahAktif(p, v)"
							/>
						</div>
					</UCard>
				</div>

				<!-- Detail paket -->
				<div v-if="terpilih" class="space-y-4 min-w-0">
					<div class="flex flex-wrap items-start gap-3">
						<div class="min-w-0 space-y-1">
							<p class="text-lg font-semibold text-highlighted flex flex-wrap items-center gap-2">
								{{ terpilih.nama }}
								<UBadge :color="warnaTingkat(terpilih.tingkat)" variant="soft">
									{{ TINGKAT_LABEL[terpilih.tingkat] }}
								</UBadge>
								<UBadge v-if="!terpilih.aktif" color="neutral" variant="outline">
									Nonaktif
								</UBadge>
							</p>
							<p class="text-sm text-muted">
								{{ terpilih.sumber }}
								<span v-if="terpilih.diimpor"> · diimpor {{ tanggal(terpilih.diimpor) }}</span>
							</p>
							<p class="text-sm text-muted">
								Sumber dana: {{ namaSumberDana(terpilih.sumberDana) }}
								<span v-if="terpilih.kodeKegiatan.length"> · Kode kegiatan: {{ terpilih.kodeWajib ? "wajib dari daftar ini" : "referensi saja" }}</span>
							</p>
						</div>
						<div v-if="terpilih.id !== PAKET_NASIONAL" class="ml-auto flex gap-2">
							<UButton icon="i-lucide-pencil" color="neutral" variant="outline" @click="bukaUbah">
								Ubah
							</UButton>
							<UButton icon="i-lucide-file-down" color="neutral" variant="outline" @click="exportPaket([terpilih])">
								Export
							</UButton>
							<UButton v-if="terpilih.id !== PAKET_SEKOLAH" icon="i-lucide-trash-2" color="error" variant="ghost" aria-label="Hapus paket" @click="hapusOpen = true" />
						</div>
					</div>

					<UTabs v-model="tab" :items="tabItems" :content="false" variant="link" />

					<!-- Aturan porsi -->
					<template v-if="tab === 'porsi'">
						<UAlert
							v-if="terpilih.id === PAKET_SEKOLAH"
							color="neutral"
							variant="subtle"
							icon="i-lucide-info"
							title="Aturan sekolah dibuat dan diubah dari draft RKAS"
							description="Buka Penganggaran RKAS, pilih draft, lalu tab Pemetaan anggaran → Aturan sekolah. Di sana jumlah item yang terhitung langsung terlihat."
							:actions="[{ label: 'Buka Penganggaran RKAS', to: '/penganggaran/rkas', color: 'neutral', variant: 'outline' }]"
						/>
						<UTable :data="terpilih.porsi" :columns="kolomPorsi" empty="Paket ini tidak berisi aturan porsi." class="border border-default" :ui="{ td: 'py-2 text-sm align-top', th: 'py-2 text-xs' }">
							<template #nama-cell="{ row }">
								<p class="font-medium">
									{{ row.original.nama }}
								</p>
								<p v-for="r in row.original.rincian" :key="r.id" class="text-xs text-muted">
									└ {{ r.nama }}: {{ r.jenis === "min" ? "min." : "maks." }} {{ persenTeks(r.persen) }} ({{ teksKriteria(r.kriteria) }})
								</p>
							</template>
						</UTable>
					</template>

					<!-- Kode kegiatan -->
					<template v-if="tab === 'kode'">
						<UInput v-model="cariKode" icon="i-lucide-search" placeholder="Cari kode atau uraian..." class="w-72" />
						<UTable
							:data="kodeTersaring"
							:columns="kolomKode"
							sticky
							empty="Paket ini tidak berisi daftar kode kegiatan."
							class="max-h-[calc(100vh-24rem)] border border-default"
							:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
						>
							<template #uraian-cell="{ row }">
								<p class="whitespace-normal">
									{{ row.original.uraian }}
								</p>
								<p class="text-xs text-muted whitespace-normal">
									{{ row.original.program }} · {{ row.original.subProgram }}
								</p>
							</template>
						</UTable>
					</template>

					<!-- Matriks kegiatan -->
					<template v-if="tab === 'matriks'">
						<UTable
							:data="barisMatriks"
							:columns="kolomMatriks"
							sticky
							empty="Paket ini tidak berisi matriks kegiatan."
							class="max-h-[calc(100vh-22rem)] border border-default"
							:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
						>
							<template #nama-cell="{ row }">
								<p v-if="row.original.judul" class="font-semibold text-highlighted whitespace-normal">
									{{ row.original.kelompok || "Kegiatan umum" }}
								</p>
								<p v-else class="whitespace-normal" :class="row.original.induk ? 'pl-4 text-muted' : ''">
									{{ row.original.no ? `${row.original.no}. ` : "" }}{{ row.original.nama }}
								</p>
							</template>
						</UTable>
					</template>

					<!-- Lomba PMBK -->
					<template v-if="tab === 'lomba'">
						<UAlert
							v-if="terpilih.id === PAKET_NASIONAL"
							color="neutral"
							variant="subtle"
							icon="i-lucide-info"
							title="Lomba diatur per kecamatan"
							description="Paket nasional tidak berisi lomba. Isi cabang lomba di Aturan sekolah, atau impor lembar PMBK dari Excel kecamatan."
						/>
						<template v-else>
							<div class="flex flex-wrap items-end gap-3">
								<UFormField label="Iuran lomba per siswa" help="Target biaya lomba dari kecamatan, mis. Rp35.000 × jumlah siswa.">
									<UInputNumber v-model="iuranLomba" :min="0" :step="1000" placeholder="Tidak ada" class="w-48" />
								</UFormField>
								<UButton color="neutral" variant="outline" icon="i-lucide-check" :disabled="iuranLomba === terpilih.iuranLombaPerSiswa" :loading="sibuk" @click="simpanLomba(terpilih.lomba)">
									Simpan iuran
								</UButton>
								<div class="flex-1" />
								<UButton icon="i-lucide-plus" @click="bukaLomba(null)">
									Tambah cabang
								</UButton>
							</div>
							<UTable
								:data="terpilih.lomba"
								:columns="kolomLomba"
								sticky
								empty="Belum ada cabang lomba. Tambah sendiri atau impor lembar PMBK dari Excel."
								class="max-h-[calc(100vh-26rem)] border border-default"
								:ui="{ td: 'py-1.5 text-sm align-top', th: 'py-2 text-xs' }"
							>
								<template #aksi-cell="{ row }">
									<div class="flex justify-end gap-1">
										<UButton icon="i-lucide-pencil" color="neutral" variant="ghost" size="xs" aria-label="Ubah cabang" @click="bukaLomba(row.index)" />
										<UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus cabang" @click="hapusLomba(row.index)" />
									</div>
								</template>
							</UTable>
							<p v-if="terpilih.lomba.length" class="text-sm text-muted">
								{{ terpilih.lomba.length }} cabang · biaya kegiatan Rp{{ angka(terpilih.lomba.reduce((s, l) => s + l.tarif, 0)) }}
							</p>
						</template>
					</template>
				</div>
			</div>
		</div>

		<AturanImporExcel v-model:open="imporOpen" :data="hasilBaca" @selesai="(id) => (terpilihId = id)" />

		<!-- Ubah paket -->
		<UModal v-model:open="ubahOpen" title="Ubah paket aturan">
			<template #body>
				<div class="space-y-3">
					<UFormField label="Nama paket">
						<UInput v-model="ubahForm.nama" class="w-full" :disabled="ubahForm.id === PAKET_SEKOLAH" />
					</UFormField>
					<div class="grid grid-cols-2 gap-3">
						<UFormField label="Tingkat">
							<USelect v-model="ubahForm.tingkat" :items="tingkatItems" class="w-full" :disabled="ubahForm.id === PAKET_SEKOLAH" />
						</UFormField>
						<UFormField label="Tahun anggaran">
							<UInputNumber v-model="ubahForm.tahun" :min="2020" :max="2100" :format-options="{ useGrouping: false }" placeholder="Semua" class="w-full" />
						</UFormField>
					</div>
					<UFormField label="Sumber / dasar">
						<UInput v-model="ubahForm.sumber" class="w-full" />
					</UFormField>
					<UFormField label="Cek kode kegiatan untuk sumber dana" help="Kosong = semua sumber dana.">
						<USelectMenu v-model="ubahForm.sumberDana" :items="fundItems" value-key="value" multiple placeholder="Semua sumber dana" class="w-full" />
					</UFormField>
					<USwitch
						v-if="ubahForm.kodeKegiatan.length"
						v-model="ubahForm.kodeWajib"
						label="Wajibkan kode kegiatan dari daftar ini"
						description="Item draft dengan kode di luar daftar diberi peringatan."
					/>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="ubahOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :loading="sibuk" @click="simpanUbah">
						Simpan
					</UButton>
				</div>
			</template>
		</UModal>

		<!-- Cabang lomba -->
		<UModal v-model:open="lombaOpen" :title="lombaIndex === null ? 'Tambah cabang lomba' : 'Ubah cabang lomba'">
			<template #body>
				<div class="space-y-3">
					<UFormField label="Kelompok" help="Mis. FLSSN, Sapta Lomba PAI, O2SN. Ketik nama baru bila belum ada.">
						<UInputMenu v-model="lombaForm.kelompok" :items="kelompokLomba" create-item class="w-full" @create="(v: string) => (lombaForm.kelompok = v)" />
					</UFormField>
					<UFormField label="Cabang lomba">
						<UInput v-model="lombaForm.nama" class="w-full" />
					</UFormField>
					<div class="grid grid-cols-2 gap-3">
						<UFormField label="Peserta" help="Jumlah anak per sekolah.">
							<UInputNumber v-model="lombaForm.peserta" :min="0" class="w-full" />
						</UFormField>
						<UFormField label="Biaya kegiatan (Rp)" help="Pagu per cabang dari kecamatan.">
							<UInputNumber v-model="lombaForm.tarif" :min="0" :step="1000" class="w-full" />
						</UFormField>
					</div>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="lombaOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :disabled="!lombaForm.nama.trim()" :loading="sibuk" @click="simpanCabang">
						Simpan
					</UButton>
				</div>
			</template>
		</UModal>

		<!-- Hapus paket -->
		<UModal v-model:open="hapusOpen" title="Hapus paket aturan?">
			<template #body>
				<p v-if="terpilih" class="text-sm">
					Paket <b>{{ terpilih.nama }}</b> ({{ ringkas(terpilih) }}) dihapus dari Lajur. File Excel asalnya tidak terhapus, jadi bisa diimpor ulang kapan saja.
				</p>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="hapusOpen = false">
						Batal
					</UButton>
					<UButton color="error" icon="i-lucide-trash-2" :loading="sibuk" @click="hapus">
						Hapus
					</UButton>
				</div>
			</template>
		</UModal>
	</LayoutPageShell>
</template>

<script lang="ts" setup>
	import type { DropdownMenuItem, TableColumn } from "@nuxt/ui";

	const toast = useToast();
	const { funds } = useArkas();
	const { save } = useSaveFile();
	const { paket, pastikanDimuat, simpanPaket, hapusPaket, setAktif } = useAturanAnggaran();

	onMounted(() => {
		pastikanDimuat().catch((err) => toast.add({ title: "Gagal memuat aturan", description: errorMessage(err), color: "error" }));
	});

	const terpilihId = ref<string>(PAKET_NASIONAL);
	const terpilih = computed(() => paket.value.find((p) => p.id === terpilihId.value) ?? paket.value[0] ?? null);
	const sibuk = ref(false);

	const warnaTingkat = (t: TingkatPaket) => (t === "nasional" ? "primary" : t === "sekolah" ? "neutral" : "info");
	const ringkas = (p: PaketAturan) => [
		p.porsi.length && `${p.porsi.length} aturan porsi`,
		p.kodeKegiatan.length && `${p.kodeKegiatan.length} kode`,
		p.matriks.length && `${p.matriks.length} kegiatan matriks`,
		p.lomba.length && `${p.lomba.length} cabang lomba`
	].filter(Boolean).join(" · ") || "kosong";
	const tanggal = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
	const namaSumberDana = (ids: number[]) => (ids.length ? ids.map((id) => funds.value.find((f) => f.id === id)?.name ?? `#${id}`).join(", ") : "semua");
	const teksKriteria = (k: KriteriaPorsi) => [
		k.kegiatan.length && `kegiatan ${k.kegiatan.join(", ")}`,
		k.rekening.length && `rekening ${k.rekening.join(", ")}`,
		k.kata.length && `kata ${k.kata.map((w) => `"${w}"`).join(", ")}`
	].filter(Boolean).join(" atau ") || "belum ada kriteria";

	// Tab
	const tab = ref<"porsi" | "kode" | "matriks" | "lomba">("porsi");
	const cariKode = ref("");
	const tabItems = computed(() => {
		const p = terpilih.value;
		return [
			{ label: `Aturan porsi (${p?.porsi.length ?? 0})`, value: "porsi", icon: "i-lucide-chart-pie" },
			{ label: `Kode kegiatan (${p?.kodeKegiatan.length ?? 0})`, value: "kode", icon: "i-lucide-list-tree" },
			{ label: `Matriks kegiatan (${p?.matriks.length ?? 0})`, value: "matriks", icon: "i-lucide-calendar-range" },
			{ label: `Lomba (${p?.lomba.length ?? 0})`, value: "lomba", icon: "i-lucide-trophy" }
		];
	});
	// Paket baru dipilih: buka tab pertama yang ada isinya.
	watch(terpilihId, () => {
		const p = terpilih.value;
		tab.value = p && !p.porsi.length ? (p.kodeKegiatan.length ? "kode" : p.matriks.length ? "matriks" : p.lomba.length ? "lomba" : "porsi") : "porsi";
		cariKode.value = "";
	});

	const kolomPorsi: TableColumn<AturanPorsi>[] = [
		{ accessorKey: "nama", header: "Aturan", meta: { class: { td: "min-w-48" } } },
		{ id: "batas", header: "Batas", cell: ({ row }) => `${row.original.jenis === "min" ? "Minimal" : "Maksimal"} ${persenTeks(row.original.persen)}`, meta: { class: { td: "whitespace-nowrap" } } },
		{ id: "kriteria", header: "Item yang dihitung", cell: ({ row }) => teksKriteria(row.original.kriteria), meta: { class: { td: "whitespace-normal font-mono text-xs" } } },
		{ id: "dana", header: "Sumber dana", cell: ({ row }) => namaSumberDana(row.original.sumberDana) },
		{ accessorKey: "catatan", header: "Catatan", meta: { class: { td: "whitespace-normal text-muted min-w-48" } } }
	];

	const kodeTersaring = computed(() => {
		const q = cariKode.value.trim().toLowerCase();
		const daftar = terpilih.value?.kodeKegiatan ?? [];
		return q ? daftar.filter((k) => [k.kode, k.uraian, k.subProgram, k.program].some((v) => v.toLowerCase().includes(q))) : daftar;
	});
	const kolomKode: TableColumn<KodeKegiatanRef>[] = [
		{ accessorKey: "kode", header: "Kode", meta: { class: { td: "font-mono text-xs whitespace-nowrap w-28" } } },
		{ accessorKey: "uraian", header: "Uraian" }
	];

	const NAMA_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
	/** Baris matriks dengan baris judul setiap kali kelompok berganti. */
	type BarisTampil = BarisMatriks & { judul?: boolean };
	const barisMatriks = computed<BarisTampil[]>(() => {
		const hasil: BarisTampil[] = [];
		let kelompok: string | null = null;
		for (const b of terpilih.value?.matriks ?? []) {
			if (b.kelompok !== kelompok) {
				kelompok = b.kelompok;
				if (kelompok || hasil.length) hasil.push({ ...b, judul: true });
			}
			hasil.push(b);
		}
		return hasil;
	});
	const kolomMatriks: TableColumn<BarisTampil>[] = [
		{ accessorKey: "nama", header: "Barang / kegiatan", meta: { class: { td: "min-w-72" } } },
		{ accessorKey: "harga", header: "Harga", cell: ({ row }) => (row.original.judul || row.original.harga == null ? "" : angka(row.original.harga)), meta: { class: { th: "text-right", td: "text-right tabular whitespace-nowrap" } } },
		{ accessorKey: "penyedia", header: "Penyedia", cell: ({ row }) => (row.original.judul ? "" : row.original.penyedia) },
		...NAMA_BULAN.map((b, i): TableColumn<BarisTampil> => ({
			id: `b${i + 1}`,
			header: b,
			cell: ({ row }) => (!row.original.judul && row.original.bulan.includes(i + 1) ? "✓" : ""),
			meta: { class: { th: "text-center px-1", td: "text-center px-1 text-primary font-semibold" } }
		})),
		{ accessorKey: "keterangan", header: "Keterangan", cell: ({ row }) => (row.original.judul ? "" : row.original.keterangan), meta: { class: { td: "whitespace-normal text-muted" } } }
	];

	// Lomba PMBK (diisi sendiri atau dari impor Excel)
	const kolomLomba: TableColumn<LombaRef>[] = [
		{ accessorKey: "kelompok", header: "Kelompok", meta: { class: { td: "whitespace-nowrap font-medium" } } },
		{ accessorKey: "nama", header: "Cabang lomba", meta: { class: { td: "whitespace-normal min-w-56" } } },
		{ accessorKey: "peserta", header: "Peserta", cell: ({ row }) => angka(row.original.peserta), meta: { class: { th: "text-right", td: "text-right tabular" } } },
		{ accessorKey: "tarif", header: "Biaya kegiatan", cell: ({ row }) => angka(row.original.tarif), meta: { class: { th: "text-right", td: "text-right tabular whitespace-nowrap" } } },
		{ id: "aksi", header: "" }
	];
	const iuranLomba = ref<number | null>(null);
	watch(() => terpilih.value?.iuranLombaPerSiswa, (v) => (iuranLomba.value = v ?? null), { immediate: true });
	const kelompokLomba = computed(() => [...new Set((terpilih.value?.lomba ?? []).map((l) => l.kelompok))]);
	const lombaOpen = ref(false);
	const lombaIndex = ref<number | null>(null);
	const lombaForm = reactive<LombaRef>({ kelompok: "", nama: "", peserta: 1, tarif: 0 });

	const simpanLomba = async (lomba: LombaRef[]) => {
		const p = terpilih.value;
		if (!p || p.id === PAKET_NASIONAL) return false;
		sibuk.value = true;
		try {
			const baru = rapikanPaket({ ...structuredClone(toRaw(p)), lomba, iuranLombaPerSiswa: iuranLomba.value || null });
			if (baru) await simpanPaket(baru);
			return true;
		} catch (err) {
			toast.add({ title: "Gagal menyimpan lomba", description: errorMessage(err), color: "error" });
			return false;
		} finally {
			sibuk.value = false;
		}
	};
	const bukaLomba = (index: number | null) => {
		const ada = index === null ? null : terpilih.value?.lomba[index];
		Object.assign(lombaForm, ada ? { ...ada } : { kelompok: kelompokLomba.value.at(-1) ?? "", nama: "", peserta: 1, tarif: 0 });
		lombaIndex.value = ada ? index : null;
		lombaOpen.value = true;
	};
	const simpanCabang = async () => {
		const daftar = [...(terpilih.value?.lomba ?? [])];
		const isi = { ...toRaw(lombaForm), kelompok: lombaForm.kelompok.trim() || "Lomba", nama: lombaForm.nama.trim() };
		if (lombaIndex.value === null) {
			// Cabang baru masuk di akhir kelompoknya supaya urutan per kelompok tetap rapi.
			const akhir = daftar.findLastIndex((l) => l.kelompok === isi.kelompok);
			daftar.splice(akhir < 0 ? daftar.length : akhir + 1, 0, isi);
		} else {
			daftar[lombaIndex.value] = isi;
		}
		if (await simpanLomba(daftar)) lombaOpen.value = false;
	};
	const hapusLomba = (index: number) => simpanLomba((terpilih.value?.lomba ?? []).filter((_, i) => i !== index));

	const ubahAktif = async (p: PaketAturan, aktif: boolean) => {
		try {
			await setAktif(p.id, aktif);
		} catch (err) {
			toast.add({ title: "Gagal", description: errorMessage(err), color: "error" });
		}
	};

	// Impor Excel
	const imporOpen = ref(false);
	const hasilBaca = ref<ImporExcel | null>(null);
	const pilihExcel = async () => {
		try {
			const path = await useTauriDialogOpen({ multiple: false, directory: false, filters: [{ name: "Excel", extensions: ["xlsx", "xls", "xlsm", "ods"] }] });
			if (typeof path !== "string") return;
			hasilBaca.value = await api.aturanBacaExcel(path);
			imporOpen.value = true;
		} catch (err) {
			toast.add({ title: "Gagal membaca Excel", description: errorMessage(err), color: "error" });
		}
	};

	// Impor/ekspor paket JSON
	const imporJson = async () => {
		try {
			const path = await useTauriDialogOpen({ multiple: false, directory: false, filters: [{ name: "Paket aturan Lajur", extensions: ["json"] }] });
			if (typeof path !== "string") return;
			const isi = await api.aturanPaketImport(path);
			const ada = new Set(paket.value.map((p) => p.id));
			let n = 0;
			let terakhir = "";
			for (const mentah of isi) {
				const p = rapikanPaket(mentah);
				if (!p) continue;
				// Paket sekolah milik sekolah lain dan id yang bentrok disimpan sebagai paket baru.
				const bentrok = ada.has(p.id) || p.id === PAKET_SEKOLAH;
				const baru: PaketAturan = { ...p, id: bentrok ? idBaru() : p.id, tingkat: p.tingkat === "sekolah" ? "lainnya" : p.tingkat, nama: bentrok ? `${p.nama} (impor)` : p.nama, diimpor: new Date().toISOString() };
				await simpanPaket(baru);
				ada.add(baru.id);
				terakhir = baru.id;
				n++;
			}
			if (!n) throw new Error("tidak ada paket yang bisa diimpor dari file ini");
			terpilihId.value = terakhir;
			toast.add({ title: `${n} paket aturan diimpor`, color: "success" });
		} catch (err) {
			toast.add({ title: "Gagal mengimpor paket", description: errorMessage(err), color: "error" });
		}
	};
	const exportPaket = (daftar: PaketAturan[]) => save({
		defaultName: daftar.length === 1 ? `Aturan_${daftar[0]?.nama ?? "paket"}` : "Aturan_Anggaran_Lajur",
		filters: [{ name: "Paket aturan Lajur", extensions: ["json"] }],
		run: (path) => api.aturanPaketExport(path, daftar),
		success: "Paket aturan diekspor"
	});
	const unduhTemplate = () => save({
		defaultName: "Template_Aturan_Anggaran",
		filters: [{ name: "Excel", extensions: ["xlsx"] }],
		run: (path) => api.aturanTemplateExcel(path),
		success: "Template Excel tersimpan"
	});

	const menu = computed<DropdownMenuItem[][]>(() => [
		[
			{ label: "Impor paket (.json)", icon: "i-lucide-file-json", onSelect: imporJson },
			{ label: "Export semua paket", icon: "i-lucide-files", disabled: paket.value.every((p) => p.id === PAKET_NASIONAL), onSelect: () => exportPaket(paket.value.filter((p) => p.id !== PAKET_NASIONAL)) }
		],
		[{ label: "Unduh template Excel", description: "Format lembar aturan porsi, kode kegiatan pilihan, matriks, dan lomba PMBK", icon: "i-lucide-file-spreadsheet", onSelect: unduhTemplate }]
	]);

	// Ubah paket
	const tingkatItems: { label: string, value: TingkatPaket }[] = (["kabupaten", "provinsi", "lainnya", "sekolah"] as const).map((t) => ({ label: TINGKAT_LABEL[t], value: t }));
	const fundItems = computed(() => funds.value.map((f) => ({ label: f.name, value: f.id })));
	const ubahOpen = ref(false);
	const ubahForm = reactive<PaketAturan>(paketSekolah());
	const bukaUbah = () => {
		if (!terpilih.value) return;
		Object.assign(ubahForm, structuredClone(toRaw(terpilih.value)));
		ubahOpen.value = true;
	};
	const simpanUbah = async () => {
		sibuk.value = true;
		try {
			const p = rapikanPaket(structuredClone(toRaw(ubahForm)));
			if (p) await simpanPaket(p);
			ubahOpen.value = false;
		} catch (err) {
			toast.add({ title: "Gagal menyimpan", description: errorMessage(err), color: "error" });
		} finally {
			sibuk.value = false;
		}
	};

	// Hapus paket
	const hapusOpen = ref(false);
	const hapus = async () => {
		if (!terpilih.value) return;
		sibuk.value = true;
		try {
			await hapusPaket(terpilih.value.id);
			hapusOpen.value = false;
			terpilihId.value = PAKET_NASIONAL;
		} catch (err) {
			toast.add({ title: "Gagal menghapus", description: errorMessage(err), color: "error" });
		} finally {
			sibuk.value = false;
		}
	};
</script>
