import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { MonthInput } from "@/components/ui/month-input";
import { PRESENT_VALUES, normalizeMonthText } from "@/components/ui/month-value";

interface UnifiedDateInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  isRequired?: boolean;
  className?: string;
}

export function UnifiedDateInput({
  value,
  onChange,
  isRequired,
  className
}: UnifiedDateInputProps) {
  const locale = useLocale();
  const t = useTranslations("field");
  const isPresent = PRESENT_VALUES.has(value.trim()) || value.includes("至今") || value.includes("Present");

  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <div className={cn("w-full", className)}>
      <MonthInput
        value={isPresent ? "" : draft}
        disabled={isPresent}
        ariaLabel={locale === "en" ? "Date" : "日期"}
        onChange={(next) => {
          setDraft(next);
          onChange(normalizeMonthText(next));
        }}
      />
      {isRequired && !value ? (
        <p className="mt-1 text-xs text-destructive">{t("required")}</p>
      ) : null}
    </div>
  );
}
