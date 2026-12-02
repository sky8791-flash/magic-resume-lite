import { useCallback } from "react";
import { useLocale } from "@/i18n/compat/client";
import { locales, localeNames, type Locale } from "@/i18n/config";
import { getLocaleFromPathname, replacePathLocale } from "@/i18n/runtime";
import { useLocation, useRouter } from "@tanstack/react-router";

export const LOCALE_CHANGE_EVENT = "app:locale-change";

export function dispatchLocaleChange(nextLocale: Locale) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<Locale>(LOCALE_CHANGE_EVENT, { detail: nextLocale })
    );
  }
}

/**
 * 统一的国际化语言切换 Hook
 * 抽离了 Cookie 写入、事件广播、路径重写和 TanStack Router 同步逻辑
 */
export function useLocaleSwitch() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = useLocation({
    select: (location) => location.pathname,
  });

  const switchLocale = useCallback(
    (nextLocale: Locale) => {
      if (typeof document !== "undefined") {
        document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
      }

      dispatchLocaleChange(nextLocale);

      const currentPathLocale = getLocaleFromPathname(pathname);
      const nextPathname = currentPathLocale
        ? replacePathLocale(pathname, nextLocale)
        : null;

      if (nextPathname && nextPathname !== pathname) {
        // 本项目路由不带语言前缀（路由树里没有 /$locale），
        // 用整页跳转替换路径，避免 navigate 到不存在的路由而抛错。
        window.location.assign(nextPathname);
        return;
      }

      router.invalidate();
    },
    [pathname, router]
  );

  const toggleLocale = useCallback(() => {
    const nextLocale: Locale = locale === "zh" ? "en" : "zh";
    switchLocale(nextLocale);
  }, [locale, switchLocale]);

  return {
    locale,
    locales,
    localeNames,
    switchLocale,
    toggleLocale,
  };
}
