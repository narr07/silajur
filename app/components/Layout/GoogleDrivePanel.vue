<template>
	<UCard>
		<template #header>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<p class="font-medium">
					Google Drive sekolah (penomoran surat)
				</p>
				<UBadge v-if="status" :color="status.terhubung ? 'success' : 'neutral'" variant="subtle" :icon="status.terhubung ? 'i-lucide-cloud-check' : 'i-lucide-cloud-off'">
					{{ status.terhubung ? "Terhubung" : "Belum terhubung" }}
				</UBadge>
			</div>
		</template>

		<div class="space-y-3 text-sm">
			<p class="text-muted">
				Nomor surat keluar SiLajur (undangan, berita acara, surat tugas, SPD, SI, SK) diambil dari Agenda Surat yang sama dengan Ceklis SD,
				disimpan di <span class="font-mono">Ceklis SD/Agenda Surat/Agenda Surat {{ npsn || "<NPSN>" }}.json</span> di Google Drive sekolah.
				Dengan begitu kedua aplikasi memakai satu urutan nomor.
			</p>
			<ul class="list-disc space-y-1 pl-5 text-muted">
				<li><b>Laptop operator / akun sekolah:</b> hubungkan dengan akun Google yang sama dengan Ceklis SD.</li>
				<li>
					<b>Laptop lain (mis. bendahara dengan gmail sendiri):</b> minta operator membuka Drive akun sekolah, klik kanan berkas
					<span class="font-mono">Agenda Surat {{ npsn || "<NPSN>" }}.json</span> → Bagikan → masukkan gmail Anda sebagai <b>Editor</b>.
					Lalu hubungkan dengan gmail Anda dan klik <b>Pilih Agenda dari operator</b>.
				</li>
			</ul>

			<UAlert
				v-if="status && !status.tersedia"
				color="warning"
				variant="subtle"
				icon="i-lucide-key-round"
				title="Fitur Google Drive tidak aktif di build ini"
				description="Installer perlu dibangun dengan Client ID Google yang sama dengan Ceklis SD."
			/>
			<UAlert v-else-if="!npsn" color="warning" variant="subtle" icon="i-lucide-database" title="NPSN belum terbaca" description="Hubungkan ARKAS agar NPSN sekolah terbaca; nama berkas agenda memakai NPSN." />

			<div v-if="status?.terhubung" class="flex flex-wrap items-center gap-2">
				<span>{{ status.nama || status.email }}</span>
				<span v-if="status.nama && status.email" class="font-mono text-xs text-muted">{{ status.email }}</span>
				<div class="ml-auto flex gap-2">
					<UButton size="sm" color="neutral" variant="outline" icon="i-lucide-folder-open" :label="agendaBersama ? 'Buka Agenda' : 'Buka folder Agenda'" @click="jalankan(bukaFolder)" />
					<UButton size="sm" color="error" variant="ghost" icon="i-lucide-unplug" label="Putuskan" @click="konfirmasiPutus = true" />
				</div>
			</div>
			<div v-if="status?.terhubung" class="rounded-md border border-default p-3">
				<template v-if="agendaBersama">
					<div class="flex flex-wrap items-center gap-2">
						<UIcon name="i-lucide-share-2" class="size-4 text-primary" />
						<span>Memakai Agenda dari operator: <b>{{ agendaBersama.nama }}</b></span>
						<UButton class="ml-auto" size="sm" color="neutral" variant="ghost" label="Pakai Drive akun ini" @click="jalankan(lepasAgenda)" />
					</div>
				</template>
				<template v-else>
					<div class="flex flex-wrap items-center gap-2">
						<span class="text-muted">Memakai Agenda di Drive akun ini.</span>
						<UButton
							v-if="status.bisaPilih"
							class="ml-auto"
							size="sm"
							icon="i-lucide-share-2"
							:loading="pilihJalan"
							:disabled="!npsn"
							label="Pilih Agenda dari operator"
							@click="pilih"
						/>
						<UButton v-if="pilihJalan" size="sm" color="neutral" variant="ghost" label="Batal" @click="batalMasuk" />
					</div>
					<p v-if="pilihJalan" class="mt-1 text-xs text-muted">
						Pilih berkas Agenda di browser yang terbuka (maks. 5 menit).
					</p>
				</template>
			</div>
			<div v-else-if="status?.tersedia" class="flex flex-wrap gap-2">
				<UButton icon="i-lucide-log-in" :loading="masukJalan" label="Hubungkan Google Drive" @click="hubungkan" />
				<UButton v-if="masukJalan" color="neutral" variant="ghost" label="Batal" @click="batalMasuk" />
				<p v-if="masukJalan" class="w-full text-xs text-muted">
					Selesaikan login di browser yang terbuka (maks. 5 menit).
				</p>
			</div>
		</div>

		<UModal v-model:open="konfirmasiPutus" title="Putuskan Google Drive?" description="Token login dihapus dari komputer ini. Berkas di Google Drive tidak dihapus.">
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" label="Batal" @click="konfirmasiPutus = false" />
					<UButton color="error" icon="i-lucide-unplug" label="Putuskan" @click="putuskan" />
				</div>
			</template>
		</UModal>
	</UCard>
</template>

<script lang="ts" setup>
	const { status, npsn, muatStatus, masuk, batalMasuk, putus, bukaFolder, muatAgenda, agendaBersama, pilihAgenda, lepasAgenda } = usePenomoranSurat();
	const toast = useToast();
	const masukJalan = ref(false);
	const konfirmasiPutus = ref(false);
	const pilihJalan = ref(false);

	onMounted(() => {
		muatStatus();
	});

	const jalankan = async (kerja: () => Promise<unknown>) => {
		try {
			await kerja();
		} catch (err) {
			toast.add({ title: "Google Drive", description: errorMessage(err), color: "error" });
		}
	};

	const hubungkan = async () => {
		masukJalan.value = true;
		try {
			await masuk();
			await muatAgenda().catch(() => null);
			toast.add({ title: "Google Drive terhubung", description: status.value?.email, color: "success", icon: "i-lucide-cloud-check" });
		} catch (err) {
			toast.add({ title: "Gagal menghubungkan Google Drive", description: errorMessage(err), color: "error" });
		} finally {
			masukJalan.value = false;
		}
	};

	const pilih = async () => {
		pilihJalan.value = true;
		try {
			await pilihAgenda();
			toast.add({ title: "Agenda operator terpakai", description: "Nomor surat sekarang diambil dari Agenda milik akun sekolah.", color: "success", icon: "i-lucide-share-2" });
		} catch (err) {
			toast.add({ title: "Gagal memilih Agenda", description: errorMessage(err), color: "error" });
		} finally {
			pilihJalan.value = false;
		}
	};

	const putuskan = async () => {
		konfirmasiPutus.value = false;
		await jalankan(putus);
	};
</script>
