import { useResumeStore } from "@/store/useResumeStore";
import { useTranslations } from "@/i18n/compat/client";
import { cn } from "@/lib/utils";
import Field from "../Field";

const SkillPanel = () => {
  const t = useTranslations("workbench.skillPanel");
  const skillContent = useResumeStore(
    (state) => state.activeResume?.skillContent
  );
  const updateSkillContent = useResumeStore(
    (state) => state.updateSkillContent
  );
  const handleChange = (value: string) => {
    updateSkillContent(value);
  };

  return (
    <div
      className={cn(
        "rounded-lg border p-4",
        "bg-card",
        "border-border"
      )}
    >
      <Field
        value={skillContent ?? ""}
        onChange={handleChange}
        type="editor"
        placeholder={t("placeholder")}
      />
    </div>
  );
};

export default SkillPanel;
