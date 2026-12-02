import zhMessages from "@/i18n/locales/zh.json";
import enMessages from "@/i18n/locales/en.json";
import { createTranslator, type TranslationValues } from "./compat/utils";
import { getPreferredLocale } from "./runtime";

/**
 * 在 React 组件之外（例如 zustand store、工具函数）取当前语言的文案。
 * 语言来自 cookie / 路径前缀，与 NextIntlClientProvider 使用同一套判断。
 */
export function translate(key: string, values?: TranslationValues): string {
  const locale =
    typeof document === "undefined" ? "zh" : getPreferredLocale(window.location.pathname);
  const messages = locale === "en" ? enMessages : zhMessages;
  return createTranslator(messages as Record<string, unknown>)(key, values);
}
