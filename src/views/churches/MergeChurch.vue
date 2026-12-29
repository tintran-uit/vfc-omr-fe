<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import FormPageShell from "@/components/shared/FormPageShell.vue";
import ChurchSelectInput from "@/components/input/ChurchSelectInput.vue";
import {
  churchService,
  type MergeChurchSummary,
} from "@/services/churchService";
import { useMessageStore } from "@/stores/messageStore";

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const messageStore = useMessageStore();

const primaryId = computed(() => String(route.params.id ?? ""));

type PrimaryChurch = {
  id?: number | string;
  name?: string;
  is_mother?: boolean;
  is_mother_church?: boolean;
  is_msc?: boolean;
  is_first_msc?: boolean;
  disabled?: boolean;
};

const primaryChurch = ref<PrimaryChurch | null>(null);
const secondaryChurchId = ref<number | string | null>(null);
const merging = ref(false);

const primaryName = computed(
  () => primaryChurch.value?.name || `#${primaryId.value}`,
);

const formRef = ref();

const requiredSecondaryRule = (value: unknown) =>
  (value !== null && value !== undefined && String(value) !== "") ||
  t("churchMerge.selectSecondaryRequired");

const fetchPrimaryChurch = async () => {
  try {
    primaryChurch.value = (await churchService.get(primaryId.value)) as PrimaryChurch;
  } catch (error) {
    console.error(error);
  }
};

watch(primaryId, fetchPrimaryChurch, { immediate: true });

function churchBadges(church?: MergeChurchSummary | PrimaryChurch | null) {
  if (!church) return [];
  const raw = church as Record<string, unknown>;
  const badges: Array<{ key: string; label: string; color: string }> = [];

  if (raw.is_mother || raw.is_mother_church) {
    badges.push({ key: "mother", label: t("church.mother"), color: "success" });
  }
  if (raw.is_msc) {
    badges.push({ key: "msc", label: t("church.msc"), color: "warning" });
  }
  if (raw.is_first_msc) {
    badges.push({ key: "firstMsc", label: t("churchMerge.badgeFirstMsc"), color: "warning" });
  }
  if (raw.disabled) {
    badges.push({ key: "disabled", label: t("churchMerge.badgeDisabled"), color: "error" });
  }

  return badges;
}

/**
 * Click MERGE:
 * 1) Gọi API preview để kiểm tra có merge được không.
 *    - Không merge được (can_merge = false) → hiện thông báo và dừng.
 * 2) Nếu merge được → gọi tiếp API merge.
 */
async function runMerge() {
  if (merging.value) return;

  const { valid } = (await formRef.value?.validate()) ?? { valid: false };
  if (!valid) return;

  merging.value = true;

  try {
    const preview = await churchService.mergePreview(primaryId.value, {
      secondary_church_id: secondaryChurchId.value as number | string,
    });

    if (!preview?.can_merge) {
      const reasons = (preview?.blocking_reasons ?? []).filter(Boolean);
      messageStore.error(
        reasons.length
          ? `${t("churchMerge.cannotMerge")}: ${reasons.join("; ")}`
          : t("churchMerge.cannotMerge"),
      );
      return;
    }

    const secondaryName =
      preview.secondary_church?.name || `#${secondaryChurchId.value}`;

    await churchService.merge(primaryId.value, {
      secondary_church_id: secondaryChurchId.value as number | string,
      reason: `Merged duplicate church into Primary Church #${primaryId.value}`,
    });

    messageStore.info(
      t("churchMerge.mergeSuccess", {
        primary: primaryName.value,
        secondary: secondaryName,
      }),
    );
    router.push({ name: "ChurchDetail", params: { id: primaryId.value } });
  } catch (error) {
    console.error(error);
  } finally {
    merging.value = false;
  }
}
</script>

