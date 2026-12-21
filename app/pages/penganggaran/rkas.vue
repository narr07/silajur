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
				<UButton icon="i-lucide-file-spreadsheet" color="neutral" variant="outline" :loading="bacaExcelBusy" @click="pilihExcel">
					Impor Excel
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
				description="Salin RKAS dari ARKAS (tahun ini atau tahun sebelumnya), impor kertas kerja RKAS dari Excel, atau mulai dari kosong, lalu ubah item, harga, dan volumenya di sini."
				:actions="[{ label: 'Draft baru', icon: 'i-lucide-file-plus', onClick: () => { createOpen = true } }, { label: 'Impor Excel', icon: 'i-lucide-file-spreadsheet', color: 'neutral', variant: 'outline', onClick: pilihExcel }]"
			/>

			<div v-else-if="detail" class="space-y-4 min-w-0">
				<p class="text-sm text-muted flex flex-wrap items-center gap-2">
					<UBadge :color="jenisColor[detail.draft.jenis]" variant="subtle" size="sm">
						{{ jenisLabel[detail.draft.jenis] }}
					</UBadge>
					<span>{{ detail.fundName || `Sumber dana ${detail.draft.sumberDana}` }}</span>
					<UButton size="xs" color="neutral" variant="link" icon="i-lucide-users" class="px-0" @click="bukaSiswa">
						{{ detail.draft.siswa ? `${totalSiswa(detail.draft.siswa)} siswa` : "Isi data siswa" }}
					</UButton>
					<span v-if="detail.parent">· dari "{{ detail.parent.nama }}"</span>
				</p>

				<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<div class="flex items-start justify-between gap-2">
							<p class="text-xs text-muted">
								Pagu
							</p>
							<UButton icon="i-lucide-pencil" size="xs" color="neutral" variant="ghost" aria-label="Ubah pagu" class="-mt-1 -mr-1" @click="bukaPagu" />
						</div>
						<p class="text-lg font-semibold tabular" :class="pagu ? '' : 'text-muted'">
							{{ pagu ? rupiah(pagu.jumlah) : "Belum ada" }}
						</p>
						<p class="text-xs text-muted">
							{{ paguKeterangan }}
						</p>
					</UCard>
					<UCard :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							Total draft
						</p>
						<p class="text-lg font-semibold tabular">
							{{ rupiah(total) }}
						</p>
						<p v-if="hitungTahap" class="text-xs" :class="hitungTahap.sisa === 0 ? 'text-success' : 'text-warning'">
							{{ teksSisa(hitungTahap.sisa) }}
						</p>
					</UCard>
					<UCard v-for="t in hitungTahap?.tahap ?? []" :key="t.label" :ui="{ body: 'p-3 sm:p-3' }">
						<p class="text-xs text-muted">
							{{ t.label }} ({{ BULAN[t.dari]?.slice(0, 3) }}–{{ BULAN[t.sampai]?.slice(0, 3) }})
						</p>
						<p class="text-lg font-semibold tabular">
							{{ rupiah(t.belanja) }}
						</p>
						<p class="text-xs" :class="t.sisa === 0 ? 'text-success' : 'text-warning'">
							dari {{ rupiah(t.pagu) }} · {{ teksSisa(t.sisa) }}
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
					v-if="hitungTahap && !hitungTahap.seimbang && reguler"
					color="warning"
					variant="subtle"
					icon="i-lucide-scale"
					title="Belanja per tahap belum sama dengan pagu tahap"
					:actions="aksiPenyeimbang"
				>
					<template #description>
						<p>BOSP disalurkan dua tahap masing-masing 50% pagu: Tahap I untuk belanja Januari–Juni, Tahap II Juli–Desember.</p>
						<ul class="mt-1 space-y-0.5">
							<li v-for="t in hitungTahap.tahap.filter((x) => x.sisa !== 0)" :key="t.label">
								<b>{{ t.label }}</b>: {{ teksSisa(t.sisa) }}. {{ t.sisa > 0 ? "Tambah belanja di bulan tahap ini" : "Kurangi atau geser belanja ke tahap lain" }}.
							</li>
						</ul>
					</template>
				</UAlert>
				<UAlert
					v-else-if="!pagu"
					color="neutral"
					variant="subtle"
					icon="i-lucide-info"
					title="Pagu belum diketahui"
					:description="`ARKAS belum punya anggaran ${detail.fundName || 'sumber dana ini'} tahun ${detail.draft.tahun}. Isi pagunya untuk mengecek keseimbangan Tahap I dan Tahap II.`"
					:actions="[{ label: 'Isi pagu', color: 'neutral', variant: 'outline', size: 'xs', onClick: bukaPagu }]"
				/>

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

				<RkasSusun
					v-if="tab === 'susun'"
					:detail="detail"
					:hitung="hitungTahap"
					:lomba="lombaAturan"
					:iuran-lomba="iuranLombaAturan"
					:opsi-kegiatan="opsiKodeKegiatan"
					@simpan="simpanItems"
					@edit="editDari"
				/>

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

				<div v-if="tab === 'item'" class="flex flex-wrap items-center gap-x-4 gap-y-2">
					<UInput v-model="search" icon="i-lucide-search" placeholder="Cari item..." class="w-72" />
					<USwitch v-if="jumlahBermasalah || hanyaBermasalah" v-model="hanyaBermasalah" :label="`Hanya yang perlu dicek dengan ARKAS (${jumlahBermasalah})`" />
					<p v-if="detail.tahunUraian && detail.tahunUraian !== detail.draft.tahun" class="text-xs text-muted">
						Daftar uraian {{ detail.draft.tahun }} belum ada di ARKAS komputer ini, jadi dicek dengan daftar {{ detail.tahunUraian }}.
					</p>
				</div>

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
					<template #volume-cell="{ row }">
						<p>{{ volume(row.original).toLocaleString("id-ID") }} {{ row.original.satuan ?? "" }}</p>
						<p v-if="row.original.rumusVolume" class="text-xs text-info flex items-center justify-end gap-1">
							<UIcon name="i-lucide-users" class="size-3.5 shrink-0" />
							{{ labelRumus(row.original.rumusVolume) }}
						</p>
					</template>
					<template #uraian-cell="{ row }">
						<p class="whitespace-normal">
							{{ row.original.uraian }}
						</p>
						<p class="text-xs text-muted whitespace-normal">
							{{ row.original.kodeKegiatan ? detail.kodeNames[row.original.kodeKegiatan] : "" }}
						</p>
						<UBadge v-if="masalahUraian(row.original)" color="warning" variant="subtle" size="sm" icon="i-lucide-triangle-alert" class="mt-1">
							{{ masalahUraian(row.original) }}
						</UBadge>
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

		<RkasCetakDokumen
			v-if="detail"
			v-model:open="cetakOpen"
			:items="detail.items"
			:pagu="pagu?.jumlah ?? null"
			:siswa="detail.draft.siswa"
			:year="detail.draft.tahun"
			:fund-label="detail.fundName"
			:nama="detail.draft.nama"
		/>

		<RkasImporExcel v-model:open="imporOpen" :data="hasilExcel" :year="year" @selesai="onImporSelesai" />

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

		<!-- Data siswa -->
		<UModal v-model:open="siswaOpen" title="Data siswa per kelas" description="Jumlah siswa sesuai Dapodik, dipakai untuk volume item berumus (buku, sampul rapor, fotokopi, dsb.). Pagu tetap mengikuti ARKAS.">
			<template #body>
				<div class="grid grid-cols-3 gap-3">
					<UFormField v-for="(k, i) in KELAS" :key="k" :label="`Kelas ${k}`">
						<UInputNumber v-model="siswaForm[i]" :min="0" :max="5000" :step="1" class="w-full" />
					</UFormField>
				</div>
				<p class="text-sm text-muted mt-3">
					Total {{ totalSiswa(siswaForm.map((n) => n ?? 0)) }} siswa · {{ itemBerumus }} item memakai rumus jumlah siswa.
				</p>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="siswaOpen = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :loading="busy" @click="simpanSiswa">
						Simpan
					</UButton>
				</div>
			</template>
		</UModal>

		<!-- Pagu draft -->
		<UModal v-model:open="paguOpen" title="Pagu draft" description="Pagu mengikuti anggaran di ARKAS. Isi sendiri hanya bila ARKAS belum punya anggaran tahun ini atau pagunya akan berubah.">
			<template #body>
				<div class="space-y-3">
					<UAlert
						v-if="detail?.paguArkas"
						color="neutral"
						variant="subtle"
						icon="i-lucide-database"
						:title="`Pagu di ARKAS: ${rupiah(detail.paguArkas.jumlah)}`"
						:description="detail.paguArkas.disetujui ? `Anggaran yang berlaku (revisi ${detail.paguArkas.revisi}).` : `Anggaran revisi ${detail.paguArkas.revisi}, belum disetujui.`"
					/>
					<UFormField label="Pagu" help="Samakan dengan pagu di ARKAS: jumlah siswa penerima BOS × satuan biaya. Jumlah ini bisa lebih kecil dari jumlah siswa di Dapodik, misalnya karena ada residu data.">
						<UInputNumber v-model="paguForm" :min="0" locale="id-ID" :format-options="{ maximumFractionDigits: 0 }" class="w-full" />
					</UFormField>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full justify-between gap-2">
					<UButton v-if="detail?.draft.paguManual && detail.paguArkas" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" :loading="busy" @click="simpanPagu(null)">
						Pakai pagu ARKAS
					</UButton>
					<span v-else />
					<div class="flex gap-2">
						<UButton color="neutral" variant="outline" @click="paguOpen = false">
							Batal
						</UButton>
						<UButton icon="i-lucide-check" :loading="busy" :disabled="!paguForm" @click="simpanPagu(paguForm)">
							Simpan
						</UButton>
					</div>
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
							<USelectMenu
								:model-value="itemForm.kodeRekening ?? undefined"
								:items="opsiRekening"
								value-key="value"
								:filter-fields="['label', 'description']"
								create-item
								placeholder="Cari kode atau nama rekening"
								class="w-full"
								:ui="{ content: 'min-w-[32rem]' }"
								@update:model-value="(v) => (itemForm.kodeRekening = v ? String(v) : null)"
								@create="(v: string) => (itemForm.kodeRekening = v.trim() || null)"
							/>
						</UFormField>
						<RkasPilihUraian
							v-if="detail"
							v-model="itemForm.uraian"
							:tahun="detail.draft.tahun"
							:rekening="itemForm.kodeRekening"
							:satuan="itemForm.satuan"
							:harga="itemForm.hargaSatuan"
							class="sm:col-span-2"
							@pilih="(b) => (itemForm.satuan = b.satuan)"
						/>
						<UFormField label="Satuan">
							<UInput :model-value="itemForm.satuan ?? ''" @update:model-value="(v) => (itemForm.satuan = String(v) || null)" />
						</UFormField>
						<UFormField label="Harga satuan">
							<UInputNumber v-model="itemForm.hargaSatuan" :min="0" locale="id-ID" :format-options="{ maximumFractionDigits: 0 }" />
						</UFormField>
					</div>
					<div class="rounded-md border border-default p-3 space-y-2">
						<USwitch
							:model-value="!!itemForm.rumusVolume"
							label="Volume dari jumlah siswa"
							description="Mis. sampul rapor = siswa kelas 1, fotokopi = seluruh siswa × 3. Volume ikut berubah bila data siswa diubah."
							@update:model-value="(v) => (itemForm.rumusVolume = v ? { kelas: [1, 2, 3, 4, 5, 6], faktor: 1 } : null)"
						/>
						<div v-if="itemForm.rumusVolume" class="flex flex-wrap items-end gap-4">
							<UFormField label="Kelas">
								<UCheckboxGroup
									:model-value="itemForm.rumusVolume.kelas.map(String)"
									:items="opsiKelas"
									orientation="horizontal"
									@update:model-value="(v) => itemForm.rumusVolume && (itemForm.rumusVolume.kelas = (v as string[]).map(Number).sort((a, b) => a - b))"
								/>
							</UFormField>
							<UFormField label="Pengali">
								<UInputNumber v-model="itemForm.rumusVolume.faktor" :min="0.01" :step="1" size="sm" class="w-28" />
							</UFormField>
							<p v-if="detail?.draft.siswa" class="text-sm tabular pb-1.5">
								= <b>{{ hitungRumus(itemForm.rumusVolume, detail.draft.siswa).toLocaleString("id-ID") }}</b> {{ itemForm.satuan ?? "" }}
							</p>
						</div>
						<UAlert
							v-if="itemForm.rumusVolume && !detail?.draft.siswa"
							color="warning"
							variant="subtle"
							icon="i-lucide-users"
							title="Data siswa draft ini belum diisi"
							description="Rumus disimpan, tetapi volume baru dihitung setelah jumlah siswa per kelas diisi."
							:actions="[{ label: 'Isi data siswa', color: 'warning', variant: 'outline', size: 'xs', onClick: bukaSiswa }]"
						/>
					</div>
					<p class="text-sm font-medium">
						Volume per bulan
						<span v-if="itemForm.rumusVolume" class="font-normal text-muted">(jumlahnya mengikuti rumus; isi bulan yang dipakai)</span>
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
	const lombaAturan = computed(() => lombaGabungan(paketAturan.value));
	const iuranLombaAturan = computed(() => iuranLombaAktif(paketAturan.value));

	const drafts = ref<Draft[]>([]);
	const selectedId = ref<string | null>(null);
	const detail = ref<DraftDetail | null>(null);
	const busy = ref(false);
	const search = ref("");
	const tab = ref<"item" | "susun" | "pemetaan" | "siplah">("item");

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
		{ label: "Susun bertahap", value: "susun", icon: "i-lucide-list-ordered" },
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
		{ id: "volume", header: "Volume", meta: { class: nominal } },
		{ accessorKey: "hargaSatuan", header: "Harga", cell: ({ row }) => angka(row.original.hargaSatuan), meta: { class: nominal } },
		{ id: "jumlah", header: "Jumlah", cell: ({ row }) => angka(jumlah(row.original)), meta: { class: nominal } },
		{ id: "aksi", header: "", meta: { class: { th: "w-20", td: "whitespace-nowrap" } } }
	];

	/** Uraian di luar daftar ARKAS atau harga di atas acuannya; kosong = sesuai. */
	const hanyaBermasalah = ref(false);
	const masalahUraian = (it: DraftItem) => {
		const cek = detail.value?.cekUraian[it.id];
		if (cek?.status === "beda") return "Uraian tidak ada di daftar rekening ini";
		return cek?.status === "mahal" ? `Di atas acuan harga ARKAS ${rupiah(cek.batas)}` : "";
	};
	const jumlahBermasalah = computed(() => (detail.value?.items ?? []).filter(masalahUraian).length);

	const filteredItems = computed(() => {
		const q = search.value.trim().toLowerCase();
		const items = (detail.value?.items ?? []).filter((i) => !hanyaBermasalah.value || masalahUraian(i));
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

	// Impor kertas kerja RKAS dari Excel
	const imporOpen = ref(false);
	const hasilExcel = ref<ImporRkasExcel | null>(null);
	const bacaExcelBusy = ref(false);
	const pilihExcel = async () => {
		if (!year.value) return;
		const picked = await useTauriDialogOpen({ multiple: false, filters: [{ name: "Excel", extensions: ["xlsx", "xlsm", "xls"] }] });
		if (typeof picked !== "string") return;
		bacaExcelBusy.value = true;
		try {
			hasilExcel.value = await api.rkasDraftBacaExcel(picked, year.value);
			imporOpen.value = true;
		} catch (err) {
			toast.add({ title: "Excel tidak bisa dibaca", description: errorMessage(err), color: "error" });
		} finally {
			bacaExcelBusy.value = false;
		}
	};
	const onImporSelesai = async (id: string) => {
		await loadList();
		selectedId.value = id;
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
	const emptyItem = (): DraftItem => ({ id: "", urutan: 0, kodeKegiatan: null, kodeRekening: null, uraian: "", satuan: null, hargaSatuan: 0, volumeBulan: Array.from<number>({ length: 12 }).fill(0), sumberIdRapbs: null, rumusVolume: null });
	const itemForm = reactive<DraftItem>(emptyItem());
	/** Pilihan kode kegiatan: yang berlaku di ARKAS; referensi paket hanya bila ARKAS tidak terbaca. */
	const opsiKodeKegiatan = computed(() => {
		const arkas = detail.value?.kegiatanArkas ?? {};
		const dariArkas = Object.keys(arkas).length > 0;
		const opsi = kodeGabungan(paketAturan.value.filter((p) => p.aktif)).filter((k) => !dariArkas || arkas[k.kode]).map((k) => {
			const pilihan = k.paket.filter((p) => p.wajib).map((p) => p.nama);
			return { label: k.kode, value: k.kode, description: `${pilihan.length ? `★ ${pilihan.join(", ")} · ` : ""}${arkas[k.kode] ?? k.uraian}` };
		});
		const ada = new Set(opsi.map((o) => o.value));
		for (const [kode, nama] of Object.entries(dariArkas ? arkas : detail.value?.kodeNames ?? {})) {
			if (kode.split(".").filter(Boolean).length === 3 && !ada.has(kode)) {
				opsi.push({ label: kode, value: kode, description: `ARKAS · ${nama}` });
				ada.add(kode);
			}
		}
		const kini = itemForm.kodeKegiatan;
		if (kini && !ada.has(kini)) opsi.unshift({ label: kini, value: kini, description: "Isian sendiri" });
		return opsi.sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true }));
	});
	/** Pilihan rekening belanja dari referensi ARKAS tahun draft. */
	const opsiRekening = computed(() => {
		const berlaku = detail.value?.rekeningArkas ?? {};
		const opsi = refRekening(Object.keys(berlaku).length ? berlaku : detail.value?.rekeningNames ?? {}).map((r) => ({ label: r.kode, value: r.kode, description: r.uraian }));
		const kini = itemForm.kodeRekening;
		if (kini && !opsi.some((o) => o.value === kini)) opsi.unshift({ label: kini, value: kini, description: "Isian sendiri" });
		return opsi;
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
	/** Simpan beberapa item (baru atau diubah) satu per satu, lalu muat ulang draft. */
	const simpanItems = async (items: DraftItem[], pesan: string, selesai: () => void, keterangan?: string) => {
		const id = selectedId.value;
		if (!id) return selesai();
		const sebelum = new Set(pelanggaran.value.map((p) => p.id));
		try {
			for (const it of items) await api.rkasDraftItemSave(id, it);
			toast.add({ title: pesan, description: keterangan, color: "success" });
			await loadDetail();
			await loadList();
			beriTahuPelanggaranBaru(sebelum);
		} catch (err) {
			toast.add({ title: "Gagal menyimpan item", description: errorMessage(err), color: "error" });
		} finally {
			selesai();
		}
	};
	/** Item dari matriks kegiatan kabupaten (tab Pemetaan). */
	const tambahDariMatriks = (items: Omit<DraftItem, "id" | "urutan">[], selesai: () => void) =>
		simpanItems(items.map((it) => ({ ...it, id: "", urutan: 0 })), `${items.length} item ditambahkan dari matriks`, selesai, "Lengkapi kode kegiatan, kode rekening, satuan, dan volumenya di tab Item draft.");
	/** Buka form item dari tab Susun bertahap: item yang ada, atau isian awal item baru. */
	const editDari = (isi: Partial<DraftItem>) => {
		Object.assign(itemForm, emptyItem(), structuredClone(toRaw(isi)));
		itemOpen.value = true;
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

	// Pagu (dari ARKAS, atau manual) dan keseimbangan Tahap I/II.
	const pagu = computed(() => (detail.value ? paguDraft(detail.value.draft.paguManual, detail.value.paguArkas) : null));
	const hitungTahap = computed(() => (pagu.value && detail.value ? hitungPagu(detail.value.items, pagu.value.jumlah) : null));
	const reguler = computed(() => POLA_REGULER.test(detail.value?.fundName ?? ""));
	const paguKeterangan = computed(() => {
		const p = pagu.value;
		if (!p) return "ARKAS belum punya anggaran tahun ini";
		if (p.sumber === "manual") return p.arkas ? `Diisi sendiri (ARKAS ${rupiah(p.arkas.jumlah)})` : "Diisi sendiri";
		return p.arkas?.disetujui ? "Dari anggaran ARKAS" : "Dari ARKAS (belum disetujui)";
	});
	const teksSisa = (sisa: number) => (sisa === 0 ? "pas dengan pagu" : sisa > 0 ? `sisa ${rupiah(sisa)}` : `lebih ${rupiah(-sisa)}`);
	/** Buka form item berisi sisa tahap (1 paket di bulan terakhir tahap); kode dipilih pengguna. */
	const tambahPenyeimbang = (t: HitungTahap) => {
		const isi = itemPenyeimbang(t);
		if (!isi) return;
		Object.assign(itemForm, emptyItem(), isi);
		itemOpen.value = true;
	};
	const aksiPenyeimbang = computed(() => (hitungTahap.value?.tahap ?? [])
		.filter((t) => t.sisa > 0)
		.map((t) => ({ label: `Tambah penyeimbang ${t.label}`, icon: "i-lucide-plus", color: "warning" as const, variant: "outline" as const, size: "xs" as const, onClick: () => tambahPenyeimbang(t) })));

	const paguOpen = ref(false);
	const paguForm = ref<number | undefined>(undefined);
	const bukaPagu = () => {
		paguForm.value = pagu.value?.jumlah;
		paguOpen.value = true;
	};
	const simpanPagu = async (nilai: number | null | undefined) => {
		const id = selectedId.value;
		if (!id) return;
		// Nilai sama dengan ARKAS tidak disimpan sebagai manual, supaya tetap ikut bila ARKAS berubah.
		const manual = nilai && nilai !== detail.value?.paguArkas?.jumlah ? nilai : null;
		if (await run(() => api.rkasDraftSetPagu(id, manual), "Pagu disimpan")) {
			paguOpen.value = false;
			await loadDetail();
		}
	};

	// Data siswa per kelas → volume item berumus.
	const opsiKelas = KELAS.map((k) => ({ label: String(k), value: String(k) }));
	const siswaOpen = ref(false);
	const siswaForm = ref<(number | undefined)[]>(siswaKosong());
	const itemBerumus = computed(() => (detail.value?.items ?? []).filter((i) => i.rumusVolume).length);
	const bukaSiswa = () => {
		siswaForm.value = [...(detail.value?.draft.siswa ?? siswaKosong())];
		siswaOpen.value = true;
	};
	const simpanSiswa = async () => {
		const id = selectedId.value;
		if (!id) return;
		const siswa = siswaForm.value.map((n) => Math.max(0, Math.round(n ?? 0)));
		let berubah = 0;
		const sebelum = new Set(pelanggaran.value.map((p) => p.id));
		if (await run(async () => {
			berubah = await api.rkasDraftSetSiswa(id, totalSiswa(siswa) > 0 ? siswa : null);
		})) {
			toast.add({ title: "Data siswa disimpan", description: berubah ? `Volume ${berubah} item dihitung ulang.` : undefined, color: "success" });
			siswaOpen.value = false;
			await loadDetail();
			await loadList();
			beriTahuPelanggaranBaru(sebelum);
		}
	};
	// Ubah kelas/pengali di form item: volume per bulan langsung disesuaikan (pola bulan tetap).
	watch(() => [itemForm.rumusVolume?.kelas.join(","), itemForm.rumusVolume?.faktor], () => {
		const r = itemForm.rumusVolume;
		const siswa = detail.value?.draft.siswa;
		if (!itemOpen.value || !r || !siswa || !r.kelas.length || !(r.faktor > 0)) return;
		itemForm.volumeBulan = sebarVolume(itemForm.volumeBulan, hitungRumus(r, siswa));
	});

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

	const cetakOpen = ref(false);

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
			{ label: "Data siswa per kelas", icon: "i-lucide-users", onSelect: bukaSiswa },
			{ label: "Pagu draft", icon: "i-lucide-wallet", onSelect: bukaPagu }
		],
		[
			{ label: "Export Excel", icon: "i-lucide-file-spreadsheet", onSelect: exportDraft },
			{ label: "Cetak PDF", icon: "i-lucide-printer", onSelect: printDraft },
			{ label: "Cetak pengesahan, rekap, K-1", icon: "i-lucide-stamp", onSelect: () => {
				cetakOpen.value = true;
			} }
		],
		[{ label: "Hapus draft", icon: "i-lucide-trash-2", color: "error", onSelect: removeDraft }]
	]);
</script>
