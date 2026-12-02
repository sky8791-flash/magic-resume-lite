import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { normalizeMonthText } from "@/components/ui/month-value";

interface MonthInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  ariaLabel: string;
  placeholder?: string;
}

/**
 * Lightweight month input: a plain text field that keeps the "YYYY/MM" string
 * contract used by every template, importer and exporter.
 *
 * Free typing stays in a local draft; the value is normalized ("2024-7" ->
 * "2024/07") and committed on blur or Enter, so the shared state never holds
 * half-typed text.
 */
export function MonthInput({
  value,
  onChange,
  disabled,
  className,
  ariaLabel,
  placeholder = "YYYY/MM"
}: MonthInputProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const commit = (text: string) => {
    const normalized = normalizeMonthText(text);
    setDraft(normalized);
    if (normalized !== value) onChange(normalized);
  };

  return (
    <Input
      value={draft}
      inputMode="numeric"
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn("h-9 shadow-sm", disabled && "opacity-50", className)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={(event) => commit(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit((event.target as HTMLInputElement).value);
        }
        if (event.key === "Escape") {
          setDraft(value);
        }
      }}
    />
  );
}
