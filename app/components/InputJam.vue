<template>
	<div class="space-y-1">
		<UInputTime
			:model-value="waktu"
			:hour-cycle="24"
			locale="id-ID"
			:size="size"
			:disabled="disabled"
			icon="i-lucide-clock"
			@update:model-value="(v) => ubah(v as Time | null | undefined)"
		/>
		<p v-if="format === 'teks' && model && tampilTeks" class="text-xs text-muted">
			Tercetak: {{ model }}
		</p>
	</div>
</template>

<script lang="ts" setup>
	import { Time } from "@internationalized/date";

	/**
	 * Isian jam (jam:menit, 24 jam) memakai UInputTime.
	 * `format="iso"` menyimpan "08:30" (pengganti `<UInput type="time">`);
	 * `format="teks"` mengganti jam di kalimat yang tersimpan, mis. "Pukul 08.30 WIB s.d. selesai".
	 */
	const props = withDefaults(defineProps<{
		format?: "iso" | "teks"
		size?: "xs" | "sm" | "md" | "lg" | "xl"
		disabled?: boolean
		/** Tampilkan kalimat lengkap yang akan tercetak (mode teks). */
		tampilTeks?: boolean
	}>(), { format: "iso", size: "md", disabled: false, tampilTeks: true });

	const model = defineModel<string | null | undefined>();

	const waktu = computed(() => {
		const j = jamDariTeks(model.value);
		return j ? new Time(j.jam, j.menit) : undefined;
	});

	const ubah = (v: Time | null | undefined) => {
		if (!v) {
			// Isian iso boleh dikosongkan; kalimat (mode teks) tidak dihapus karena bisa berisi teks lain.
			if (props.format === "iso") model.value = "";
			return;
		}
		model.value = tulisJam(model.value, v.hour, v.minute, props.format);
	};
</script>
