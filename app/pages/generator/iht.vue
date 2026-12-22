<template>
	<LayoutPageShell title="Generator Konsumsi IHT / Workshop">
		<template #actions>
			<UButton color="neutral" variant="outline" icon="i-lucide-save" :loading="saving" :disabled="!form" @click="save()">
				Simpan
			</UButton>
			<UButton icon="i-lucide-printer" :disabled="!form || !jenis.length" @click="print">
				Pratinjau & cetak
			</UButton>
		</template>

		<div v-if="!connected" class="py-16 text-center text-muted">
			Hubungkan ARKAS terlebih dahulu.
		</div>

		<div v-else class="grid lg:grid-cols-[22rem_1fr] gap-4">
			<div class="space-y-4">
				<GeneratorDaftarManual
					judul="IHT / workshop manual"
					:items="itemManual"
					:selected-key="selectedKey"
					@buat="buatManual(isianManual())"
					@buka="(key) => bukaManual(key, isianManual)"
				/>
				<GeneratorDaftarBelanja
					v-model:month="month"
					v-model:search="search"
					v-model:hanya="hanyaCocok"
					:groups="filtered"
					:selected-key="selectedKey"
					:tersimpan="saved"
					:loading="loading"
					:error="error"
					label-saring="Hanya belanja IHT / workshop / pelatihan"
					@pick="pick"
				/>
			</div>

			<div v-if="form && (selected || manual)" class="space-y-4 max-w-4xl pb-12">
				<GeneratorInfoBelanja v-if="selected" :g="selected" :nama-kegiatan="namaKegiatanArkas" />

				<UCard>
					<template #header>
						<div class="flex items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<p class="font-medium">
									Kegiatan
								</p>
								<UBadge v-if="manual" color="neutral" variant="subtle" size="sm">
									{{ tersimpanSekarang ? "Isian manual" : "Isian manual · belum disimpan" }}
								</UBadge>
							</div>
							<UButton v-if="manual" size="xs" color="error" variant="ghost" icon="i-lucide-trash-2" :disabled="!tersimpanSekarang" @click="konfirmasiHapus = true">
								Hapus isian ini
							</UButton>
							<UButton v-else size="xs" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" @click="reset">
								Isi ulang dari ARKAS
							</UButton>
						</div>
					</template>
					<div class="grid sm:grid-cols-2 gap-3">
						<UFormField label="Jenis kegiatan">
							<USelectMenu v-model="form.namaKegiatan" :items="jenisKegiatanItems" create-item class="w-full" @create="(v: string) => form && (form.namaKegiatan = v)" />
						</UFormField>
						<UFormField label="Tema / materi utama" help="Latar belakang, tujuan, hasil, dan tindak lanjut di laporan ikut menyesuaikan tema, kecuali yang sudah Anda ubah sendiri.">
							<div class="flex gap-2">
								<UInput :model-value="form.tema" placeholder="Pembelajaran Mendalam" class="flex-1" @update:model-value="(v) => gantiTema(String(v))" />
								<UDropdownMenu :items="temaMenu" :content="{ align: 'end' }" :ui="{ content: 'max-w-md' }">
									<UButton color="neutral" variant="outline" icon="i-lucide-list" trailing-icon="i-lucide-chevron-down">
										Pilih
									</UButton>
								</UDropdownMenu>
							</div>
						</UFormField>
						<UFormField label="Tanggal pelaksanaan" :hint="hariDari(form.tanggal)">
							<InputTanggal v-model="form.tanggal" />
						</UFormField>
						<UFormField label="Tempat">
							<UInput v-model="form.tempat" placeholder="Ruang Guru" class="w-full" />
						</UFormField>
						<UFormField label="Waktu" class="sm:col-span-2">
							<div class="flex items-center gap-2">
								<InputJam v-model="form.waktuMulai" aria-label="Waktu mulai" />
								<span class="text-sm text-muted">s.d.</span>
								<InputJam v-model="form.waktuSelesai" aria-label="Waktu selesai" />
								<USelect v-model="form.zona" :items="ZONA" class="w-24" aria-label="Zona waktu" />
							</div>
						</UFormField>
					</div>
				</UCard>

				<UCard>
					<template #header>
						<p class="font-medium">
							Narasumber
						</p>
					</template>
					<div class="space-y-3">
						<div v-for="(n, i) in form.narasumber" :key="n.id" class="grid sm:grid-cols-[1.4fr_1fr_1fr_1fr_auto] gap-2 items-start">
							<UInput v-model="n.nama" placeholder="Nama lengkap dan gelar" :aria-label="`Nama narasumber ${i + 1}`" />
							<UInput v-model="n.nip" placeholder="NIP (bila ada)" :aria-label="`NIP narasumber ${i + 1}`" />
							<UInput v-model="n.jabatan" placeholder="Jabatan, mis. Pengawas" :aria-label="`Jabatan narasumber ${i + 1}`" />
							<UInput v-model="n.instansi" placeholder="Instansi" :aria-label="`Instansi narasumber ${i + 1}`" />
							<UButton color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Hapus narasumber" :disabled="form.narasumber.length === 1" @click="form.narasumber.splice(i, 1)" />
							<UInput v-model="n.materi" :placeholder="`Materi (kosong = ${form.tema || 'tema'})`" class="sm:col-span-4" :aria-label="`Materi narasumber ${i + 1}`" />
						</div>
					</div>
					<UButton class="mt-3" size="sm" color="neutral" variant="outline" icon="i-lucide-plus" @click="form.narasumber.push(narasumberKosong())">
						Tambah narasumber
					</UButton>
				</UCard>

				<UCard>
					<template #header>
						<p class="font-medium">
							Surat permohonan narasumber & undangan peserta
						</p>
					</template>
					<div class="grid sm:grid-cols-2 gap-3">
						<UFormField label="Nomor permohonan narasumber">
							<UInput v-model="form.nomorPermohonan" :placeholder="`000.1.5/12/SDN1/${year}`" class="w-full" />
							<PenomoranAmbilNomor v-model:nomor="form.nomorPermohonan" :sumber="`iht:${selectedKey}:permohonan`" urutan="permohonan-narasumber" perihal="Permohonan Narasumber" :tgl-surat="form.tanggalSurat" :tujuan="namaNarsum || 'Narasumber'" class="mt-1.5" />
						</UFormField>
						<UFormField label="Nomor undangan peserta">
							<UInput v-model="form.nomorUndangan" :placeholder="`000.1.5/13/SDN1/${year}`" class="w-full" />
							<PenomoranAmbilNomor v-model:nomor="form.nomorUndangan" :sumber="`iht:${selectedKey}:undangan`" urutan="undangan-rapat" :perihal="`Undangan ${form.namaKegiatan}`" :tgl-surat="form.tanggalSurat" :tujuan="form.kepada" class="mt-1.5" />
						</UFormField>
						<UFormField label="Tanggal surat" :hint="hariDari(form.tanggalSurat)">
							<InputTanggal v-model="form.tanggalSurat" />
						</UFormField>
						<UFormField label="Undangan kepada Yth.">
							<UInput v-model="form.kepada" class="w-full" />
						</UFormField>
					</div>
				</UCard>

				<UCard>
					<template #header>
						<div class="flex items-center justify-between gap-2">
							<p class="font-medium">
								Jadwal acara
							</p>
							<UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-wand-sparkles" @click="susunUlang">
								Susun ulang dari jam & narasumber
							</UButton>
						</div>
					</template>
					<div class="space-y-2">
						<div v-for="(b, i) in form.jadwal" :key="i" class="grid grid-cols-[auto_auto_1fr_1fr_auto] items-center gap-2">
							<InputJam v-model="b.mulai" :aria-label="`Mulai sesi ${i + 1}`" />
							<InputJam v-model="b.selesai" :aria-label="`Selesai sesi ${i + 1}`" />
							<UInput v-model="b.kegiatan" placeholder="Kegiatan" :aria-label="`Kegiatan sesi ${i + 1}`" />
							<UInput v-model="b.pengisi" placeholder="Pengisi / penanggung jawab" :aria-label="`Pengisi sesi ${i + 1}`" />
							<UButton size="xs" color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Hapus sesi" @click="form.jadwal.splice(i, 1)" />
						</div>
					</div>
					<UButton class="mt-3" size="sm" color="neutral" variant="outline" icon="i-lucide-plus" @click="tambahSesi">
						Tambah sesi
					</UButton>
				</UCard>

				<UCard>
					<template #header>
						<div class="flex items-center justify-between gap-2">
							<p class="font-medium">
								Peserta · {{ hadirIds.size }} orang
							</p>
							<UButton v-if="guru.length" size="xs" color="neutral" variant="ghost" @click="toggleSemua">
								{{ hadirIds.size === guru.length ? "Kosongkan" : "Pilih semua" }}
							</UButton>
						</div>
					</template>
					<p v-if="!guru.length" class="text-sm">
						Daftar guru masih kosong.
						<NuxtLink to="/lainnya/pengaturan" class="text-primary underline">
							Isi di menu Pengaturan
						</NuxtLink>.
					</p>
					<div v-else class="grid sm:grid-cols-2 gap-x-4 gap-y-2">
						<UCheckbox
							v-for="g in guru"
							:key="g.id"
							:model-value="hadirIds.has(g.id)"
							:label="g.nama"
							:description="peranGuru(g)"
							@update:model-value="(v) => setHadir(g.id, !!v)"
						/>
					</div>
					<p v-if="porsi" class="mt-3 text-xs" :class="porsi === jumlahOrang ? 'text-muted' : 'text-warning'">
						Konsumsi di BKU: {{ angka(porsi) }} {{ satuanPorsi }} · peserta + narasumber: {{ jumlahOrang }} orang.
					</p>
				</UCard>

				<UCard>
					<template #header>
						<div class="flex items-center justify-between gap-2">
							<p class="font-medium">
								Berita acara & laporan kegiatan
							</p>
							<UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-wand-sparkles" @click="isiDariTema">
								Isi ulang dari tema
							</UButton>
						</div>
					</template>
					<div class="grid sm:grid-cols-3 gap-3">
						<UFormField label="Nomor berita acara" class="sm:col-span-3">
							<UInput v-model="form.nomorBa" :placeholder="`000.1.5/BA.14/SDN1/${year}`" class="w-full sm:w-1/2" />
							<PenomoranAmbilNomor v-model:nomor="form.nomorBa" :sumber="`iht:${selectedKey}:ba`" urutan="ba-rapat" :perihal="`Berita Acara ${form.namaKegiatan}`" :tgl-surat="form.tanggal" jenis-naskah="berita-acara" class="mt-1.5" />
						</UFormField>
						<UFormField label="Ketua pelaksana" class="sm:col-span-2">
							<div class="flex gap-2">
								<UInput v-model="form.ketua" placeholder="Guru yang menjadi ketua pelaksana" class="flex-1" />
								<UDropdownMenu v-if="guru.length" :items="ketuaMenu" :content="{ align: 'end' }">
									<UButton color="neutral" variant="outline" icon="i-lucide-users-round" trailing-icon="i-lucide-chevron-down">
										Pilih
									</UButton>
								</UDropdownMenu>
							</div>
						</UFormField>
						<UFormField label="NIP ketua pelaksana">
							<UInput v-model="form.nipKetua" class="w-full" />
						</UFormField>
						<UFormField label="Latar belakang" class="sm:col-span-3">
							<UTextarea v-model="form.latarBelakang" :rows="3" autoresize class="w-full" />
						</UFormField>
						<UFormField label="Tujuan" hint="Satu poin per baris" class="sm:col-span-3">
							<UTextarea v-model="form.tujuan" :rows="3" autoresize class="w-full" />
						</UFormField>
						<UFormField label="Hasil kegiatan" hint="Satu poin per baris" class="sm:col-span-3">
							<UTextarea v-model="form.hasil" :rows="4" autoresize class="w-full" />
						</UFormField>
						<UFormField label="Rencana tindak lanjut" hint="Satu poin per baris" class="sm:col-span-3">
							<UTextarea v-model="form.tindakLanjut" :rows="3" autoresize class="w-full" />
						</UFormField>
					</div>
				</UCard>

				<UCard>
					<template #header>
						<p class="font-medium">
							Dokumen yang dicetak
						</p>
					</template>
					<div class="flex flex-wrap gap-x-6 gap-y-2">
						<UCheckbox
							v-for="d in DOKUMEN_IHT"
							:key="d.value"
							:model-value="jenis.includes(d.value)"
							:label="d.label"
							@update:model-value="(v) => toggleJenis(d.value, !!v)"
						/>
					</div>
					<p class="mt-3 text-xs text-muted">
						Permohonan narasumber dicetak satu lembar per narasumber. Honor narasumber dibuat di menu Surat BOSP (honorarium).
					</p>
				</UCard>
			</div>
			<div v-else class="py-16 text-center text-muted">
				Pilih belanja konsumsi IHT / workshop di sebelah kiri, atau klik <strong>Buat manual</strong> bila belanjanya tidak ada di BKU.
			</div>
		</div>

		<UModal v-model:open="konfirmasiHapus" title="Hapus isian manual?">
			<template #body>
				<p class="text-sm">
					Isian <strong>{{ form?.namaKegiatan }} {{ form?.tema }}</strong> akan dihapus dari Lajur. Dokumen yang sudah dicetak tidak terpengaruh.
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

