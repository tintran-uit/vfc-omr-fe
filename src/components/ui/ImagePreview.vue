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
    /**
     * When the image fails to load (missing file / broken URL), render a plain
     * gray block instead of the broken image — so "no image yet" and
     * "image is broken" stay visually distinguishable.
     */
    hideOnError?: boolean
  }>(),
  {
    variant: 'square',
    preview: true,
    hideOnError: false,
  }
)

const store = useImagePreviewStore()

const cover = computed(() => props.variant !== 'avatar')

/** True once the browser failed to load `src`. */
const failed = ref(false)

const showErrorBlock = computed(() => failed.value && props.hideOnError)

watch(
  () => props.src,
  () => {
    failed.value = false
  }
)

function onImageError() {
  if (props.hideOnError) failed.value = true
}

function handleClick() {
  if (!props.preview || showErrorBlock.value) return
  store.show(props.src, props.onEdit)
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
                v-if="!showErrorBlock"
                :src="src"
                :aspect-ratio="aspectRatio"
                :cover="cover"
                class="image-preview"
                :class="variant"
                @error="onImageError"
            />
            <!-- Broken image: plain gray block, no placeholder artwork -->
            <div
                v-else
                class="image-preview-error"
            />

            <!-- Overlay -->
            <Transition name="avatar-overlay">
              <div
                v-if="preview && isHovering && !showErrorBlock"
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