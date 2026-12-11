<template>
	<PrintSheet>
		<div class="doc">
			<p class="text-center text-[13pt] font-bold">
				REKAPITULASI RKAS TAHUN {{ year }}
			</p>
			<PrintFields class="my-3" label-width="9rem" :rows="identitas" />

			<table class="tabel">
				<thead>
					<tr>
						<th rowspan="2" class="w-24">
							Kode Rekening
						</th>
						<th rowspan="2">
							Uraian
						</th>
						<th rowspan="2" class="w-32">
							Jumlah (Rp)
						</th>
						<th colspan="2">
							Rencana Pengeluaran
						</th>
					</tr>
					<tr>
						<th class="w-28">
							Semester I
						</th>
						<th class="w-28">
							Semester II
						</th>
					</tr>
				</thead>
				<tbody>
					<tr class="font-bold">
						<td colspan="2">
							Jumlah Rencana Penerimaan
						</td>
						<td class="num">
							{{ angka(pagu) }}
						</td>
						<td class="num">
							{{ angka(paguSemester[0]) }}
						</td>
						<td class="num">
							{{ angka(paguSemester[1]) }}
						</td>
					</tr>
					<tr v-for="b in baris" :key="b.uraian" :class="b.induk ? 'font-bold' : ''">
						<td class="text-center">
							{{ b.kode }}
						</td>
						<td :class="b.induk ? '' : 'pl-6'">
							{{ b.uraian }}
						</td>
						<td class="num">
							{{ angka(jumlahSemester(b.nilai)) }}
						</td>
						<td class="num">
							{{ angka(b.nilai[0]) }}
						</td>
						<td class="num">
							{{ angka(b.nilai[1]) }}
						</td>
					</tr>
					<tr class="font-bold">
						<td colspan="2">
							Jumlah Rencana Pengeluaran
						</td>
						<td class="num">
							{{ angka(jumlahSemester(rekap.total)) }}
						</td>
						<td class="num">
							{{ angka(rekap.total[0]) }}
						</td>
						<td class="num">
							{{ angka(rekap.total[1]) }}
						</td>
					</tr>
					<tr v-if="selisih.some((s) => s !== 0)">
						<td colspan="2">
							Selisih penerimaan − pengeluaran
						</td>
						<td class="num">
							{{ angka(selisih[0] + selisih[1]) }}
						</td>
						<td class="num">
							{{ angka(selisih[0]) }}
						</td>
						<td class="num">
							{{ angka(selisih[1]) }}
						</td>
					</tr>
				</tbody>
			</table>

			<PrintTandaTangan :signers="signers" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ year: number, fundLabel: string, rekap: RekapRkas, pagu: number, isian: IsianCetakRkas }>();
	const { pengaturan, sekolah } = useDocContext();

	const identitas = computed<[string, string | null | undefined][]>(() => [
		["Nama Sekolah", sekolah.value?.nama],
		["Kecamatan", sekolah.value?.kecamatan],
		["Kabupaten/Kota", sekolah.value?.kabupaten],
		["Provinsi", sekolah.value?.provinsi],
		["Sumber Dana", props.fundLabel]
	]);
	/** Penerimaan disalurkan 50:50; sisa pembulatan masuk Semester II (sama dengan pagu tahap). */
	const paguSemester = computed<PerSemester>(() => [Math.floor(props.pagu / 2), props.pagu - Math.floor(props.pagu / 2)]);
	const selisih = computed<PerSemester>(() => [paguSemester.value[0] - props.rekap.total[0], paguSemester.value[1] - props.rekap.total[1]]);

	const baris = computed(() => {
		const r = props.rekap;
		const kode = props.isian.kodeK1;
		const modal = (Object.keys(LABEL_MODAL) as JenisModal[])
			.filter((j) => j !== "lainnya" || jumlahSemester(r.modalRinci.lainnya))
			.map((j) => ({ kode: "", uraian: LABEL_MODAL[j], nilai: r.modalRinci[j], induk: false }));
		return [
			{ kode: kode.pegawai, uraian: "Belanja Pegawai", nilai: r.pegawai, induk: true },
			{ kode: kode.barangJasa, uraian: "Belanja Barang dan Jasa", nilai: r.barangJasa, induk: true },
			{ kode: kode.modal, uraian: "Belanja Modal", nilai: r.modal, induk: true },
			...modal
		];
	});

	const signers = computed(() => {
		const nama = sekolah.value?.nama ?? "";
		return signerRkas(pengaturan.value, props.isian.tanggal, { komite: `Ketua Komite ${nama}`.trim(), kepala: `Kepala ${nama}`.trim(), bendahara: `Bendahara ${nama}`.trim() });
	});
</script>
