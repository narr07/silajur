<template>
	<PrintSheet>
		<div class="doc">
			<PrintJudulDokumen judul="Laporan Kegiatan Ekstrakurikuler" :baris="[d.namaEkskul, sekolah?.nama ?? '', `Bulan ${bulanTahun(d)}`]" />
			<PrintFields
				class="mb-3"
				label-width="9rem"
				:rows="[
					['Pembina', d.pembina.map((p) => p.nama).filter(Boolean).join(', ') || '-'],
					['Jadwal', `Setiap hari ${HARI[d.hariLatihan]}, pukul ${jam(d.jamLatihan)}`],
					['Tempat', d.tempat],
					['Jumlah pertemuan', `${d.pertemuan.length} kali`]
				]"
			/>
			<p class="font-bold">
				Materi yang diberikan:
			</p>
			<ol class="mb-3 list-decimal pl-8">
				<li v-for="p in d.pertemuan" :key="p.tanggal">
					{{ tanggalPanjang(p.tanggal) }}: {{ p.materi }}
				</li>
			</ol>
			<p class="font-bold">
				Hasil kegiatan:
			</p>
			<p class="text-justify indent-8 whitespace-pre-line">
				{{ d.laporan }}
			</p>
			<p class="mt-2 text-justify">
				Daftar hadir pembina, daftar hadir murid, jurnal kegiatan, dan dokumentasi terlampir.
			</p>
			<PrintTandaTangan :signers="[kepala('Mengetahui,'), { atas: tempatTanggal(d.pertemuan.at(-1)?.tanggal ?? ''), jabatan: 'Pembina', nama: d.pembina[0]?.nama, nip: d.pembina[0]?.nip }]" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	defineProps<{ d: EkskulData }>();
	const { sekolah, kepala, tempatTanggal } = useTtd();
</script>
