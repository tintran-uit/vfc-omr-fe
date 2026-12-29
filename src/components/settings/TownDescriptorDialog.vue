<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { cityService, type CityItem } from "@/services/cityService";
import CountrySelectInput from "@/components/input/CountrySelectInput.vue";
import { useMessageStore } from "@/stores/messageStore";
import { extractApiError } from "@/utils/formErrors";

const props = withDefaults(
  defineProps<{
    /** null = thêm mới, có id = sửa */
    city?: CityItem | null;
  }>(),
  {
    city: null,
  },
);

const emit = defineEmits<{
  (e: "saved"): void;
}>();

const open = defineModel<boolean>({ default: false });

const { t } = useI18n();
const messageStore = useMessageStore();
const formRef = useTemplateRef("formRef");

const name = ref("");
const countryId = ref<number | string | null>(null);
const saving = ref(false);
const loadingDetail = ref(false);
const serverError = ref("");

const isEdit = computed(() => props.city?.id != null);

const nameRules = [
  (value: string) =>
    !!String(value || "").trim() ||
    t("validation.required", { field: t("townDescriptorReport.labelName") }),
];

const countryRules = [
  (value: unknown) =>
    (value !== null && value !== undefined && String(value) !== "") ||
    t("validation.required", { field: t("townDescriptorReport.labelCountry") }),
];

watch(open, async (isOpen) => {
  if (!isOpen) return;

  name.value = props.city?.name?.trim() ?? "";
  countryId.value = props.city?.country_id ?? props.city?.country?.id ?? null;
  serverError.value = "";
  await nextTick();
  formRef.value?.resetValidation();

  // Sửa: lấy dữ liệu mới nhất của town qua GET /cities/:id.
  const cityId = props.city?.id;
  if (cityId == null) return;

  loadingDetail.value = true;
  try {
    const detail = await cityService.getById(cityId);
    if (!open.value) return;

    if (detail?.name != null) name.value = String(detail.name).trim();
    const detailCountryId = detail?.country_id ?? detail?.country?.id ?? null;
    if (detailCountryId != null && String(detailCountryId) !== "") {
      countryId.value = detailCountryId;
    }
  } catch (error) {
    console.error(error);
    // Không lấy được chi tiết thì giữ dữ liệu từ dòng của bảng.
  } finally {
    loadingDetail.value = false;
  }
});

async function handleSubmit() {
  const { valid } = await formRef.value.validate();
  if (!valid) return;

  const payload = {
    name: name.value.trim(),
    country_id: countryId.value as number | string,
  };

  saving.value = true;
  serverError.value = "";

  try {
    if (isEdit.value) {
      const result = await cityService.update(props.city!.id, payload);
      const mergedCity = result?.city?.name ?? payload.name;

      if (result?.merged) {
        messageStore.info(
          t("townDescriptorReport.mergeSuccess", {
            city: mergedCity,
            churches: result.churches_updated ?? 0,
            users: result.users_updated ?? 0,
            visits: result.visits_updated ?? 0,
            events: result.events_updated ?? 0,
          }),
        );
      } else {
        messageStore.info(t("townDescriptorReport.updateSuccess"));
      }
    } else {
      await cityService.create(payload);
      messageStore.info(t("townDescriptorReport.createSuccess"));
    }

    emit("saved");
    open.value = false;
  } catch (error) {
    const { message, errors } = extractApiError(error);
    serverError.value =
      errors.name?.[0] || errors.country_id?.[0] || message || t("genericSaveError");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <v-dialog
    v-model="open"
    max-width="440"
  >
    <v-card
      rounded="lg"
      elevation="4"
    >
      <div class="d-flex align-center justify-space-between ga-3 px-4 pt-4 pb-3">
        <span class="text-h6 font-weight-bold text-high-emphasis">
          {{ isEdit ? $t("townDescriptorReport.editTitle") : $t("townDescriptorReport.addTitle") }}
        </span>
        <v-btn
          icon
          variant="text"
          size="small"
          :aria-label="$t('close')"
          @click="open = false"
        >
          <v-icon
            icon="$close"
            size="20"
          />
        </v-btn>
      </div>

      <v-divider />

      <v-form
        ref="formRef"
        class="px-4 py-4"
        @submit.prevent="handleSubmit"
      >
        <v-label class="mb-1 d-block">{{ $t("townDescriptorReport.labelCountry") }}</v-label>
        <CountrySelectInput
          v-model="countryId"
          :rules="countryRules"
          :clearable="false"
          :disabled="loadingDetail"
          class="mb-4"
        />

        <v-label class="mb-1 d-block">{{ $t("townDescriptorReport.labelName") }}</v-label>
        <v-text-field
          v-model="name"
          variant="outlined"
          density="compact"
          :rules="nameRules"
          :disabled="loadingDetail"
          autofocus
        />

        <div
          v-if="serverError"
          class="text-error text-body-2 mt-2"
        >
          {{ serverError }}
        </div>

        <div class="d-flex justify-end ga-2 mt-4">
          <v-btn
            type="button"
            variant="text"
            @click="open = false"
          >
            {{ $t("cancel") }}
          </v-btn>
          <v-btn
            type="submit"
            color="primary"
            variant="flat"
            :loading="saving"
            :disabled="loadingDetail"
          >
            {{ $t("save") }}
          </v-btn>
        </div>
      </v-form>
    </v-card>
  </v-dialog>
</template>
