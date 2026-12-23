<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { languageService } from '@/services/languageService';
import SelectInput from './SelectInput.vue';

/**
 * Chọn ngôn ngữ nhưng value là BCP-47 code (en, vi, zh...) thay vì id —
 * dùng cho `lang` của resource file. API `/languages` chỉ trả id + name nên
 * code được suy ra từ tên ngôn ngữ (bảng map bên dưới + fallback Intl).
 */
const modelValue = defineModel<string | string[] | null>();

type LanguageOption = { id: number | string; name: string; code: string };

/** Map tên ngôn ngữ (theo API `/languages`) → BCP-47 code. */
const LANGUAGE_NAME_CODE_MAP: Record<string, string> = {
  english: 'en',
  '中文 mandarin': 'zh',
  'português': 'pt',
  'español': 'es',
  'français': 'fr',
  'bahasa malaysia': 'ms',
  'tetun [timor leste]': 'tet',
  swahili: 'sw',
  'deutsche [german]': 'de',
  swedish: 'sv',
  romanian: 'ro',
  vietnamese: 'vi',
  thai: 'th',
  cambodian: 'km',
  filipino: 'fil',
  sinhala: 'si',
  tamil: 'ta',
  luganda: 'lg',
  luo: 'luo',
  ateso: 'teo',
  runyakitara: 'nyn',
  japadola: 'adh',
  'bahasa indonesian': 'id',
  acholi: 'ach',
  assamese: 'as',
  hindi: 'hi',
  'hindi & english': 'hi',
  'hindi & english & tamil': 'hi',
  'iban [malaysia]': 'iba',
  japanese: 'ja',
  lingala: 'ln',
  amharic: 'am',
  creole: 'cpe',
  cantonese: 'yue',
  nepalese: 'ne',
  oromipha: 'om',
  tigringna: 'ti',
  somai: 'so',
  'twi [ghana]': 'tw',
  'fante [ghana]': 'fat',
  'dagaare [ghana]': 'dga',
  'kussal [ghana]': 'kus',
  'likparpan [ghana]': 'lip',
  'buli [ghana]': 'bwu',
  'konkomba [ghana]': 'xon',
  'kasem [ghana]': 'xsm',
  'fra fra [ghana]': 'gur',
  'akan [ghana]': 'ak',
  'guruni [ghana]': 'gur',
  'ewe [ghana]': 'ee',
  'mandarin [traditional]': 'zh-Hant',
  urdu: 'ur',
  panjabi: 'pa',
  sindi: 'sd',
  fasi: 'fa',
  romani: 'rom',
  bengali: 'bn',
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z\u4e00-\u9fff]+/g, ' ')
    .trim();
}

let intlLookup: Map<string, string> | null = null;

/** Fallback: dò ngược tên ngôn ngữ qua Intl.DisplayNames (en + bản địa). */
function buildIntlLookup(): Map<string, string> {
  const map = new Map<string, string>();
  const enNames = (() => {
    try {
      return new Intl.DisplayNames(['en'], { type: 'language' });
    } catch {
      return null;
    }
  })();
  if (!enNames) return map;

  const letters = 'abcdefghijklmnopqrstuvwxyz';
  for (const a of letters) {
    for (const b of letters) {
      const code = a + b;
      try {
        const enName = enNames.of(code);
        if (!enName) continue;
        const enKey = normalizeText(enName);
        if (enKey && enKey !== code) map.set(enKey, code);

        const nativeName = new Intl.DisplayNames([code], { type: 'language' }).of(code);
        if (nativeName) {
          const nativeKey = normalizeText(nativeName);
          if (nativeKey && !map.has(nativeKey)) map.set(nativeKey, code);
        }
      } catch {
        // ignore invalid tag
      }
    }
  }
  return map;
}

function guessLanguageCode(name: string): string {
  const key = String(name ?? '').trim().toLowerCase();
  if (LANGUAGE_NAME_CODE_MAP[key]) return LANGUAGE_NAME_CODE_MAP[key];

  if (!intlLookup) intlLookup = buildIntlLookup();
  const tokens = normalizeText(key).split(' ').filter(Boolean);
  for (const token of tokens) {
    const match = intlLookup.get(token);
    if (match) return match;
  }
  if (tokens.length) {
    const joined = tokens.join(' ');
    const match = intlLookup.get(joined);
    if (match) return match;
  }
  return tokens[0] ?? key;
}

function unwrapLanguages(response: unknown): Array<Record<string, unknown>> {
  const body = ((response as { data?: unknown } | null)?.data ?? response) as Record<string, unknown> | null;
  const items = (body as { items?: unknown } | null)?.items ?? body;
  return Array.isArray(items) ? (items as Array<Record<string, unknown>>) : [];
}

const options = ref<LanguageOption[]>([]);
const loading = ref(false);

onMounted(async () => {
  loading.value = true;
  try {
    const raw = await languageService.getAll({ limit: 200 });
    options.value = unwrapLanguages(raw)
      .filter((item) => item && item.name != null)
      .map((item) => {
        const name = String(item.name);
        const codeRaw = item.code ?? item.language_code ?? item.iso_code;
        return {
          id: item.id as number | string,
          name,
          code: codeRaw ? String(codeRaw) : guessLanguageCode(name),
        };
      });
  } catch (error) {
    console.error('load languages', error);
    options.value = [];
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <SelectInput
    v-model="modelValue"
    :items="options"
    item-value="code"
    item-title="name"
    :loading="loading"
    v-bind="$attrs"
  />
</template>

<style scoped lang="scss">
</style>
