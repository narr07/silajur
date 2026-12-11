<template>
	<PrintSheet landscape>
		<div class="doc">
			<div class="flex items-start justify-between">
				<div>
					<p class="text-[13pt] font-bold">
						RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS)
					</p>
					<p class="font-bold">
						TAHUN {{ year }}
					</p>
				</div>
				<p class="border border-black px-3 py-1 font-bold">
					Formulir BOS K-1
				</p>
			</div>
			<PrintFields class="my-3" label-width="8rem" :rows="identitas" />

			<table class="tabel">
				<thead>
					<tr>
						<th colspan="4">
							PENERIMAAN
						</th>
						<th colspan="4">
							PENGELUARAN / BELANJA
						</th>
					</tr>
					<tr>
						<th class="w-12">
							No Urt
						</th>
						<th class="w-28">
							No Kode
						</th>
						<th>Uraian</th>
						<th class="w-32">
							Jumlah
						</th>
						<th class="w-12">
							No Urt
						</th>
						<th class="w-28">
							No Kode
						</th>
						<th>Uraian</th>
						<th class="w-32">
							Jumlah
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(_, i) in jumlahBaris" :key="i">
						<template v-for="(sisi, s) in [kiri[i], kanan[i]]" :key="s">
							<td class="text-center">
								{{ sisi?.no }}
							</td>
							<td class="text-center">
								{{ sisi?.kode }}
							</td>
							<td :class="[sisi?.tebal ? 'font-bold' : '', sisi?.no ? '' : 'pl-5']">
								{{ sisi?.uraian }}
							</td>
							<td class="num" :class="sisi?.tebal ? 'font-bold' : ''">
								{{ sisi?.jumlah == null ? "" : angka(sisi.jumlah) }}
							</td>
						</template>
					</tr>
					<tr class="font-bold">
						<td colspan="3">
							Jumlah Penerimaan
						</td>
						<td class="num">
							{{ angka(penerimaan) }}
						</td>
						<td colspan="3">
							Jumlah Pengeluaran
						</td>
						<td class="num">
							{{ angka(pengeluaran) }}
						</td>
					</tr>
				</tbody>
			</table>

			<p v-if="siswa && satuanBiaya" class="mt-3">
				Pagu anggaran: jumlah siswa sebanyak {{ angka(siswa) }} siswa × Rp{{ angka(satuanBiaya) }} = <b>Rp{{ angka(siswa * satuanBiaya) }}</b>
			</p>

			<PrintTandaTangan :signers="signers" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{
		year: number
		rekap: RekapRkas
		pagu: number
		isian: IsianCetakRkas
		/** Jumlah siswa penerima dan satuan biaya per siswa (opsional). */
		siswa?: number | null
		satuanBiaya?: number | null
	}>();
	const { pengaturan, sekolah } = useDocContext();

	interface Sel { no?: string, kode?: string, uraian: string, jumlah?: number | null, tebal?: boolean }

	const identitas = computed<[string, string | null | undefined][]>(() => [
		["Nama Sekolah", sekolah.value?.nama],
		["Kecamatan", sekolah.value?.kecamatan],
		["Kabupaten", sekolah.value?.kabupaten],
		["Provinsi", sekolah.value?.provinsi]
	]);

	const penerimaan = computed(() => props.pagu);
	const pengeluaran = computed(() => jumlahSemester(props.rekap.total));

	const kiri = computed<Sel[]>(() => [
		{ no: "I", kode: "1", uraian: "SISA TAHUN LALU", tebal: true },
		{ no: "II", kode: "2", uraian: "PENDAPATAN RUTIN", jumlah: 0, tebal: true },
		{ no: "III", kode: "3", uraian: "BANTUAN OPERASIONAL SEKOLAH", jumlah: props.pagu, tebal: true },
		{ kode: props.isian.kodeK1.bosPusat || "3.1", uraian: "BOS Pusat", jumlah: props.pagu },
		{ kode: "3.2", uraian: "BOS Provinsi" },
		{ kode: "3.3", uraian: "BOS Kabupaten" },
		{ no: "IV", kode: "4", uraian: "BANTUAN", jumlah: 0, tebal: true },
		{ kode: "4.1", uraian: "Dana Dekonsentrasi" }
	]);

	const kanan = computed<Sel[]>(() => {
		const r = props.rekap;
		const k = props.isian.kodeK1;
		const modal = (Object.keys(LABEL_MODAL) as JenisModal[])
			.filter((j) => j !== "lainnya" || jumlahSemester(r.modalRinci.lainnya))
			.map((j): Sel => ({ uraian: LABEL_MODAL[j], jumlah: jumlahSemester(r.modalRinci[j]) }));
		return [
			{ no: "I", kode: "1", uraian: "PROGRAM SEKOLAH", jumlah: pengeluaran.value, tebal: true },
			{ kode: k.pegawai, uraian: "Belanja Pegawai", jumlah: jumlahSemester(r.pegawai) },
			{ kode: k.barangJasa, uraian: "Belanja Barang dan Jasa", jumlah: jumlahSemester(r.barangJasa) },
			{ kode: k.modal, uraian: "Belanja Modal", jumlah: jumlahSemester(r.modal) },
			...modal,
			{ no: "II", kode: "2", uraian: "BELANJA LAINNYA", jumlah: 0, tebal: true },
			{ kode: "2.1", uraian: "Gaji PNS", jumlah: 0 }
		];
	});
	const jumlahBaris = computed(() => Math.max(kiri.value.length, kanan.value.length));

	const signers = computed(() => {
		const nama = sekolah.value?.nama ?? "";
		return signerRkas(pengaturan.value, props.isian.tanggal, { komite: `Ketua Komite ${nama}`.trim(), kepala: `Kepala ${nama}`.trim(), bendahara: `Bendahara ${nama}`.trim() });
	});
</script>