<template>
  <FormPageShell
    title-key="churchMerge.title"
    hide-back
  >
    <template #header-right>
      <v-btn
        color="primary"
        variant="outlined"
        :to="{ name: 'ChurchDetail', params: { id: primaryId } }"
      >
        <v-icon>$arrowLeft</v-icon>
        {{ $t("churchMerge.backToChurch", { name: primaryName }) }}
      </v-btn>
    </template>

    <v-alert
      type="warning"
      variant="tonal"
      density="compact"
      class="mb-4"
      :text="$t('churchMerge.hint')"
    />

    <!-- Form (cùng style trang Add Church: label trên field, nút ở góc phải dưới) -->
    <v-form
      ref="formRef"
      @submit.prevent="runMerge"
    >
      <v-row dense>
        <v-col cols="12" md="5">
          <div class="d-inline-flex align-center flex-wrap mb-1">
            <v-label
              class="mb-0"
              :for="`merge-primary-${primaryId}`"
            >
              {{ $t("churchMerge.primaryChurch") }}
            </v-label>
          </div>
          <v-text-field
            :id="`merge-primary-${primaryId}`"
            :model-value="primaryName"
            variant="outlined"
            density="compact"
            readonly
            hide-details
            class="input-field--readonly"
            :tabindex="-1"
          >
            <template #append-inner>
              <span class="text-medium-emphasis text-body-2">#{{ primaryId }}</span>
            </template>
          </v-text-field>
          <div
            v-if="churchBadges(primaryChurch).length"
            class="d-flex flex-wrap ga-1 mt-2"
          >
            <v-chip
              v-for="badge in churchBadges(primaryChurch)"
              :key="badge.key"
              size="x-small"
              :color="badge.color"
              variant="tonal"
            >
              {{ badge.label }}
            </v-chip>
          </div>
        </v-col>

        <!-- Mũi tên thể hiện secondary church merge về primary church -->
        <v-col
          cols="12"
          md="auto"
          class="merge-arrow-col"
        >
          <div class="merge-arrow-box">
            <v-icon
              icon="$arrowLeftThin"
              size="32"
              class="merge-arrow"
            />
          </div>
        </v-col>

        <v-col cols="12" md="5">
          <div class="d-inline-flex align-center flex-wrap mb-1">
            <v-label class="mb-0">
              {{ $t("churchMerge.secondaryChurch") }}
              <span class="text-error">*</span>
            </v-label>
          </div>
          <div class="merge-field">
            <ChurchSelectInput
              v-model="secondaryChurchId"
              placeholder="churchMerge.selectChurch"
              :exclude-ids="[primaryId]"
              :clearable="false"
              :rules="[requiredSecondaryRule]"
            />
          </div>
        </v-col>
      </v-row>

      <v-row class="mt-1">
        <v-col
          cols="12"
          class="pt-0 pb-0 text-end"
        >
          <v-btn
            type="button"
            color="primary"
            variant="flat"
            :loading="merging"
            :disabled="merging"
            @click="runMerge"
          >
            <v-icon start>$merge</v-icon>
            {{ $t("churchMerge.mergeButton") }}
          </v-btn>
        </v-col>
      </v-row>
    </v-form>

    <!-- Details of Merge function (legend / what happens / important) -->
    <v-card
      variant="outlined"
      elevation="0"
      class="mt-4"
    >
      <v-card-title class="text-subtitle-1 font-weight-medium d-flex align-center ga-2">
        <v-icon
          icon="$informationOutline"
          size="20"
        />
        {{ $t("churchMerge.detailsTitle") }}
      </v-card-title>
      <v-divider />

      <v-card-text class="merge-details text-body-2">
        <div class="font-weight-medium mb-1">{{ $t("churchMerge.legendTitle") }}</div>
        <ul class="merge-details__list">
          <li>{{ $t("churchMerge.legendPc") }}</li>
          <li>{{ $t("churchMerge.legendSc") }}</li>
        </ul>

        <div class="font-weight-medium mt-4 mb-1">{{ $t("churchMerge.whatHappensTitle") }}</div>
        <ul class="merge-details__list">
          <li>{{ $t("churchMerge.whatHappensPrimary") }}</li>
          <li>{{ $t("churchMerge.whatHappensMove") }}</li>
          <li>{{ $t("churchMerge.whatHappensHierarchy") }}</li>
          <li>{{ $t("churchMerge.whatHappensInactive") }}</li>
          <li>{{ $t("churchMerge.whatHappensNoDelete") }}</li>
        </ul>

        <div class="merge-details__important font-weight-bold mt-4 mb-1 text-error">
          {{ $t("churchMerge.importantTitle") }}
        </div>
        <ul class="merge-details__list merge-details__list--important">
          <li>{{ $t("churchMerge.importantCareful") }}</li>
          <li>{{ $t("churchMerge.importantSupport") }}</li>
        </ul>
      </v-card-text>
    </v-card>
  </FormPageShell>
</template>

<style scoped lang="scss">
/* ChurchSelectInput render sẵn 1 <v-label> rỗng → ẩn đi để label do trang tự vẽ
   (giống DynamicFormDefault của trang Add Church) và thẳng hàng với field bên trái. */
.merge-field :deep(.v-label) {
  display: none;
}

.merge-arrow-col {
  display: flex;
  justify-content: center;
}

.merge-arrow-box {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  /* = chiều cao label + mb-1 → mũi tên ngang hàng với 2 input */
  margin-top: 26px;
}

.merge-arrow {
  color: rgb(var(--v-theme-darkText));
  /* mobile: 2 field xếp dọc → mũi tên chỉ lên trên (về primary) */
  transform: rotate(90deg) scaleX(1.3);

  @media (min-width: 960px) {
    /* desktop: primary ở bên trái → mũi tên chỉ sang trái, kéo dài & mảnh hơn */
    transform: scaleX(1.3);
  }
}

@media (min-width: 960px) {
  [dir="rtl"] .merge-arrow {
    transform: scaleX(-1.3);
  }
}

@media (max-width: 959px) {
  .merge-arrow-box {
    height: 32px;
    margin-top: 8px;
  }
}

.merge-details__list {
  margin: 0;
  padding-inline-start: 20px;
  color: rgba(var(--v-theme-on-surface), 0.8);

  li + li {
    margin-top: 4px;
  }
}

.merge-details__list--important li::marker {
  color: rgb(var(--v-theme-error));
}
</style>
