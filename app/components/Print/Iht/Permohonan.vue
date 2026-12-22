<template>
	<PrintSheet>
		<div class="doc iht">
			<PrintKopSurat ringkas />
			<PrintFields
				label-width="5.5rem"
				:rows="[
					['Nomor', d.nomorPermohonan || '....................................'],
					['Lampiran', d.jadwal.length ? '1 lembar' : '-'],
					['Perihal', 'Permohonan Narasumber']
				]"
			>
				<template #value-2="{ value }">
					<b>{{ value }}</b>
				</template>
			</PrintFields>

			<div class="mt-5">
				<p>Kepada Yth.</p>
				<p>{{ n.nama }}</p>
				<p v-if="n.jabatan || n.instansi">
					{{ [n.jabatan, n.instansi].filter(Boolean).join(" ") }}
				</p>
				<p>di</p>
				<p class="pl-8">
					Tempat
				</p>
			</div>

			<p class="mt-5">
				Dengan hormat,
			</p>
			<p class="mt-2 text-justify indent-8">
				Dalam rangka meningkatkan kompetensi guru, {{ namaSekolahRapi(sekolah?.nama) || "sekolah kami" }} akan menyelenggarakan
				{{ d.namaKegiatan }} dengan tema "{{ d.tema }}" yang dibiayai dari dana Bantuan Operasional Satuan Pendidikan (BOSP)
				Tahun Anggaran {{ d.tanggal.slice(0, 4) }}. Kegiatan tersebut akan dilaksanakan pada:
			</p>
			<PrintFields
				class="my-3 ml-8"
				label-width="8rem"
				:rows="[
					['Hari / Tanggal', `${hariDari(d.tanggal)}, ${tanggalPanjang(d.tanggal)}`],
					['Waktu', `${jam(d.waktuMulai)} s.d. ${jam(d.waktuSelesai)} ${d.zona}`],
					['Tempat', d.tempat],
					['Materi', n.materi || d.tema]
				]"
			/>
			<p class="text-justify indent-8">
				Sehubungan dengan hal tersebut, kami mohon kesediaan Bapak/Ibu untuk menjadi narasumber pada kegiatan tersebut.
				Jadwal kegiatan kami lampirkan bersama surat ini.
			</p>
			<p class="mt-2 text-justify indent-8">
				Demikian permohonan ini kami sampaikan. Atas perhatian dan kesediaan Bapak/Ibu, kami ucapkan terima kasih.
			</p>

			<PrintTandaTangan :signers="signers" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: IhtData, n: NarasumberIht }>();
	const { pengaturan, sekolah } = useDocContext();

	const signers = computed<Penandatangan[]>(() => {
		const p = pengaturan.value?.pejabat;
		return [{
			atas: [pengaturan.value?.cetak.kota, tanggalPanjang(props.d.tanggalSurat)].filter(Boolean).join(", "),
			jabatan: jabatanKepala(sekolah.value?.nama),
			nama: p?.kepalaSekolah,
			nip: p?.nipKepalaSekolah
		}];
	});
</script>

<style scoped>
	.iht {
		font-size: 12pt;
	}
	.iht :deep(.ttd) {
		font-size: 12pt;
	}
</style>
