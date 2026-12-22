<template>
	<PrintSheet>
		<div class="doc">
			<PrintJudulDokumen judul="Daftar Hadir Murid Ekstrakurikuler" :baris="[`${d.namaEkskul} - ${sekolah?.nama ?? ''}`, `Bulan ${bulanTahun(d)}`]" />
			<table class="tabel">
				<thead>
					<tr>
						<th rowspan="2" class="w-8">
							No
						</th>
						<th rowspan="2">
							Nama Murid
						</th>
						<th rowspan="2" class="w-12">
							Kelas
						</th>
						<th :colspan="Math.max(1, d.pertemuan.length)">
							Pertemuan (tanggal)
						</th>
					</tr>
					<tr>
						<th v-for="p in d.pertemuan" :key="p.tanggal" class="w-16 text-[9pt]">
							{{ p.tanggal.slice(8, 10) }}/{{ p.tanggal.slice(5, 7) }}
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="i in jumlahBaris" :key="i" :style="{ height: tinggiBaris }">
						<td class="text-center">
							{{ i }}
						</td>
						<td />
						<td />
						<td v-for="p in d.pertemuan" :key="p.tanggal" />
					</tr>
				</tbody>
			</table>
			<PrintTandaTangan :signers="[kepala('Mengetahui,'), { atas: tempatTanggal(d.pertemuan.at(-1)?.tanggal ?? ''), jabatan: 'Pembina', nama: d.pembina[0]?.nama, nip: d.pembina[0]?.nip }]" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: EkskulData }>();
	const { sekolah, kepala, tempatTanggal } = useTtd();

	const jumlahBaris = computed(() => Math.max(1, props.d.barisMurid));
	// Kertas tegak: sekitar 160 mm untuk baris murid agar judul, tabel, dan tanda tangan muat satu halaman.
	const tinggiBaris = computed(() => `${Math.min(8, 160 / jumlahBaris.value).toFixed(1)}mm`);
</script>
