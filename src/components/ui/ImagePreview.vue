<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useImagePreviewStore } from '@/stores/imagePreviewStore'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    src: string
    variant?: 'avatar' | 'cover' | 'square'
    size?: number
    aspectRatio?: number
    preview?: boolean
    onEdit?: () => void
    /** Shown when `src` cannot be loaded (file missing / broken URL). */
    fallback?: string
  }>(),
  {
    variant: 'square',
    preview: true,
  }
)

const store = useImagePreviewStore()

const cover = computed(() => props.variant !== 'avatar')

/** True once the browser failed to load `src`. */
const failed = ref(false)

const resolvedSrc = computed(() =>
  failed.value && props.fallback ? props.fallback : props.src
)

watch(
  () => props.src,
  () => {
    failed.value = false
  }
)

function onImageError() {
  // Only swap once, so a broken fallback cannot loop forever.
  if (props.fallback && !failed.value) failed.value = true
}

function handleClick() {
  if (!props.preview) return
  store.show(resolvedSrc.value, props.onEdit)
}
</script>

<template>
    <v-hover v-slot="{ isHovering, props: hoverProps }">
        <div
            class="image-preview-wrapper"
            v-bind="{ ...hoverProps, ...$attrs }"
            @click="handleClick"
        >
            <v-img
                :src="resolvedSrc"
                :aspect-ratio="aspectRatio"
                :cover="cover"
                class="image-preview"
                :class="variant"
                @error="onImageError"
            />

            <!-- Overlay -->
            <Transition name="avatar-overlay">
              <div
                v-if="preview && isHovering"
                class="avatar__overlay"
              >
                <v-icon
                  color="white"
                  size="28"
                  icon="$magnifyPlusOutline"
                />
              </div>
            </Transition>
            </div>
    </v-hover>
</template>