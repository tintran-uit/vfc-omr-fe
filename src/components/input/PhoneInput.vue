<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';

/**
 * Phone input: chọn quốc gia (cờ + mã vùng) rồi nhập số.
 * - v-model: số đã combine dạng E.164 (vd `+84918797067`).
 * - Emit thêm `update:country` (ISO2) và `update:nationalNumber`.
 */
const modelValue = defineModel<string | null>();

const props = withDefaults(
  defineProps<{
    id?: string;
    name?: string;
    placeholder?: string;
    rules?: string | Record<string, unknown> | ((v: unknown) => unknown) | unknown[];
    readonly?: boolean;
    disabled?: boolean;
    /** ISO2 mặc định khi chưa có số (mặc định theo browser, fallback VN) */
    defaultCountry?: string;
  }>(),
  {
    id: '',
    name: '',
    placeholder: '',
    rules: () => [],
    readonly: false,
    disabled: false,
    defaultCountry: '',
  },
);

const emit = defineEmits<{
  (e: 'update:country', country: CountryCode): void;
  (e: 'update:nationalNumber', nationalNumber: string): void;
}>();

const { t, locale } = useI18n();

type CountryItem = { code: CountryCode; name: string; dial: string };

function resolveDefaultCountry(): CountryCode {
  const fallback = String(props.defaultCountry || '').toUpperCase();
  if (fallback && isSupportedCountry(fallback)) return fallback as CountryCode;
  try {
    const language = document.documentElement.lang || navigator.language;
    const region = new Intl.Locale(language).region;
    if (region && isSupportedCountry(region)) return region as CountryCode;
  } catch {
    // ignore
  }
  return 'VN';
}

const country = ref<CountryCode>(resolveDefaultCountry());
const nationalDigits = ref('');
const displayNumber = ref('');
const menuOpen = ref(false);
const countrySearch = ref('');
const phoneInputRef = useTemplateRef<HTMLInputElement>('phoneInputRef');
let lastEmitted: string | null = null;

function localizedCountryName(code: string): string {
  for (const tag of [locale.value.replace('ptBR', 'pt-BR'), 'en']) {
    try {
      return new Intl.DisplayNames([tag], { type: 'region' }).of(code) || code;
    } catch {
      continue;
    }
  }
  return code;
}

