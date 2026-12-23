<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { resourceService, type ResourceFormat } from '@/services/resourceService';
import SelectInput from './SelectInput.vue';

const modelValue = defineModel<number | null>();

// Cache ở module-level: nhiều dialog cùng mở cũng chỉ gọi API 1 lần
let formatsPromise: Promise<ResourceFormat[]> | null = null;

function loadFormats(): Promise<ResourceFormat[]> {
  if (!formatsPromise) {
    formatsPromise = resourceService
      .listFormats()
      .then((data) => (Array.isArray(data) ? data : []))
      .catch((error) => {
        formatsPromise = null;
        throw error;
      });
  }
  return formatsPromise;
}

const formats = ref<ResourceFormat[]>([]);
const loading = ref(false);

onMounted(async () => {
  loading.value = true;
  try {
    formats.value = await loadFormats();
  } catch (error) {
    console.error('load resource formats', error);
    formats.value = [];
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <SelectInput
    v-model="modelValue"
    :items="formats"
    item-value="id"
    item-title="name"
    :loading="loading"
    v-bind="$attrs"
  />
</template>

<style scoped lang="scss">
</style>
