import { cn } from "@/lib/utils";
import React, { PropsWithChildren } from "react";
import { motion } from "framer-motion";

interface DockProps
  extends PropsWithChildren<React.HTMLAttributes<HTMLDivElement>> {
  className?: string;
}

export function Dock({ children, className, ...props }: DockProps) {
  /**
   * 原来这里靠遍历子元素、读取 type.name === "TemplateSheet" 来给模板按钮分组：
   * 类型不安全（props 为 unknown），且生产构建压缩后组件名会变，分组必然失效。
   * 现在统一按单列渲染，分组分隔线由使用方（PreviewDock）自己插入。
   */
  return (
    <div
      {...props}
      className={cn(
        "flex flex-col items-center gap-4 rounded-xl bg-white/[0.7] p-2 shadow-lg backdrop-blur-md dark:bg-popover/95 dark:shadow-black/20",
        className
      )}
    >
      {children}
    </div>
  );
}

interface DockIconProps extends PropsWithChildren {
  className?: string;
  onClick?: () => void;
}

export function DockIcon({ children, className, onClick }: DockIconProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.2 }}
      whileTap={{ scale: 0.95 }}
      className={cn(
        "flex size-8 items-center justify-center rounded-sm bg-white text-neutral-700 shadow-sm transition-colors hover:bg-gray-100 dark:bg-transparent dark:text-foreground dark:hover:bg-accent dark:shadow-black/20",
        className
      )}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
}
