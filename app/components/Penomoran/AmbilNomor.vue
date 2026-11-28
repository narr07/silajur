<template>
	<div class="space-y-1">
		<UButton
			size="xs"
			color="primary"
			variant="soft"
			:icon="entriTertunda ? 'i-lucide-cloud-upload' : 'i-lucide-mail-plus'"
			:label="labelTombol"
			@click="buka"
		/>

		<UModal v-model:open="open" :title="judul" description="Nomor disusun sesuai SE Bupati Majalengka No. 7/2025 dan dicatat di Agenda Surat Keluar (Google Drive sekolah, sama dengan Ceklis SD).">
			<template #body>
				<div class="space-y-3">
					<UAlert
						v-if="offline"
						color="warning"
						variant="subtle"
						icon="i-lucide-cloud-off"
						:title="judulOffline"
						description="Nomor tetap bisa diambil manual dari catatan di komputer ini. Nomor urut selalu melanjutkan yang terakhir dan otomatis dicatat ke Agenda Surat begitu terhubung lagi."
						:actions="status?.terhubung ? [] : [{ label: 'Buka Pengaturan', to: '/lainnya/pengaturan', color: 'warning', variant: 'outline' }]"
					/>
					<UFormField label="Jenis naskah">
						<USelect v-model="jenis" :items="jenisItems" class="w-full" />
					</UFormField>
					<UFormField label="Kode klasifikasi arsip (K)" help="Perbup Majalengka No. 25/2023.">
						<PenomoranPilihKlasifikasi v-model="kode" />
					</UFormField>
					<UFormField
						v-if="offline && !entriTertundaTahunIni"
						label="Nomor urut (N) jenis dokumen ini"
						:help="berikut > 1 ? `Melanjutkan nomor ${berikut - 1}, nomor terakhir jenis dokumen ini yang tercatat di komputer ini. Boleh dinaikkan agar sama dengan buku agenda, tidak bisa diturunkan.` : 'Nomor pertama jenis dokumen ini tahun ini. Bila sudah ada di buku agenda, naikkan sesuai urutannya.'"
					>
						<UInputNumber v-model="noUrut" :min="berikut" class="w-40" />
					</UFormField>
					<UCheckbox v-model="manual" label="Dinomori manual di luar SRIKANDI (/M)" />
					<p v-if="offline" class="text-sm">
						Nomor: <span class="font-mono text-highlighted">{{ pratinjau }}</span>
					</p>
					<p class="text-xs text-muted">
						Perihal: <span class="text-default">{{ perihal || "-" }}</span> · tanggal {{ tglSurat || "hari ini" }} · singkatan unit kerja (S): <span class="font-mono">{{ singkatan }}</span> {{ singkatanAgenda ? "(dari Ceklis SD)" : "(dari catatan terakhir / Surat BOSP)" }}
					</p>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" label="Batal" @click="open = false" />
					<UButton v-if="offline" icon="i-lucide-pencil-line" :label="entriTertunda ? 'Perbarui nomor manual' : 'Ambil nomor manual'" :loading="sibuk" @click="ambilManual" />
					<UButton v-else icon="i-lucide-check" :label="entri ? 'Perbarui' : 'Ambil nomor'" :loading="sibuk" @click="ambil" />
				</div>
			</template>
		</UModal>
	</div>
</template>

