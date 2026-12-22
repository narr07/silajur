<template>
	<PrintSheet>
		<div class="doc">
			<PrintJudulDokumen judul="Daftar Hadir Pembina Ekstrakurikuler" :baris="[d.namaEkskul, sekolah?.nama ?? '', `Bulan ${bulanTahun(d)}`]" />
			<table class="tabel">
				<thead>
					<tr>
						<th class="w-8">
							No
						</th>
						<th class="w-40">
							Hari / Tanggal
						</th>
						<th>Nama Pembina</th>
						<th>Materi</th>
						<th class="w-28">
							Tanda Tangan
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(b, i) in baris" :key="i" class="baris">
						<td class="text-center">
							{{ i + 1 }}
						</td>
						<td>{{ hariDari(b.tanggal) }}, {{ tanggalId(b.tanggal) }}</td>
						<td>{{ b.pembina }}</td>
						<td>{{ b.materi }}</td>
						<td :class="i % 2 ? 'pl-10!' : ''">
							{{ i + 1 }}.
						</td>
					</tr>
				</tbody>
			</table>
			<PrintTandaTangan :signers="[kepala('Mengetahui,'), bendahara(tempatTanggal(akhir))]" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: EkskulData }>();
	const { sekolah, kepala, bendahara, tempatTanggal } = useTtd();

	const pembina = computed(() => props.d.pembina.filter((p) => p.nama.trim()));
	const baris = computed(() => props.d.pertemuan.flatMap((p) =>
		(pembina.value.length ? pembina.value : [{ nama: "" }]).map((x) => ({ tanggal: p.tanggal, materi: p.materi, pembina: x.nama }))));
	const akhir = computed(() => props.d.pertemuan.at(-1)?.tanggal ?? "");
</script>

<style scoped>
	.baris td {
		height: 10mm;
		vertical-align: middle;
	}
</style>
