<template>
	<UCard :ui="{ body: 'space-y-2' }">
		<div class="flex items-center justify-between gap-2">
			<p class="text-sm font-medium">
				{{ judul }}
			</p>
			<UButton size="xs" icon="i-lucide-file-plus" @click="emit('buat')">
				Buat manual
			</UButton>
		</div>
		<p class="text-xs text-muted">
			Bila belanjanya tidak ada di BKU, isi sendiri tanpa memilih belanja.
		</p>
		<div v-if="items.length" class="space-y-1">
			<UButton
				v-for="m in items"
				:key="m.key"
				block
				:color="m.key === selectedKey ? 'primary' : 'neutral'"
				:variant="m.key === selectedKey ? 'soft' : 'outline'"
				class="justify-start text-left"
				@click="emit('buka', m.key)"
			>
				<div class="min-w-0 w-full">
					<p class="text-sm font-medium line-clamp-2">
						{{ m.judul }}
					</p>
					<p class="text-xs text-muted">
						{{ m.keterangan }}
					</p>
				</div>
			</UButton>
		</div>
	</UCard>
</template>

<script lang="ts" setup>
	/** Daftar isian manual (tanpa belanja BKU) di generator dokumen. */
	defineProps<{
		judul: string
		items: { key: string, judul: string, keterangan: string }[]
		selectedKey: string | null
	}>();
	const emit = defineEmits<{ buat: [], buka: [key: string] }>();
</script>