<script lang="ts" setup>
	import type { JenisNaskah } from "~/utils/agenda/agendaSurat";
	import { AWALAN_SUMBER_SILAJUR, bawaanKeluar, entriSumber, JENIS_NASKAH, usulanNomorKeluar } from "~/utils/agenda/agendaSurat";

	// Ambil nomor surat keluar dari Agenda Surat (JSON bersama Ceklis SD) untuk dokumen SiLajur.
	// Dokumen yang sama dikenali lewat `sumber`, jadi mengambil ulang memperbarui entri yang sama.
	// Tanpa koneksi, nomor diambil manual dari catatan lokal lalu dikirim ke Agenda saat terhubung.
	const props = withDefaults(defineProps<{
		sumber: string
		perihal: string
		tglSurat: string
		tujuan?: string
		jenisNaskah?: JenisNaskah
		/** Jenis dokumen untuk nomor urut (N); bawaan = awalan `sumber` (mis. "si" dari "si:<id>"). */
		urutan?: string
	}>(), { tujuan: "Arsip sekolah", jenisNaskah: "surat", urutan: undefined });

	const nomor = defineModel<string>("nomor", { required: true });

	const { status, keluar, antrean, singkatan, singkatanAgenda, siap, muatStatus, muatAgenda, pastikanTermuat, ambilNomor, ambilNomorManual, nomorManualBerikut, kirimAntrean } = usePenomoranSurat();
	const toast = useToast();
	onMounted(() => {
		pastikanTermuat().catch(() => {});
	});

	const sumberLengkap = computed(() => `${AWALAN_SUMBER_SILAJUR}${props.sumber}`);
	/** Nomor urut (N) berurutan sendiri per jenis dokumen, mis. SI ke-1, ke-2, ... setiap tahun. */
	const urutanPakai = computed(() => props.urutan || props.sumber.split(":")[0] || "lain");
	const entriTertunda = computed(() => entriSumber(antrean.value, sumberLengkap.value));
	const entri = computed(() => entriTertunda.value ?? entriSumber(keluar.value, sumberLengkap.value));
	const labelTombol = computed(() => {
		if (entriTertunda.value) return `Nomor ${entriTertunda.value.noUrut ?? entriTertunda.value.noAgenda} manual · menunggu Agenda`;
		return entri.value ? `Nomor ${entri.value.noUrut ?? entri.value.noAgenda} · Agenda No. ${entri.value.noAgenda} · perbarui` : "Ambil nomor dari Agenda";
	});

	const open = ref(false);
	const sibuk = ref(false);
	const gagalMuat = ref(false);
	const offline = computed(() => !siap.value || gagalMuat.value);
	const judul = computed(() => (offline.value ? "Ambil nomor manual" : entri.value ? "Perbarui nomor di Agenda Surat" : "Ambil nomor dari Agenda Surat"));
	const judulOffline = computed(() => {
		if (!status.value?.terhubung) return "Google Drive sekolah belum terhubung";
		if (siap.value) return "Agenda Surat tidak bisa dimuat (periksa internet)";
		return "NPSN belum terbaca (hubungkan ARKAS)";
	});

	const kode = ref("");
	const manual = ref(false);
	const jenis = ref<JenisNaskah>(props.jenisNaskah);
	const jenisItems = Object.entries(JENIS_NASKAH).map(([value, j]) => ({ value: value as JenisNaskah, label: j.label }));

	const tglPakai = computed(() => props.tglSurat || new Date().toISOString().slice(0, 10));
	const tahun = computed(() => Number(tglPakai.value.slice(0, 4)));
	const entriTertundaTahunIni = computed(() => (entriTertunda.value?.tahun === tahun.value ? entriTertunda.value : undefined));
	const berikut = computed(() => nomorManualBerikut(urutanPakai.value, tahun.value));
	const noUrut = ref(1);
	const pratinjau = computed(() => usulanNomorKeluar({
		jenisNaskah: jenis.value,
		kodeKlasifikasi: kode.value,
		noAgenda: entriTertundaTahunIni.value?.noUrut ?? Math.max(noUrut.value || 0, berikut.value),
		singkatan: singkatan.value,
		tahun: tahun.value,
		manual: manual.value
	}));

	const buka = async () => {
		open.value = true;
		gagalMuat.value = false;
		await muatStatus();
		if (siap.value) {
			await muatAgenda().catch(() => {
				gagalMuat.value = true;
			});
			if (!gagalMuat.value) await kirimAntrean().catch(() => {});
		}
		const bawaan = bawaanKeluar(keluar.value.length ? keluar.value : antrean.value);
		kode.value = entri.value?.kodeKlasifikasi ?? bawaan.kodeKlasifikasi;
		manual.value = entri.value?.manual ?? bawaan.manual;
		jenis.value = entri.value?.jenisNaskah ?? props.jenisNaskah;
		noUrut.value = berikut.value;
	};

	const permintaan = () => ({
		sumber: sumberLengkap.value,
		jenisNaskah: jenis.value,
		kodeKlasifikasi: kode.value,
		tglSurat: tglPakai.value,
		perihal: props.perihal,
		tujuan: props.tujuan,
		manual: manual.value,
		urutan: urutanPakai.value
	});

	const ambil = async () => {
		sibuk.value = true;
		try {
			const ada = !!entri.value;
			const s = await ambilNomor(permintaan());
			nomor.value = s.noSurat;
			open.value = false;
			toast.add({ title: ada ? "Nomor di Agenda diperbarui" : "Nomor dicatat di Agenda Surat Keluar", description: s.noSurat, color: "success", icon: "i-lucide-mail-check" });
		} catch (err) {
			toast.add({ title: "Gagal mengambil nomor", description: `${errorMessage(err)} Coba lagi, atau ambil nomor manual saat tidak terhubung.`, color: "error" });
			gagalMuat.value = true;
		} finally {
			sibuk.value = false;
		}
	};

	const ambilManual = async () => {
		sibuk.value = true;
		try {
			const s = await ambilNomorManual({ ...permintaan(), noUrut: noUrut.value });
			nomor.value = s.noSurat;
			open.value = false;
			toast.add({ title: "Nomor manual diambil", description: `${s.noSurat} · dicatat ke Agenda Surat saat Google Drive terhubung.`, color: "warning", icon: "i-lucide-cloud-upload" });
		} catch (err) {
			toast.add({ title: "Gagal menyimpan nomor manual", description: errorMessage(err), color: "error" });
		} finally {
			sibuk.value = false;
		}
	};
</script>
