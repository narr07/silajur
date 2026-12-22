<template>
	<PrintSheet>
		<div class="doc sppd">
			<div class="mb-3 text-center font-bold leading-snug">
				<p class="text-[12pt]">
					REKAPITULASI BELANJA PERJALANAN DINAS
				</p>
				<p>{{ sekolah?.nama }}</p>
			</div>
			<PrintFields
				class="mb-3"
				label-width="9rem"
				:rows="[
					['Maksud', d.maksud],
					['Tujuan', d.tujuan],
					['Tanggal', d.tanggalKembali && d.tanggalKembali !== d.tanggalBerangkat ? `${tanggalPanjang(d.tanggalBerangkat)} s.d. ${tanggalPanjang(d.tanggalKembali)}` : tanggalPanjang(d.tanggalBerangkat)],
					['Nomor Surat Tugas', d.nomorSuratTugas || '-']
				]"
			/>

			<table class="tabel">
				<thead>
					<tr>
						<th class="w-8">
							No
						</th>
						<th>Nama / NIP</th>
						<th v-for="k in kolom" :key="k.key" class="w-24">
							{{ k.label }}
						</th>
						<th class="w-28">
							Jumlah
						</th>
						<th class="w-28">
							Tanda Tangan
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(o, i) in pelaksana" :key="o.id" class="baris">
						<td class="text-center">
							{{ i + 1 }}
						</td>
						<td>
							<p>{{ o.nama }}</p>
							<p v-if="o.nip" class="text-[9pt]">
								NIP. {{ o.nip }}
							</p>
						</td>
						<td v-for="k in kolom" :key="k.key" class="num">
							{{ angka(d.biaya[k.key] || 0) }}
						</td>
						<td class="num">
							{{ angka(perOrang) }}
						</td>
						<td :class="i % 2 ? 'pl-10!' : ''">
							{{ i + 1 }}.
						</td>
					</tr>
					<tr class="font-bold">
						<td :colspan="2" class="text-center">
							JUMLAH
						</td>
						<td v-for="k in kolom" :key="k.key" class="num">
							{{ angka((d.biaya[k.key] || 0) * pelaksana.length) }}
						</td>
						<td class="num">
							{{ angka(perOrang * pelaksana.length) }}
						</td>
						<td />
					</tr>
					<tr>
						<td :colspan="kolom.length + 4">
							Terbilang: <i>{{ terbilangRupiah(perOrang * pelaksana.length) }}</i>
						</td>
					</tr>
				</tbody>
			</table>

			<PrintTandaTangan
				space="16mm"
				:signers="[
					{ atas: 'Mengetahui,', jabatan: 'Kepala Sekolah', nama: p?.kepalaSekolah, nip: p?.nipKepalaSekolah },
					{ atas: [pengaturan?.cetak.kota, tanggalPanjang(d.tanggalBayar)].filter(Boolean).join(', '), jabatan: 'Bendahara', nama: p?.bendahara, nip: p?.nipBendahara }
				]"
			/>
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	/** Rekap biaya semua pelaksana dalam satu perjalanan (wajib bila lebih dari satu orang). */
	const props = defineProps<{ d: SppdData, pelaksana: Guru[] }>();
	const { pengaturan, sekolah } = useDocContext();

	const p = computed(() => pengaturan.value?.pejabat);
	/** Hanya komponen biaya yang terisi, agar tabel tidak penuh kolom nol. */
	const kolom = computed(() => BIAYA_SPPD.filter((b) => (props.d.biaya[b.key] || 0) > 0));
	const perOrang = computed(() => totalBiaya(props.d.biaya));
</script>

<style scoped>
	.sppd {
		font-family: Arial, Helvetica, sans-serif;
		font-size: 11pt;
	}
	.sppd table.tabel {
		font-size: 10pt;
	}
	.baris td {
		height: 10mm;
		vertical-align: middle;
	}
	.sppd :deep(.ttd) {
		font-size: 11pt;
		margin-top: 1.25rem;
	}
</style>
