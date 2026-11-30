<template>
	<div class="flex flex-wrap items-end gap-2">
		<UFormField label="Nama produk" class="w-full sm:w-72">
			<UInput v-model="model.cari" icon="i-lucide-search" size="sm" :placeholder="placeholder" class="w-full" />
		</UFormField>
		<UFormField label="Harga dari">
			<UInputNumber
				v-model="model.hargaMin"
				:min="0"
				:step="1000"
				size="sm"
				locale="id-ID"
				:format-options="{ maximumFractionDigits: 0 }"
				placeholder="Rp 0"
				class="w-36"
			/>
		</UFormField>
		<UFormField label="sampai">
			<UInputNumber
				v-model="model.hargaMaks"
				:min="0"
				:step="1000"
				size="sm"
				locale="id-ID"
				:format-options="{ maximumFractionDigits: 0 }"
				placeholder="tak terbatas"
				class="w-36"
			/>
		</UFormField>
		<UFormField label="Urutkan">
			<USelect v-model="model.urut" :items="URUT_PRODUK" size="sm" icon="i-lucide-arrow-up-down" class="w-44" />
		</UFormField>
		<UButton
			v-if="aktif"
			size="sm"
			color="neutral"
			variant="ghost"
			icon="i-lucide-x"
			@click="Object.assign(model, saringanKosong(model.urut))"
		>
			Hapus saringan
		</UButton>
		<span class="text-xs text-muted ml-auto self-center">{{ jumlah }} produk</span>
	</div>
</template>

<script lang="ts" setup>
	withDefaults(defineProps<{ jumlah: number, placeholder?: string }>(), { placeholder: "mis. kertas hvs a4" });
	const model = defineModel<SaringProduk>({ required: true });
	const aktif = computed(() => !!model.value.cari.trim() || !!model.value.hargaMin || !!model.value.hargaMaks);
</script>
