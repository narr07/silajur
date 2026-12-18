<template>
	<PrintSheet :margin-top="35">
		<div class="doc rk" style="font-family: Calibri, Carlito, 'Segoe UI', sans-serif; font-size: 12pt; line-height: 1.5; color: black;">
			<p class="text-right">
				{{ data.kota }}, {{ bulanTahun }}
			</p>

			<div class="mt-6">
				<p>Kepada :</p>
				<p>{{ data.kepada }}</p>
			</div>

			<p class="mt-8 text-center font-bold underline" style="font-size: 14pt;">
				Perihal : Permohonan Pencetakan Rekening Koran
			</p>

			<p class="mt-6">
				Yang bertandatangan di bawah ini:
			</p>
			<table class="ml-8 mt-1">
				<tbody>
					<tr v-for="[label, isi] in pemohon" :key="label">
						<td class="w-44 align-top">
							{{ label }}
						</td>
						<td class="align-top">
							: {{ isi }}
						</td>
					</tr>
				</tbody>
			</table>

			<p class="mt-4">
				Dengan ini, mengajukan pencetakan rekening koran :
			</p>
			<table class="ml-8 mt-1">
				<tbody>
					<tr v-for="[label, isi, tebal] in rekening" :key="label">
						<td class="w-44 align-top">
							{{ label }}
						</td>
						<td class="align-top" :class="{ 'font-bold': tebal }">
							: {{ isi }}
						</td>
					</tr>
				</tbody>
			</table>

			<p class="mt-4 text-justify">
				Demikian surat ini saya sampaikan, atas perhatian dan bantuan bapak/ibu saya ucapkan terima kasih.
			</p>

			<div class="mt-8 ml-auto w-72 text-center">
				<p>Hormat Saya,</p>
				<p class="mt-20">
					( {{ data.nama.toUpperCase() }} )
				</p>
			</div>
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	export interface RekeningKoranData {
		kota: string
		/** Tanggal surat `YYYY-MM-DD`; yang dicetak hanya bulan dan tahun. */
		tanggal: string
		kepada: string
		nama: string
		alamat: string
		pekerjaan: string
		noHp: string
		namaRekening: string
		noRekening: string
		dari: string
		sampai: string
		keperluan: string
	}

	const props = defineProps<{ data: RekeningKoranData }>();

	const bulanTahun = computed(() => {
		const [y, m] = props.data.tanggal.split("-").map(Number);
		return y && m ? `${BULAN[m - 1]} ${y}` : "";
	});
	/** `YYYY-MM-DD` -> `DD-MM-YYYY`, seperti contoh surat bank. */
	const tgl = (iso: string) => iso.split("-").reverse().join("-");

	const pemohon = computed(() => [
		["Nama", props.data.nama],
		["Alamat", props.data.alamat],
		["Pekerjaan", props.data.pekerjaan],
		["No. HP", props.data.noHp]
	]);
	const rekening = computed<[string, string, boolean][]>(() => [
		["Nama Rekening", props.data.namaRekening, false],
		["No Rekening", props.data.noRekening, false],
		["Tanggal", `${tgl(props.data.dari)} s.d. ${tgl(props.data.sampai)}`, false],
		["Untuk Keperluan", props.data.keperluan, true]
	]);
</script>