const countries = computed<CountryItem[]>(() =>
  getCountries()
    .map((code) => ({
      code,
      name: localizedCountryName(code),
      dial: String(getCountryCallingCode(code)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name)),
);

const filteredCountries = computed<CountryItem[]>(() => {
  const query = countrySearch.value.trim().toLowerCase();
  if (!query) return countries.value;
  return countries.value.filter(
    (item) =>
      item.name.toLowerCase().includes(query) ||
      item.code.toLowerCase().includes(query) ||
      `+${item.dial}`.includes(query) ||
      item.dial.includes(query),
  );
});

const dialCode = computed(() => String(getCountryCallingCode(country.value)));

function formatNational(digits: string, code: CountryCode): string {
  if (!digits) return '';
  return new AsYouType(code).input(digits);
}

/** Parse chuỗi phone (E.164 hoặc số nội địa) → country + national digits + hiển thị. */
function applyExternal(raw: string) {
  const value = raw.trim();
  if (!value) {
    nationalDigits.value = '';
    displayNumber.value = '';
    return;
  }

  const parsed = value.startsWith('+')
    ? parsePhoneNumberFromString(value)
    : parsePhoneNumberFromString(value, country.value);

  if (parsed) {
    if (parsed.country && isSupportedCountry(parsed.country)) {
      country.value = parsed.country;
    } else if (parsed.countryCallingCode) {
      const match = countries.value.find((item) => item.dial === parsed.countryCallingCode);
      if (match) country.value = match.code;
    }
    nationalDigits.value = parsed.nationalNumber ?? '';
    displayNumber.value = formatNational(nationalDigits.value, country.value);
    return;
  }

  const digits = value.replace(/\D/g, '').slice(0, 15);
  nationalDigits.value = digits;
  displayNumber.value = digits;
}
/** Trả về phone đã combine (E.164) + thông tin đã parse cho consumer. */
function emitCombined() {
  const digits = nationalDigits.value;
  emit('update:country', country.value);
  emit('update:nationalNumber', digits);

  if (!digits) {
    lastEmitted = '';
    modelValue.value = '';
    return;
  }

  const dial = String(getCountryCallingCode(country.value));
  const parsed = parsePhoneNumberFromString(digits, country.value);
  const national = parsed?.nationalNumber ?? digits.replace(/^0+/, '');
  const combined = parsed?.number ?? `+${dial}${national}`;

  lastEmitted = combined;
  modelValue.value = combined;
}

function onNumberInput(value: string) {
  const raw = String(value ?? '');
  const trimmed = raw.trim();

  // Dán số quốc tế (có dấu +) → tự nhận diện quốc gia
  if (trimmed.startsWith('+')) {
    const parsed = parsePhoneNumberFromString(trimmed);
    if (parsed) {
      if (parsed.country && isSupportedCountry(parsed.country)) {
        country.value = parsed.country;
      }
      nationalDigits.value = parsed.nationalNumber ?? '';
      displayNumber.value = formatNational(nationalDigits.value, country.value);
      emitCombined();
      return;
    }
  }

  const digits = raw.replace(/\D/g, '').slice(0, 15);
  nationalDigits.value = digits;
  displayNumber.value = formatNational(digits, country.value);
  emitCombined();
}

async function selectCountry(code: CountryCode) {
  country.value = code;
  menuOpen.value = false;
  countrySearch.value = '';
  displayNumber.value = formatNational(nationalDigits.value, country.value);
  emitCombined();
  await nextTick();
  phoneInputRef.value?.focus();
}

watch(
  modelValue,
  (value) => {
    const str = String(value ?? '');
    if (lastEmitted !== null && str === lastEmitted) {
      lastEmitted = null;
      return;
    }
    applyExternal(str);
  },
  { immediate: true },
);
</script>

<template>
  <v-input
    :model-value="modelValue ?? ''"
    :rules="rules"
    class="phone-input"
  >
    <div class="phone-field">
      <v-menu
        v-model="menuOpen"
        location="bottom start"
        :disabled="disabled || readonly"
        :close-on-content-click="false"
      >
        <template #activator="{ props: menuProps }">
          <button
            v-bind="menuProps"
            type="button"
            class="phone-country-btn"
            :disabled="disabled || readonly"
            :aria-label="t('phone.selectCountry')"
          >
            <span class="vti__flag phone-country-flag" :class="country.toLowerCase()" />
            <span class="phone-dial-code">+{{ dialCode }}</span>
            <v-icon icon="$chevronDown" size="16" />
          </button>
        </template>

        <v-card class="phone-country-card" elevation="8" rounded="lg">
          <div class="pa-2 pb-1">
            <v-text-field
              v-model="countrySearch"
              :placeholder="t('phone.searchCountry')"
              variant="outlined"
              density="compact"
              hide-details
              clearable
            >
              <template #prepend-inner>
                <v-icon icon="$magnify" size="18" />
              </template>
            </v-text-field>
          </div>

          <v-divider />

          <v-list density="compact" max-height="300" class="overflow-y-auto phone-country-list">
            <v-list-item
              v-for="item in filteredCountries"
              :key="item.code"
              @click="selectCountry(item.code)"
            >
              <template #prepend>
                <span class="vti__flag phone-country-flag" :class="item.code.toLowerCase()" />
              </template>
              <v-list-item-title class="text-body-2">{{ item.name }}</v-list-item-title>
              <template #append>
                <span class="text-body-2 text-medium-emphasis">+{{ item.dial }}</span>
                <v-icon
                  v-if="item.code === country"
                  icon="$check"
                  size="16"
                  class="ms-1 text-primary"
                />
              </template>
            </v-list-item>

            <div v-if="!filteredCountries.length" class="text-body-2 text-medium-emphasis pa-3">
              {{ t('noData') }}
            </div>
          </v-list>
        </v-card>
      </v-menu>

      <input
        :id="id"
        ref="phoneInputRef"
        class="phone-national-input"
        type="tel"
        inputmode="tel"
        autocomplete="tel"
        :name="name || undefined"
        :value="displayNumber"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        @input="onNumberInput(($event.target as HTMLInputElement).value)"
      />
    </div>
  </v-input>
</template>

<style scoped lang="scss">
.phone-field {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  // Khớp chiều cao v-field outlined của các input khác (min-height 41px).
  height: 41px;
  padding-inline: 12px 0;
  // Giống .v-field__outline của các input khác: viền inputBorder nhưng chỉ
  // hiện ở opacity 0.38 khi bình thường (hover 0.87, focus 1).
  border: 1px solid rgba(var(--v-theme-inputBorder), 0.38);
  border-radius: 4px;
  // Cùng nền xám với các input outlined khác (v-text-field, v-select, ...).
  background-color: rgb(var(--v-theme-inputBg));
  transition: border-color 0.15s ease;

  &:hover {
    border-color: rgba(var(--v-theme-inputBorder), var(--v-high-emphasis-opacity));
  }

  &:focus-within {
    border-color: rgb(var(--v-theme-inputBorder));
  }
}

.phone-input.v-input--error .phone-field {
  border-color: rgb(var(--v-theme-error));
}

.phone-input.v-input--disabled .phone-field {
  opacity: var(--v-disabled-opacity);
  pointer-events: none;
}

.phone-country-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
  height: 100%;
  margin: 0;
  padding: 0 10px 0 0;
  border: 0;
  // Vạch kẻ dọc nhạt phân cách mã vùng và ô nhập số (giống bản mobile).
  border-inline-end: 1px solid rgba(var(--v-theme-inputBorder), 0.45);
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: 1;
  cursor: pointer;
  // Bỏ focus ring mặc định (xanh) của trình duyệt, giống input của Vuetify:
  // trạng thái focus được thể hiện qua viền .phone-field (đậm lên như v-field).
  outline: none;
  -webkit-tap-highlight-color: transparent;

  &:focus,
  &:focus-visible {
    outline: none;
    box-shadow: none;
  }

  &:disabled {
    cursor: default;
  }
}

.phone-country-flag {
  flex: 0 0 auto;
  border-radius: 2px;
}

.phone-dial-code {
  font-size: 0.9375rem;
  font-weight: 500;
}

.phone-national-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0 12px 0 10px;
  border: 0;
  outline: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1rem;
  line-height: normal;

  &::placeholder {
    color: rgba(var(--v-theme-on-surface), 0.45);
  }

  &:disabled {
    cursor: default;
  }
}

.phone-country-card {
  display: flex;
  flex-direction: column;
  width: 320px;
  max-width: calc(100vw - 32px);
}

.phone-country-list {
  .phone-country-flag {
    margin-inline-end: 10px;
  }

  :deep(.v-list-item__spacer) {
    width: 0 !important;
  }
}

.phone-country-list :deep(.v-list-item) {
  min-height: 36px;
}
</style>
