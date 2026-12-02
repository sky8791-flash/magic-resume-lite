
import React, { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { DEFAULT_TEMPLATES } from "@/config";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/store/useResumeStore";
import { useAutoOnePage } from "@/hooks/useAutoOnePage";
import { useTranslations } from "@/i18n/compat/client";
import { normalizeFontFamily } from "@/utils/fonts";
import { getPageContentHeight, RESUME_LAYOUT_CSS } from "@/utils/resumeLayout";
import ResumeTemplateComponent from "../templates";

interface PreviewPanelProps {
  sidePanelCollapsed: boolean;
  editPanelCollapsed: boolean;
  previewPanelCollapsed: boolean;
  toggleSidePanel: () => void;
  toggleEditPanel: () => void;
  togglePreviewPanel: () => void;
}

const PageBreakLine = React.memo(
  ({
    pageNumber,
    contentPerPagePx,
    pagePadding,
  }: {
    pageNumber: number;
    contentPerPagePx: number;
    pagePadding: number;
  }) => {
    const t = useTranslations("previewDock");
    // 预览中 #resume-preview 有 padding-top，内容从 pagePadding 位置开始
    // 每页能容纳 contentPerPagePx 高度的内容（与 Puppeteer PDF margin 一致）
    // 第 N 页结束位置 = pagePadding + N * contentPerPagePx
    const top = pagePadding + pageNumber * contentPerPagePx;

    return (
      <div
        className="absolute left-0 right-0 pointer-events-none page-break-line"
        style={{ top: `${top}px` }}
      >
        <div className="relative w-full">
          <div className="absolute w-full border-t-2 border-dashed border-red-400" />
          <div className="absolute right-0 -top-6 text-xs text-red-500">
            {t("pageBreak", { page: pageNumber })}
          </div>
        </div>
      </div>
    );
  }
);

PageBreakLine.displayName = "PageBreakLine";

const PreviewPanel = React.forwardRef<HTMLDivElement, PreviewPanelProps>(
  (
    {
      sidePanelCollapsed,
      editPanelCollapsed,
      previewPanelCollapsed,
      toggleSidePanel,
      toggleEditPanel,
      togglePreviewPanel,
    },
    ref
  ) => {
    const activeResume = useResumeStore((state) => state.activeResume);
    const setActiveSection = useResumeStore((state) => state.setActiveSection);
    const selectedFontFamily = normalizeFontFamily(
      activeResume?.globalSettings?.fontFamily
    );
    const t = useTranslations("previewDock");
    const template = useMemo(() => {
      return (
        DEFAULT_TEMPLATES.find((t) => t.id === activeResume?.templateId) ||
        DEFAULT_TEMPLATES[0]
      );
    }, [activeResume?.templateId]);

    const startRef = useRef<HTMLDivElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);
    const internalResumeContentRef = useRef<HTMLDivElement>(null);
    const resumeContentRef = (ref as React.MutableRefObject<HTMLDivElement>) || internalResumeContentRef;
    const pagePadding = activeResume?.globalSettings?.pagePadding || 0;
    const autoOnePageEnabled = activeResume?.globalSettings?.autoOnePage || false;

    const { contentHeight, scaleFactor, pageCount, cannotFit } = useAutoOnePage({
      contentRef: resumeContentRef,
      pagePadding,
      enabled: autoOnePageEnabled,
    });

    const contentPerPagePx = getPageContentHeight(pagePadding);
    const pageBreakCount = pageCount - 1;
    const cannotFitMessage = t("autoOnePage.cannotFit");
    const cannotFitToastId = `auto-one-page-cannot-fit-${activeResume?.id}`;

    useEffect(() => {
      if (!autoOnePageEnabled || !cannotFit) return;

      toast.warning(cannotFitMessage, {
        id: cannotFitToastId,
        duration: 5000,
      });

      return () => {
        toast.dismiss(cannotFitToastId);
      };
    }, [autoOnePageEnabled, cannotFit, cannotFitMessage, cannotFitToastId]);

    if (!activeResume) return null;

    const handlePreviewClickCapture = (
      event: React.MouseEvent<HTMLDivElement>
    ) => {
      const target = event.target as HTMLElement | null;
      const sectionElement = target?.closest<HTMLElement>(
        "[data-resume-section-id]"
      );
      const sectionId = sectionElement?.dataset.resumeSectionId;

      if (!sectionId || sectionId === activeResume.activeSection) {
        return;
      }

      setActiveSection(sectionId);
    };

    return (
      <div
        ref={previewRef}
        className="relative w-full h-full bg-gray-100 dark:bg-background"
        style={{
          fontFamily: selectedFontFamily,
        }}
      >
        {/*
          用 justify-start + 页面自身的 mx-auto 居中：
          面板比 A4 页面窄时，justify-center 会在两侧同时溢出把左边裁掉（看起来一片空白），
          mx-auto 在空间不足时只会退化为 0 外边距，配合外层 overflow 可横向滚动。
        */}
        <div className="py-4 ml-4 px-4 min-h-screen flex justify-start origin-top-left scale-[58%] md:scale-90">
          <div
            ref={startRef}
            className={cn(
              "w-[210mm] min-w-[210mm] min-h-[297mm]",
              "bg-white",
              "shadow-lg",
              "relative mx-auto self-start"
            )}
          >
            <div
              ref={resumeContentRef}
              id="resume-preview"
              data-resume-document
              data-auto-one-page={autoOnePageEnabled}
              data-page-count={pageCount}
              onClickCapture={handlePreviewClickCapture}
              style={{
                fontFamily: selectedFontFamily,
                padding: `${pagePadding}px`,
                width: "100%",
              }}
              className="relative"
            >
              <style>{RESUME_LAYOUT_CSS}</style>
              <div data-resume-content style={{ width: "100%", display: "flow-root", zoom: scaleFactor }}>
                <ResumeTemplateComponent data={activeResume} template={template} />
              </div>
              {contentHeight > 0 && (
                <>
                  <div>
                    {Array.from(
                      { length: Math.min(pageBreakCount, 20) },
                      (_, i) => {
                        const pageNumber = i + 1;

                        const pageLinePosition =
                          pagePadding + pageNumber * contentPerPagePx;

                        if (pageLinePosition <= contentHeight) {
                          return (
                            <PageBreakLine
                              key={`page-break-${pageNumber}`}
                              pageNumber={pageNumber}
                              contentPerPagePx={contentPerPagePx}
                              pagePadding={pagePadding}
                            />
                          );
                        }
                        return null;
                      }
                    ).filter(Boolean)}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  });

PreviewPanel.displayName = "PreviewPanel";

export default React.memo(PreviewPanel);