<script lang="ts" setup>
	import type { DropdownMenuItem } from "@nuxt/ui";
	import Dokumen from "~/components/Print/Iht/Dokumen.vue";

	const { open: openPrint } = usePrint();

	const ZONA = ["WIB", "WITA", "WIT"];

	const {
		connected,
		year,
		guru,
		saved,
		loading,
		saving,
		error,
		month,
		search,
		hanyaCocok,
		selectedKey,
		selected,
		form,
		manual,
		filtered,
		namaKegiatanArkas,
		pengaturan,
		daftarManual,
		tersimpanSekarang,
		buatManual,
		bukaManual,
		pick,
		reset,
		save,
		hapus
	} = useGeneratorBelanja<IhtData>({
		setting: settingIht,
		cocok: (g) => isKegiatanIht(g),
		pesanSimpan: "Dokumen IHT tersimpan",
		buat: (g, tersimpan, ctx) => {
			const bawaan = ihtBawaan(g, {
				kepalaSekolah: ctx.pejabat?.kepalaSekolah,
				nipKepalaSekolah: ctx.pejabat?.nipKepalaSekolah,
				guruIds: ctx.guru.map((x) => x.id)
			});
			if (!tersimpan) return bawaan;
			const ids = new Set(ctx.guru.map((x) => x.id));
			return { ...bawaan, ...tersimpan, peserta: tersimpan.peserta.filter((id) => ids.has(id)) };
		}
	});

	// Isian manual: tanpa belanja BKU, disimpan bersama isian lain dengan kunci berawalan "manual-".
	const isianManual = (tersimpan?: IhtData): IhtData => {
		const kosong = ihtBawaan({ tanggal: tanggalHariIni(), uraian: "", items: [] }, {
			kepalaSekolah: pengaturan.value?.pejabat.kepalaSekolah,
			guruIds: guru.value.map((x) => x.id)
		});
		if (!tersimpan) return kosong;
		const ids = new Set(guru.value.map((x) => x.id));
		return { ...kosong, ...tersimpan, peserta: tersimpan.peserta.filter((id) => ids.has(id)) };
	};
	const itemManual = computed(() => daftarManual.value.map(({ key, data }) => ({
		key,
		judul: `${data.namaKegiatan} ${data.tema}`.trim(),
		keterangan: `${tanggalId(data.tanggal)} · ${data.peserta.length} peserta`
	})));
	const konfirmasiHapus = ref(false);
	const hapusManual = async () => {
		if (selectedKey.value && await hapus(selectedKey.value)) konfirmasiHapus.value = false;
	};

	const jenis = ref<JenisDokumenIht[]>(DOKUMEN_IHT.map((d) => d.value));
	const toggleJenis = (j: JenisDokumenIht, on: boolean) => {
		jenis.value = DOKUMEN_IHT.map((d) => d.value).filter((v) => (v === j ? on : jenis.value.includes(v)));
	};

	const jenisKegiatanItems = computed(() =>
		form.value && !JENIS_KEGIATAN_IHT.includes(form.value.namaKegiatan) ? [...JENIS_KEGIATAN_IHT, form.value.namaKegiatan] : JENIS_KEGIATAN_IHT);

	/** Jumlah porsi konsumsi di BKU (volume terbesar), sebagai pembanding jumlah orang. */
	const itemPorsi = computed(() => selected.value?.items.reduce<NotaItem | null>((max, i) => ((i.volume ?? 0) > (max?.volume ?? 0) ? i : max), null) ?? null);
	const porsi = computed(() => itemPorsi.value?.volume ?? 0);
	const satuanPorsi = computed(() => itemPorsi.value?.satuan ?? "porsi");

	const hadirIds = computed(() => new Set(form.value?.peserta ?? []));
	const namaNarsum = computed(() => form.value?.narasumber.map((n) => n.nama.trim()).filter(Boolean).join(", ") ?? "");
	const jumlahOrang = computed(() => hadirIds.value.size + (form.value?.narasumber.filter((n) => n.nama.trim()).length ?? 0));

	const setHadir = (id: string, hadir: boolean) => {
		if (!form.value) return;
		form.value.peserta = guru.value.map((g) => g.id).filter((x) => (x === id ? hadir : hadirIds.value.has(x)));
	};
	const toggleSemua = () => {
		if (form.value) form.value.peserta = hadirIds.value.size === guru.value.length ? [] : guru.value.map((g) => g.id);
	};

	const ketuaMenu = computed<DropdownMenuItem[]>(() => guru.value.map((g) => ({
		label: g.nama,
		onSelect: () => {
			if (!form.value) return;
			form.value.ketua = g.nama;
			form.value.nipKetua = g.nip;
		}
	})));

	/** Ganti tema: kolom laporan yang masih sama dengan isi otomatis tema lama ikut diperbarui. */
	const gantiTema = (tema: string) => {
		if (!form.value) return;
		const lama = isiIht(form.value.tema);
		const baru = isiIht(tema);
		for (const k of KOLOM_ISI_IHT) {
			if (form.value[k].trim() === lama[k].trim()) form.value[k] = baru[k];
		}
		form.value.tema = tema;
	};
	const isiDariTema = () => {
		if (form.value) Object.assign(form.value, isiIht(form.value.tema));
	};
	const temaMenu = computed<DropdownMenuItem[]>(() => TEMA_IHT.map((t) => ({ label: t, onSelect: () => gantiTema(t) })));

	const susunUlang = () => {
		if (form.value) form.value.jadwal = susunJadwal(form.value, pengaturan.value?.pejabat.kepalaSekolah ?? "");
	};
	const tambahSesi = () => {
		if (!form.value) return;
		const akhir = form.value.jadwal.at(-1)?.selesai ?? form.value.waktuMulai;
		form.value.jadwal.push({ mulai: akhir, selesai: akhir, kegiatan: "", pengisi: "" });
	};

	const print = async () => {
		if (!form.value || (!selected.value && !manual.value)) return;
		await save(true);
		openPrint({
			title: `${form.value.namaKegiatan} ${form.value.tema}`.trim(),
			arsip: arsipBelanja(selected.value, `${form.value.namaKegiatan} ${form.value.tema}`.trim(), form.value.tanggal),
			component: Dokumen,
			props: { d: structuredClone(toRaw(form.value)), guru: toRaw(guru.value), jenis: [...jenis.value] }
		});
	};
</script>
