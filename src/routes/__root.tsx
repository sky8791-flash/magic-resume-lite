import { createRootRoute, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { NextIntlClientProvider, useTranslations } from "@/i18n/compat/client";
import zhMessages from "@/i18n/locales/zh.json";
import enMessages from "@/i18n/locales/en.json";
import { Providers } from "@/app/providers";
import { getPreferredLocale } from "@/i18n/runtime";
import { LOCALE_CHANGE_EVENT } from "@/hooks/useLocaleSwitch";
import type { Locale } from "@/i18n/config";

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: RootNotFound
});

function RootComponent() {
  const [locale, setLocale] = useState<Locale>(() => getPreferredLocale("/"));

  useEffect(() => {
    const handleLocaleChange = (e: Event) => {
      const customEvent = e as CustomEvent<Locale>;
      if (customEvent.detail === "zh" || customEvent.detail === "en") {
        setLocale(customEvent.detail);
      }
    };
    window.addEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    return () => window.removeEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
  }, []);

  const messages = locale === "en" ? enMessages : zhMessages;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  }, [locale]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Shanghai">
      <Providers>
        <Outlet />
      </Providers>
    </NextIntlClientProvider>
  );
}

function RootNotFound() {
  const t = useTranslations("common");
  return (
    <main className="min-h-screen flex items-center justify-center">
      <p className="text-muted-foreground">{t("notFound")}</p>
    </main>
  );
}
