<template>
	<UButton
		color="neutral"
		variant="outline"
		:size="size"
		:trailing-icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
		class="justify-between"
		:class="{ tabular: angkaMode }"
		:aria-label="`Salin ${label ?? tampil}`"
		@click="salin"
	>
		<span class="truncate">{{ tampil }}</span>
	</UButton>
</template>

<script lang="ts" setup>
	// Klik untuk menyalin nilai, lalu tempel (Ctrl+V) di kotak website dinas.
	const props = withDefaults(defineProps<{ nilai: number | string, label?: string, size?: "xs" | "sm" | "md" }>(), { label: undefined, size: "sm" });

	const angkaMode = computed(() => typeof props.nilai === "number");
	const tampil = computed(() => (typeof props.nilai === "number" ? angka(props.nilai) : props.nilai || "-"));
	const { copy, copied } = useClipboard({ legacy: true });
	const toast = useToast();

	const salin = async () => {
		// Angka disalin tanpa titik ribuan: website membuang selain digit.
		await copy(typeof props.nilai === "number" ? String(Math.round(props.nilai)) : props.nilai);
		toast.add({ title: `${props.label ?? "Nilai"} disalin`, description: tampil.value, color: "success", duration: 1500 });
	};
</script>
