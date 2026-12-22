<template>
	<UCard>
		<template #header>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<p class="font-medium">
					Arsip dokumen (PDF)
				</p>
				<UBadge :color="siap ? 'success' : 'neutral'" variant="subtle" :icon="siap ? 'i-lucide-archive' : 'i-lucide-archive-x'">
					{{ siap ? "Aktif" : "Belum diatur" }}
				</UBadge>
			</div>
		</template>

		<div class="space-y-4 text-sm">
			<p class="text-muted">
				Tombol <b>Simpan ke Arsip</b> di pratinjau cetak menyimpan dokumen sebagai PDF, tersusun otomatis per tahun, jenis, dan bulan.
				Susunan yang sama dibuat di laptop dan di Google Drive.
			</p>
			<pre class="rounded-md bg-elevated p-3 text-xs leading-relaxed">{{ CONTOH }}</pre>

			<div class="space-y-2">
				<p class="font-medium">
					Folder di laptop
				</p>
				<div class="flex flex-wrap items-center gap-2">
					<span v-if="arsip.folderLokal" class="font-mono text-xs break-all">{{ arsip.folderLokal }}</span>
					<span v-else class="text-muted">Belum dipilih (PDF tidak disimpan di laptop).</span>
					<div class="ml-auto flex gap-2">
						<UButton size="sm" icon="i-lucide-folder-search" :label="arsip.folderLokal ? 'Ganti folder' : 'Pilih folder'" @click="pilihLokal" />
						<UButton v-if="arsip.folderLokal" size="sm" color="neutral" variant="outline" icon="i-lucide-folder-open" label="Buka" @click="jalankan(() => api.arsipBukaLokal(arsip.folderLokal))" />
						<UButton v-if="arsip.folderLokal" size="sm" color="neutral" variant="ghost" icon="i-lucide-x" aria-label="Kosongkan folder laptop" @click="ubah({ folderLokal: '' })" />
					</div>
				</div>
				<p class="text-xs text-muted">
					Pilih satu folder untuk semua arsip sekolah, mis. <span class="font-mono">D:\Arsip Sekolah</span>. SiLajur membuat folder <span class="font-mono">SiLajur</span> di dalamnya; NIDATA membuat folder <span class="font-mono">NIDATA</span> di tempat yang sama.
				</p>
			</div>

			<div class="space-y-2">
				<USwitch
					:model-value="arsip.unggahDrive"
					label="Unggah juga ke Google Drive"
					:description="status?.terhubung ? '' : 'Hubungkan Google Drive di atas agar arsip ikut terunggah.'"
					@update:model-value="(v) => ubah({ unggahDrive: !!v })"
				/>
				<div v-if="arsip.unggahDrive && status?.terhubung" class="rounded-md border border-default p-3">
					<div class="flex flex-wrap items-center gap-2">
						<template v-if="arsip.folderDrive">
							<UIcon name="i-lucide-share-2" class="size-4 text-primary" />
							<span>Folder arsip dari operator: <b>{{ arsip.folderDrive.nama }}</b></span>
						</template>
						<span v-else class="text-muted">Disimpan di folder <b>Arsip Sekolah</b> di Drive akun ini.</span>
						<div class="ml-auto flex gap-2">
							<UButton size="sm" color="neutral" variant="outline" icon="i-lucide-external-link" label="Buka di Drive" @click="jalankan(() => api.arsipBukaDrive(arsip.folderDrive?.id ?? null))" />
							<UButton v-if="arsip.folderDrive" size="sm" color="neutral" variant="ghost" label="Pakai Drive akun ini" @click="ubah({ folderDrive: null })" />
							<UButton v-else-if="status.bisaPilih" size="sm" icon="i-lucide-share-2" :loading="memilih" label="Pilih folder dari operator" @click="pilihDrive" />
						</div>
					</div>
					<p class="mt-2 text-xs text-muted">
						Bendahara dengan gmail sendiri: minta operator membagikan folder <b>Arsip Sekolah</b> di Drive akun sekolah sebagai <b>Editor</b>,
						lalu klik <b>Pilih folder dari operator</b>. Semua arsip terkumpul di Drive sekolah.
					</p>
				</div>
			</div>
		</div>
	</UCard>
</template>

<script lang="ts" setup>
	import type { PengaturanArsip } from "~/utils/arsip";

	const CONTOH = `<folder pilihan> / Google Drive "Arsip Sekolah"
└─ SiLajur/
   └─ 2027/
      ├─ SPJ/01 Januari/BNU01 - Konsumsi rapat komite.pdf
      ├─ Surat Keluar/Permohonan Rekening Koran.pdf
      ├─ Laporan/Buku Kas Umum Januari 2027.pdf
      └─ Anggaran/RKAS 2027.pdf`;

	const { arsip: state, muat, simpanPengaturan, siap } = useArsip();
	const { status, muatStatus } = usePenomoranSurat();
	const toast = useToast();
	const arsip = computed(() => state.value);
	const memilih = ref(false);

	onMounted(() => {
		muat().catch(() => {});
		if (!status.value) muatStatus().catch(() => {});
	});

	const jalankan = async (kerja: () => Promise<unknown>) => {
		try {
			await kerja();
		} catch (err) {
			toast.add({ title: "Arsip dokumen", description: errorMessage(err), color: "error" });
		}
	};

	const ubah = (sebagian: Partial<PengaturanArsip>) => jalankan(() => simpanPengaturan({ ...state.value, ...sebagian }));

	const pilihLokal = async () => {
		const picked = await useTauriDialogOpen({ directory: true, multiple: false });
		if (typeof picked === "string" && picked) await ubah({ folderLokal: picked });
	};

	const pilihDrive = async () => {
		memilih.value = true;
		try {
			const f = await api.arsipPilihFolderDrive();
			await simpanPengaturan({ ...state.value, folderDrive: f });
			toast.add({ title: "Folder arsip operator terpakai", description: f.nama, color: "success", icon: "i-lucide-share-2" });
		} catch (err) {
			toast.add({ title: "Gagal memilih folder arsip", description: errorMessage(err), color: "error" });
		} finally {
			memilih.value = false;
		}
	};
</script>
