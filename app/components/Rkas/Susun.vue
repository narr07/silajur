<template>
	<div class="space-y-4">
		<!-- Ringkasan per langkah dan per tahap -->
		<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
			<UCard v-for="r in ringkasLangkah" :key="r.value" :ui="{ body: 'p-3 sm:p-3' }" class="cursor-pointer" :class="langkah === r.value ? 'ring-2 ring-primary' : ''" @click="langkah = r.value">
				<p class="text-xs text-muted flex items-center gap-1.5">
					<UIcon :name="r.icon" class="size-4" />
					{{ r.title }} · {{ r.items.length }} item
				</p>
				<p class="text-lg font-semibold tabular">
					{{ rupiah(r.total) }}
				</p>
				<p class="text-xs text-muted tabular">
					{{ TAHAP_BOSP.map((t, i) => `${t.label} ${angka(r.tahap[i] ?? 0)}`).join(" · ") }}
				</p>
			</UCard>
		</div>

		<UStepper v-model="langkah" :items="langkahItems" :linear="false" size="sm">
			<template #content="{ item }">
				<p class="text-sm text-muted mb-3">
					{{ item.keterangan }}
				</p>

				<!-- 1. Belanja modal -->
				<div v-if="item.value === 'modal'" class="space-y-3">
					<div class="flex justify-end">
						<UButton icon="i-lucide-plus" @click="emit('edit', {})">
							Tambah belanja modal
						</UButton>
					</div>
					<RkasSusunDaftar :items="perLangkah.modal" empty="Belum ada belanja modal (rekening 5.2.x)." @edit="(it) => emit('edit', it)" />
				</div>

				<!-- 2. Belanja rutin bulanan -->
				<div v-else-if="item.value === 'bulanan'" class="space-y-3">
					<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
						<div v-for="p in POLA_BULANAN" :key="p.id" class="rounded-md border border-default p-3 flex items-start gap-3">
							<UIcon :name="p.icon" class="size-5 text-primary shrink-0 mt-0.5" />
							<div class="flex-1 min-w-0">
								<p class="font-medium text-sm">
									{{ p.label }}
								</p>
								<p class="text-xs" :class="adaBulanan(p.id).length ? 'text-success' : 'text-muted'">
									{{ adaBulanan(p.id).length ? `Sudah ada ${adaBulanan(p.id).length} item · ${rupiah(adaBulanan(p.id).reduce((s, i) => s + jumlahItem(i), 0))}` : "Belum ada" }}
								</p>
							</div>
							<UButton size="xs" color="neutral" variant="outline" icon="i-lucide-plus" @click="bukaBulanan(p)">
								Tambah
							</UButton>
						</div>
					</div>
					<RkasSusunDaftar :items="perLangkah.bulanan" empty="Belum ada belanja rutin bulanan." @edit="(it) => emit('edit', it)" />
				</div>

				<!-- 3. Lomba PMBK -->
				<div v-else-if="item.value === 'lomba'" class="space-y-3">
					<UAlert
						v-if="!lomba.length"
						color="neutral"
						variant="subtle"
						icon="i-lucide-trophy"
						title="Daftar cabang lomba belum ada"
						description="Isi cabang lomba PMBK (kelompok, cabang, peserta, biaya kegiatan) di Aturan anggaran, atau impor lembar PMBK dari Excel kecamatan."
						:actions="[{ label: 'Buka Aturan anggaran', to: '/penganggaran/aturan', color: 'neutral', variant: 'outline', size: 'xs' }]"
					/>
					<template v-else>
						<div class="flex flex-wrap items-end gap-3">
							<UFormField label="Bulan lomba">
								<USelect v-model="lombaOpsi.bulan" :items="opsiBulan" class="w-36" />
							</UFormField>
							<UFormField label="Transport per orang">
								<UInputNumber v-model="lombaOpsi.transport" :min="0" :step="5000" locale="id-ID" class="w-40" />
							</UFormField>
							<UFormField label="Kode kegiatan">
								<USelectMenu v-model="lombaOpsi.kodeKegiatan" :items="opsiKegiatan" value-key="value" :filter-fields="['label', 'description']" class="w-40" :ui="{ content: 'min-w-[28rem]' }" />
							</UFormField>
							<UFormField label="Rekening">
								<USelectMenu v-model="lombaOpsi.kodeRekening" :items="opsiRekening" value-key="value" :filter-fields="['label', 'description']" placeholder="Pilih rekening" class="w-56" :ui="{ content: 'min-w-[32rem]' }" />
							</UFormField>
						</div>
						<div class="grid lg:grid-cols-2 gap-3">
							<div v-for="k in isianLomba" :key="k.kelompok" class="rounded-md border border-default p-3 space-y-2">
								<div class="flex items-center justify-between gap-2">
									<p class="font-medium">
										{{ k.kelompok }}
									</p>
									<p class="text-xs text-muted tabular">
										{{ rupiah(totalLomba([ikutSaja(k)], lombaOpsi.transport)) }}
									</p>
								</div>
								<div v-for="c in k.cabang" :key="c.nama" class="flex items-center gap-2 text-sm">
									<UCheckbox v-model="c.ikut" :label="c.nama" class="flex-1" />
									<span class="text-xs text-muted tabular">{{ angka(c.tarif) }}</span>
									<UInputNumber v-model="c.peserta" :min="0" :max="50" size="xs" class="w-24" :disabled="!c.ikut" aria-label="Peserta" />
								</div>
								<div class="flex items-center gap-2 text-sm pt-1 border-t border-default">
									<span class="flex-1 text-muted">Pendamping</span>
									<UInputNumber v-model="k.pendamping" :min="0" :max="50" size="xs" class="w-24" aria-label="Pendamping" />
								</div>
							</div>
						</div>
						<div class="flex flex-wrap items-center justify-between gap-3 rounded-md bg-elevated/50 p-3">
							<div class="text-sm space-y-0.5">
								<p>
									Lomba dipilih: <b class="tabular">{{ rupiah(totalLombaDipilih) }}</b> ({{ itemLombaBaru.length }} item)
								</p>
								<p v-if="targetLomba" class="text-xs" :class="totalLombaDipilih + totalLombaAda > targetLomba ? 'text-warning' : 'text-muted'">
									Target kecamatan {{ angka(totalSiswa(detail.draft.siswa ?? [])) }} siswa × {{ rupiah(iuranLomba ?? 0) }} = {{ rupiah(targetLomba) }} · sudah di draft {{ rupiah(totalLombaAda) }}
								</p>
								<p v-else-if="iuranLomba" class="text-xs text-muted">
									Isi data siswa draft untuk melihat target iuran lomba ({{ rupiah(iuranLomba) }} per siswa).
								</p>
							</div>
							<UButton icon="i-lucide-plus" :disabled="!itemLombaBaru.length" :loading="sibuk" @click="tambahLomba">
								Tambah ke draft
							</UButton>
						</div>
					</template>
					<RkasSusunDaftar :items="perLangkah.lomba" empty="Belum ada item lomba di draft." @edit="(it) => emit('edit', it)" />
				</div>

				<!-- 4. Kegiatan lainnya -->
				<div v-else-if="item.value === 'lainnya'" class="space-y-3">
					<div class="flex justify-end">
						<UButton icon="i-lucide-plus" @click="emit('edit', {})">
							Tambah item
						</UButton>
					</div>
					<RkasSusunDaftar :items="perLangkah.lainnya" empty="Belum ada kegiatan lainnya." @edit="(it) => emit('edit', it)" />
				</div>

				<!-- 5. Seimbangkan Tahap I dan II -->
				<div v-else class="space-y-3">
					<UAlert
						v-if="!hitung"
						color="neutral"
						variant="subtle"
						icon="i-lucide-info"
						title="Pagu belum diketahui"
						description="Isi pagu draft (menu ⋯ → Pagu draft) untuk menghitung sisa Tahap I dan Tahap II."
					/>
					<UAlert
						v-else-if="hitung.seimbang"
						color="success"
						variant="subtle"
						icon="i-lucide-circle-check"
						title="Tahap I dan Tahap II sudah pas dengan pagu"
					/>
					<template v-else>
						<div class="flex flex-wrap items-end gap-3">
							<UFormField label="Tahap">
								<USelect v-model="tahapDipilih" :items="opsiTahap" class="w-72" />
							</UFormField>
							<UFormField v-if="tahap && tahap.sisa > 0" label="Bulan item baru">
								<USelect v-model="bulanBaru" :items="opsiBulanTahap" class="w-36" />
							</UFormField>
						</div>

						<template v-if="tahap">
							<!-- Usulan ubah volume -->
							<section class="space-y-2">
								<h3 class="text-sm font-semibold">
									{{ tahap.sisa > 0 ? "Tambah volume item yang harganya pas" : "Kurangi volume item yang harganya pas" }}
								</h3>
								<p class="text-xs text-muted">
									Selisih {{ rupiah(Math.abs(tahap.sisa)) }} habis dibagi harga item ini (kelipatan), jadi tahapnya langsung pas.
								</p>
								<UTable :data="usulan" :columns="kolomUsulan" empty="Tidak ada item yang harganya membagi habis selisih ini." class="border border-default" :ui="{ td: 'py-1.5 text-sm', th: 'py-2 text-xs' }">
									<template #aksi-cell="{ row }">
										<UButton size="xs" icon="i-lucide-check" :loading="sibuk" @click="terapkan(row.original)">
											Terapkan
										</UButton>
									</template>
								</UTable>
							</section>

							<template v-if="tahap.sisa > 0">
								<div class="grid sm:grid-cols-2 gap-3">
									<UFormField label="Kode kegiatan item baru">
										<USelectMenu v-model="kodeBaru.kodeKegiatan" :items="opsiKegiatan" value-key="value" :filter-fields="['label', 'description']" placeholder="Pilih kegiatan" class="w-full" :ui="{ content: 'min-w-[28rem]' }" />
									</UFormField>
									<UFormField label="Rekening item baru">
										<USelectMenu v-model="kodeBaru.kodeRekening" :items="opsiRekening" value-key="value" :filter-fields="['label', 'description']" placeholder="Pilih rekening" class="w-full" :ui="{ content: 'min-w-[32rem]' }" />
									</UFormField>
								</div>

								<!-- Produk SIPLah -->
								<section class="space-y-2">
									<h3 class="text-sm font-semibold">
										Produk toko SIPLah yang harganya kelipatan sisa
									</h3>
									<div class="flex flex-wrap gap-2">
										<UInput v-model="kataSiplah" icon="i-lucide-search" placeholder="Saring nama produk (opsional), mis. kertas" class="w-72" @keydown.enter="cariSiplah" />
										<UButton color="neutral" variant="outline" icon="i-lucide-store" :loading="cariSiplahBusy" @click="cariSiplah">
											Cari produk
										</UButton>
									</div>
									<UTable v-if="produkSiplah" :data="produkSiplah" :columns="kolomSiplah" empty="Belum ada produk dari toko terdaftar yang harganya membagi habis sisa ini. Sinkronkan toko di menu SIPLah, atau pakai fotokopi/penyeimbang di bawah." class="border border-default max-h-80" sticky :ui="{ td: 'py-1.5 text-sm', th: 'py-2 text-xs' }">
										<template #nama-cell="{ row }">
											<p class="whitespace-normal">
												{{ row.original.produk.nama }}
											</p>
											<p class="text-xs text-muted">
												{{ row.original.toko }}
											</p>
										</template>
										<template #aksi-cell="{ row }">
											<UButton size="xs" icon="i-lucide-plus" :loading="sibuk" @click="tambahProduk(row.original)">
												Tambah
											</UButton>
										</template>
									</UTable>
								</section>

								<!-- Fotokopi -->
								<section class="space-y-2">
									<h3 class="text-sm font-semibold">
										Fotokopi
									</h3>
									<div class="flex flex-wrap items-end gap-3">
										<UFormField label="Harga per lembar">
											<UInputNumber v-model="hargaLembar" :min="50" :step="25" locale="id-ID" class="w-36" />
										</UFormField>
										<p class="text-sm tabular pb-1.5">
											= <b>{{ angka(fotokopi.volume) }}</b> lembar
											<span v-if="fotokopi.lebih" class="text-warning">(sisa {{ rupiah(fotokopi.lebih) }} belum tertutup)</span>
										</p>
										<UButton class="ml-auto" icon="i-lucide-plus" :disabled="!fotokopi.volume" :loading="sibuk" @click="tambahFotokopi">
											Tambah fotokopi
										</UButton>
									</div>
									<p v-if="hargaPas.length" class="text-xs text-muted flex flex-wrap items-center gap-1">
										Harga per lembar yang pas:
										<UButton v-for="h in hargaPas" :key="h" size="xs" color="neutral" variant="soft" @click="hargaLembar = h">
											{{ angka(h) }}
										</UButton>
									</p>
								</section>

								<section class="flex flex-wrap items-center justify-between gap-2 rounded-md bg-elevated/50 p-3">
									<p class="text-sm text-muted">
										Atau tutup sisa {{ rupiah(tahap.sisa) }} dengan 1 paket penyeimbang di bulan terakhir {{ tahap.label }}.
									</p>
									<UButton color="neutral" variant="outline" icon="i-lucide-scale" @click="bukaPenyeimbang">
										Item penyeimbang
									</UButton>
								</section>
							</template>
						</template>
					</template>
				</div>
			</template>
		</UStepper>

		<!-- Tambah belanja bulanan -->
		<UModal v-model:open="bulananOpen" :title="`Tambah ${polaAktif?.label ?? ''}`" :ui="{ content: 'max-w-2xl' }">
			<template #body>
				<div v-if="polaAktif" class="space-y-3">
					<UFormField label="Uraian">
						<UInput v-model="bulananForm.uraian" class="w-full" />
					</UFormField>
					<div class="grid sm:grid-cols-2 gap-3">
						<UFormField label="Kode kegiatan">
							<USelectMenu v-model="bulananForm.kodeKegiatan" :items="opsiKegiatan" value-key="value" :filter-fields="['label', 'description']" class="w-full" :ui="{ content: 'min-w-[28rem]' }" />
						</UFormField>
						<UFormField label="Rekening">
							<USelectMenu v-model="bulananForm.kodeRekening" :items="opsiRekening" value-key="value" :filter-fields="['label', 'description']" placeholder="Pilih rekening" class="w-full" :ui="{ content: 'min-w-[32rem]' }" />
						</UFormField>
						<UFormField :label="polaAktif.jenis === 'tagihan' ? 'Tagihan per bulan' : polaAktif.jenis === 'orang' ? 'Honor per orang per bulan' : 'Harga per peserta'">
							<UInputNumber v-model="bulananForm.harga" :min="0" :step="1000" locale="id-ID" class="w-full" />
						</UFormField>
						<UFormField v-if="polaAktif.jenis !== 'tagihan'" :label="polaAktif.jenis === 'orang' ? 'Jumlah orang' : 'Peserta per pertemuan'">
							<UInputNumber v-model="bulananForm.volume" :min="1" class="w-full" />
						</UFormField>
					</div>
					<UFormField label="Bulan">
						<UCheckboxGroup v-model="bulananForm.bulan" :items="opsiBulan" orientation="horizontal" :ui="{ fieldset: 'flex-wrap gap-x-4 gap-y-1' }" />
					</UFormField>
					<p class="text-sm tabular">
						Jumlah: <b>{{ rupiah(jumlahItem(itemBulananBaru)) }}</b>
						<span class="text-muted">· {{ TAHAP_BOSP.map((t) => `${t.label} ${angka(jumlahRentang(itemBulananBaru, t.dari, t.sampai))}`).join(" · ") }}</span>
					</p>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="bulananOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :disabled="!bulananForm.harga || !bulananForm.bulan.length" :loading="sibuk" @click="simpanBulanan">
						Tambah
					</UButton>
				</div>
			</template>
		</UModal>
	</div>
