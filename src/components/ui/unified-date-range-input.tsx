import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/i18n/compat/client";
import { MonthInput } from "@/components/ui/month-input";
import { PRESENT_VALUES, normalizeMonthText } from "@/components/ui/month-value";

interface UnifiedDateRangeInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

const SEPARATOR = " - ";

function splitRange(rangeValue: string): { start: string; end: string } {
  if (!rangeValue) return { start: "", end: "" };

  if (rangeValue.includes(SEPARATOR)) {
    const [start, end] = rangeValue.split(SEPARATOR);
    return { start: start.trim(), end: (end ?? "").trim() };
  }

  const match = rangeValue.match(/^([^\s]+)\s*(?:-|–|—)\s*([^\s]+)$/);
  if (match) {
    return { start: match[1].trim(), end: match[2].trim() };
  }

  return { start: rangeValue.trim(), end: "" };
}

export function UnifiedDateRangeInput({
  value,
  onChange,
  className
}: UnifiedDateRangeInputProps) {
  const locale = useLocale();
  const isPresent = value.includes("至今") || value.includes("Present");

  const [start, setStart] = useState(() => splitRange(value).start);
  const [end, setEnd] = useState(() => splitRange(value).end);

  useEffect(() => {
    const next = splitRange(value);
    setStart(next.start);
    setEnd(next.end);
  }, [value]);

  const commit = (nextStart: string, nextEnd: string) => {
    const startStr = normalizeMonthText(nextStart);
    const endStr = isPresent
      ? locale === "en"
        ? "Present"
        : "至今"
      : normalizeMonthText(nextEnd);

    if (!startStr && !endStr) {
      onChange("");
      return;
    }
    if (startStr && !endStr) {
      onChange(startStr);
      return;
    }
    onChange(`${startStr}${SEPARATOR}${endStr}`);
  };

  return (
    <div className={cn("flex w-full items-center gap-2", className)}>
      <div className="flex-1">
        <MonthInput
          value={start}
          ariaLabel={locale === "en" ? "Start date" : "开始日期"}
          onChange={(next) => {
            setStart(next);
            commit(next, end);
          }}
        />
      </div>
      <span className="text-muted-foreground">-</span>
      <div className="flex-1">
        <MonthInput
          value={isPresent ? "" : end}
          disabled={isPresent}
          ariaLabel={locale === "en" ? "End date" : "结束日期"}
          onChange={(next) => {
            setEnd(next);
            commit(start, next);
          }}
        />
      </div>
    </div>
  );
}
