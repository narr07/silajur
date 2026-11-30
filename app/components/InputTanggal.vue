<template>
	<div class="space-y-1">
		<UInputDate
			ref="isian"
			:model-value="tanggal"
			locale="id-ID"
			:size="size"
			:disabled="disabled"
			:class="lebar ? 'w-full' : ''"
			@update:model-value="(v) => ubah(v as CalendarDate | null | undefined)"
		>
			<template #trailing>
				<UPopover v-model:open="kalenderBuka" :reference="isian?.inputsRef?.[3]?.$el">
					<UButton
						color="neutral"
						variant="link"
						:size="size === 'xs' ? 'xs' : 'sm'"
						icon="i-lucide-calendar"
						aria-label="Pilih tanggal dari kalender"
						title="Pilih dari kalender"
						class="px-0"
						:disabled="disabled"
					/>
					<template #content>
						<UCalendar
							:model-value="tanggal"
							locale="id-ID"
							class="p-2"
							@update:model-value="(v) => pilih(v as CalendarDate | null | undefined)"
						/>
					</template>
				</UPopover>
			</template>
		</UInputDate>
		<p v-if="teksLama" class="text-xs text-warning">
			Isian lama "{{ teksLama }}" tidak terbaca sebagai tanggal. Ketik atau pilih ulang.
		</p>
	</div>
</template>

<script lang="ts" setup>
	import type { CalendarDate } from "@internationalized/date";
	import { parseDate } from "@internationalized/date";

	/**
	 * Isian tanggal: diketik per bagian (tgl/bln/thn) atau dipilih dari kalender.
	 * `format="iso"` menyimpan "2026-01-02" (pengganti `<UInput type="date">`);
	 * `format="panjang"` menyimpan "2 Januari 2026" untuk isian teks yang langsung dicetak.
	 */
	const props = withDefaults(defineProps<{
		format?: "iso" | "panjang"
		size?: "xs" | "sm" | "md" | "lg" | "xl"
		disabled?: boolean
		/** Lebar penuh (bawaan); false untuk isian sempit di tabel. */
		lebar?: boolean
	}>(), { format: "iso", size: "md", disabled: false, lebar: true });

	const model = defineModel<string | null | undefined>();
	const isian = useTemplateRef<{ inputsRef?: { $el: HTMLElement }[] }>("isian");
	const kalenderBuka = ref(false);

	const iso = computed(() => isoDariTeks(model.value));
	const tanggal = computed(() => {
		if (!iso.value) return undefined;
		try {
			return parseDate(iso.value);
		} catch {
			return undefined;
		}
	});
	/** Teks tersimpan yang tidak bisa dibaca sebagai tanggal (mis. diketik bebas sebelumnya). */
	const teksLama = computed(() => (model.value?.trim() && !iso.value ? model.value.trim() : ""));

	const tulis = (v: CalendarDate | null | undefined) => {
		if (!v) {
			// Bagian tanggal dikosongkan: jangan hapus teks lama yang tidak terbaca.
			if (!teksLama.value) model.value = "";
			return;
		}
		const s = v.toString();
		model.value = props.format === "panjang" ? tanggalPanjang(s) : s;
	};
	const ubah = (v: CalendarDate | null | undefined) => tulis(v);
	const pilih = (v: CalendarDate | null | undefined) => {
		tulis(v);
		kalenderBuka.value = false;
	};
</script>