</template>

<script lang="ts" setup>
	import type { StepperItem, TableColumn } from "@nuxt/ui";

	const props = defineProps<{
		detail: DraftDetail
		hitung: HitungPagu | null
		lomba: LombaRef[]
		iuranLomba: number | null
		opsiKegiatan: { label: string, value: string, description?: string }[]
	}>();
	const emit = defineEmits<{
		/** Simpan item (id kosong = item baru); `selesai` dipanggil setelah tersimpan. */
		simpan: [items: DraftItem[], pesan: string, selesai: () => void]
		/** Buka form item di halaman draft (item ada, atau isian awal item baru). */
		edit: [isi: Partial<DraftItem>]
	}>();
	const POLA_REK_LOMBA = /makanan dan minuman pada fasilitas pelayanan/i;
	const POLA_REK_MAMIN = /makanan dan minuman/i;
	const POLA_FOTOKOPI = /fotoc?opy|fotokopi|penggandaan/i;

	const toast = useToast();

	const sibuk = ref(false);
	const simpan = (items: (DraftItem | ItemBaru)[], pesan: string) => new Promise<void>((resolve) => {
		sibuk.value = true;
		emit("simpan", items.map((it) => ({ id: "", urutan: 0, ...it })), pesan, () => {
			sibuk.value = false;
			resolve();
		});
	});

	// ---- Langkah ----
	type Langkah = LangkahSusun | "seimbang";
	const langkah = ref<Langkah>("modal");
	const LANGKAH: { value: LangkahSusun, title: string, icon: string, keterangan: string }[] = [
		{ value: "modal", title: "Belanja modal", icon: "i-lucide-package", keterangan: "Susun belanja modal dulu (rekening 5.2.x: peralatan, buku, gedung) karena nilainya besar dan menentukan sisa anggaran." },
		{ value: "bulanan", title: "Rutin bulanan", icon: "i-lucide-calendar-sync", keterangan: "Belanja yang muncul tiap bulan: listrik, internet, langganan, honor, dan konsumsi KKG." },
		{ value: "lomba", title: "Lomba PMBK", icon: "i-lucide-trophy", keterangan: "Pilih cabang lomba yang diikuti; biaya kegiatan, transport peserta, dan pendamping dihitung seperti kertas kerja kecamatan." },
		{ value: "lainnya", title: "Kegiatan lainnya", icon: "i-lucide-list", keterangan: "Kegiatan pembelajaran, asesmen, pemeliharaan, ATK, dan lainnya. Bisa juga dari matriks kegiatan di tab Pemetaan anggaran." }
	];
	const perLangkah = computed(() => {
		const hasil: Record<LangkahSusun, DraftItem[]> = { modal: [], bulanan: [], lomba: [], lainnya: [] };
		for (const it of props.detail.items) hasil[langkahItem(it)].push(it);
		return hasil;
	});
	const langkahItems = computed<(StepperItem & { value: Langkah, keterangan: string })[]>(() => [
		...LANGKAH.map((l) => ({ ...l, description: `${perLangkah.value[l.value].length} item` })),
		{
			value: "seimbang",
			title: "Seimbangkan",
			icon: "i-lucide-scale",
			description: props.hitung ? (props.hitung.seimbang ? "pas" : "belum pas") : "tanpa pagu",
			keterangan: "Lengkapi sampai belanja Tahap I (Jan–Jun) dan Tahap II (Jul–Des) masing-masing sama dengan pagu tahapnya."
		}
	]);

	const ringkasLangkah = computed(() => LANGKAH.map((l) => {
		const items = perLangkah.value[l.value];
		return {
			...l,
			items,
			total: items.reduce((s, i) => s + jumlahItem(i), 0),
			tahap: TAHAP_BOSP.map((t) => items.reduce((s, i) => s + jumlahRentang(i, t.dari, t.sampai), 0))
		};
	}));

	// ---- Pilihan kode ----
	const refRek = computed(() => refRekening(props.detail.rekeningNames));
	const opsiRekening = computed(() => refRek.value.map((r) => ({ label: r.kode, value: r.kode, description: r.uraian })));
	const opsiBulan = BULAN.map((b, i) => ({ label: b, value: String(i) }));

	// ---- Bulanan ----
	const adaBulanan = (id: string) => perLangkah.value.bulanan.filter((i) => polaItem(i)?.id === id);
	const bulananOpen = ref(false);
	const polaAktif = ref<PolaBulanan | null>(null);
	const bulananForm = reactive({ uraian: "", kodeKegiatan: "" as string | undefined, kodeRekening: undefined as string | undefined, harga: 0, volume: 1, bulan: [] as string[] });
	const bukaBulanan = (p: PolaBulanan) => {
		polaAktif.value = p;
		// Harga bawaan dari item sejenis yang sudah ada.
		const ada = adaBulanan(p.id)[0];
		Object.assign(bulananForm, {
			uraian: p.uraian,
			kodeKegiatan: ada?.kodeKegiatan ?? p.kegiatan,
			kodeRekening: ada?.kodeRekening ?? cariRekening(refRek.value, p.rekening) ?? undefined,
			harga: ada?.hargaSatuan ?? 0,
			volume: p.volume,
			bulan: p.bulan.map(String)
		});
		bulananOpen.value = true;
	};
	const itemBulananBaru = computed(() => {
		const p = polaAktif.value ?? POLA_BULANAN[0]!;
		return itemBulanan(p, {
			uraian: bulananForm.uraian,
			harga: bulananForm.harga || 0,
			volume: p.jenis === "tagihan" ? 1 : bulananForm.volume || 0,
			bulan: bulananForm.bulan.map(Number),
			kodeKegiatan: bulananForm.kodeKegiatan || null,
			kodeRekening: bulananForm.kodeRekening ?? null
		});
	});
	const simpanBulanan = async () => {
		if (!polaAktif.value) return;
		await simpan([itemBulananBaru.value], `${polaAktif.value.label} ditambahkan`);
		bulananOpen.value = false;
	};

	// ---- Lomba ----
	type CabangIsian = LombaRef & { ikut: boolean };
	const isianLomba = ref<{ kelompok: string, cabang: CabangIsian[], pendamping: number }[]>([]);
	watch(() => props.lomba, (daftar) => {
		isianLomba.value = kelompokkanLomba(daftar).map((k) => {
			const cabang = k.cabang.map((c) => ({ ...c, ikut: c.peserta > 0, peserta: c.peserta || 1 }));
			return { kelompok: k.kelompok, cabang, pendamping: cabang.some((c) => c.ikut) ? 1 : 0 };
		});
	}, { immediate: true });
	const ikutSaja = (k: { kelompok: string, cabang: CabangIsian[], pendamping: number }): IsianLomba => {
		const cabang = k.cabang.filter((c) => c.ikut);
		return { kelompok: k.kelompok, cabang, pendamping: cabang.length ? k.pendamping : 0 };
	};
	const rekeningLomba = () => cariRekening(refRek.value, POLA_REK_LOMBA) ?? cariRekening(refRek.value, POLA_REK_MAMIN) ?? undefined;
	const lombaOpsi = reactive({ bulan: "9", transport: TRANSPORT_LOMBA, kodeKegiatan: KODE_LOMBA as string | undefined, kodeRekening: undefined as string | undefined });
	watch(refRek, () => {
		lombaOpsi.kodeRekening ??= rekeningLomba();
	}, { immediate: true });
	const isianDipilih = computed(() => isianLomba.value.map(ikutSaja).filter((k) => k.cabang.length));
	const itemLombaBaru = computed(() => isianDipilih.value.flatMap((k) => itemLomba(k, {
		bulan: Number(lombaOpsi.bulan),
		transport: lombaOpsi.transport || 0,
		kodeKegiatan: lombaOpsi.kodeKegiatan || null,
		kodeRekening: lombaOpsi.kodeRekening ?? null
	})));
	const totalLombaDipilih = computed(() => itemLombaBaru.value.reduce((s, i) => s + jumlahItem(i), 0));
	const totalLombaAda = computed(() => perLangkah.value.lomba.reduce((s, i) => s + jumlahItem(i), 0));
	const targetLomba = computed(() => {
		const siswa = totalSiswa(props.detail.draft.siswa ?? []);
		return props.iuranLomba && siswa ? siswa * props.iuranLomba : 0;
	});
	const tambahLomba = async () => {
		const sudah = new Set(perLangkah.value.lomba.map((i) => i.uraian.trim().toLowerCase()));
		const ganda = itemLombaBaru.value.filter((i) => sudah.has(i.uraian.toLowerCase()));
		if (ganda.length) toast.add({ title: `${ganda.length} item lomba sudah ada di draft`, description: "Item yang sama ditambahkan lagi; hapus yang lama bila tidak perlu.", color: "warning" });
		await simpan(itemLombaBaru.value, `${itemLombaBaru.value.length} item lomba ditambahkan`);
	};

	// ---- Seimbangkan ----
	const tahapDipilih = ref("0");
	const kataSiplah = ref("");
	const produkSiplah = ref<ProdukKelipatan[] | null>(null);
	const opsiTahap = computed(() => (props.hitung?.tahap ?? []).map((t, i) => ({
		label: `${t.label}: ${t.sisa === 0 ? "pas" : t.sisa > 0 ? `sisa ${rupiah(t.sisa)}` : `lebih ${rupiah(-t.sisa)}`}`,
		value: String(i)
	})));
	// Pilih otomatis tahap yang belum pas.
	watch(() => props.hitung?.tahap.map((t) => t.sisa).join(","), () => {
		const tahap = props.hitung?.tahap ?? [];
		if (tahap[Number(tahapDipilih.value)]?.sisa === 0) {
			const i = tahap.findIndex((t) => t.sisa !== 0);
			if (i >= 0) tahapDipilih.value = String(i);
		}
	}, { immediate: true });
	const tahap = computed(() => props.hitung?.tahap[Number(tahapDipilih.value)] ?? null);
	const bulanBaru = ref("5");
	const opsiBulanTahap = computed(() => (tahap.value ? opsiBulan.slice(tahap.value.dari, tahap.value.sampai + 1) : []));
	watch(tahap, (t, lama) => {
		if (t && t.label !== lama?.label) bulanBaru.value = String(t.sampai);
		produkSiplah.value = null;
	});

	const usulan = computed(() => (tahap.value ? usulanVolume(props.detail.items, tahap.value) : []));
	const kolomUsulan: TableColumn<UsulanVolume>[] = [
		{ id: "uraian", header: "Item", cell: ({ row }) => row.original.item.uraian, meta: { class: { td: "whitespace-normal min-w-56" } } },
		{ id: "harga", header: "Harga", cell: ({ row }) => angka(row.original.item.hargaSatuan), meta: { class: { th: "text-right", td: "text-right tabular" } } },
		{ id: "ubah", header: "Ubah volume", cell: ({ row }) => `${row.original.ubah > 0 ? "+" : ""}${angka(row.original.ubah)} ${row.original.item.satuan ?? ""} di ${BULAN[row.original.bulan]}`, meta: { class: { td: "whitespace-nowrap" } } },
		{ id: "aksi", header: "", meta: { class: { td: "text-right" } } }
	];
	const terapkan = (u: UsulanVolume) => simpan([terapkanUsulan(u)], `Volume ${u.item.uraian} diubah`);

	const kodeBaru = reactive<{ kodeKegiatan: string | undefined, kodeRekening: string | undefined }>({ kodeKegiatan: undefined, kodeRekening: undefined });
	watch(() => props.detail.draft.id, () => {
		const k = kodePenyeimbang(props.detail.items);
		kodeBaru.kodeKegiatan = k.kodeKegiatan ?? undefined;
		kodeBaru.kodeRekening = k.kodeRekening ?? undefined;
	}, { immediate: true });
	const isiBaru = (uraian: string, satuan: string, harga: number, volume: number) => itemSatuBulan({
		uraian,
		satuan,
		harga,
		volume,
		bulan: Number(bulanBaru.value),
		kodeKegiatan: kodeBaru.kodeKegiatan ?? null,
		kodeRekening: kodeBaru.kodeRekening ?? null
	});

	// Produk SIPLah
	const cariSiplahBusy = ref(false);
	const cariSiplah = async () => {
		if (!tahap.value || tahap.value.sisa <= 0) return;
		cariSiplahBusy.value = true;
		try {
			produkSiplah.value = await api.siplahProdukKelipatan(tahap.value.sisa, kataSiplah.value || null);
		} catch (err) {
			toast.add({ title: "Gagal mencari produk SIPLah", description: errorMessage(err), color: "error" });
		} finally {
			cariSiplahBusy.value = false;
		}
	};
	const kolomSiplah: TableColumn<ProdukKelipatan>[] = [
		{ id: "nama", header: "Produk", meta: { class: { td: "min-w-64" } } },
		{ id: "harga", header: "Harga", cell: ({ row }) => angka(row.original.produk.harga), meta: { class: { th: "text-right", td: "text-right tabular" } } },
		{ id: "volume", header: "Volume", cell: ({ row }) => `× ${angka(row.original.volume)}`, meta: { class: { th: "text-right", td: "text-right tabular" } } },
		{ id: "aksi", header: "", meta: { class: { td: "text-right" } } }
	];
	const tambahProduk = async (p: ProdukKelipatan) => {
		await simpan([isiBaru(p.produk.nama, "Buah", p.produk.harga, p.volume)], `${p.produk.nama} × ${angka(p.volume)} ditambahkan`);
		produkSiplah.value = null;
	};

	// Fotokopi
	const hargaLembar = ref(300);
	const fotokopi = computed(() => bagiSisa(tahap.value?.sisa ?? 0, hargaLembar.value || 0));
	const hargaPas = computed(() => hargaLembarPas(tahap.value?.sisa ?? 0));
	const tambahFotokopi = () => {
		const k = kodePenyeimbang(props.detail.items, POLA_FOTOKOPI);
		const it = isiBaru("Fotokopi", "Lembar", hargaLembar.value, fotokopi.value.volume);
		return simpan([{ ...it, kodeKegiatan: kodeBaru.kodeKegiatan ?? k.kodeKegiatan, kodeRekening: k.kodeRekening ?? kodeBaru.kodeRekening ?? null }], `Fotokopi ${angka(fotokopi.value.volume)} lembar ditambahkan`);
	};

	const bukaPenyeimbang = () => {
		const t = tahap.value;
		const isi = t && itemPenyeimbang(t);
		if (isi) emit("edit", { ...isi, kodeKegiatan: kodeBaru.kodeKegiatan ?? null, kodeRekening: kodeBaru.kodeRekening ?? null });
	};
</script>
