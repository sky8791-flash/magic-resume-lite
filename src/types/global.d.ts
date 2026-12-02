declare global {
  interface Window {
    showDirectoryPicker(
      options?: FilePickerOptions
    ): Promise<FileSystemDirectoryHandle>;
  }

  /**
   * File System Access API 的权限相关声明。
   * TypeScript 内置 lib.dom 尚未包含 queryPermission / requestPermission，
   * 这里做全局接口合并，供 utils/fileSystem.ts 使用。
   */
  type FileSystemPermissionMode = "read" | "write" | "readwrite";

  interface FileSystemHandle {
    queryPermission(descriptor?: {
      mode?: FileSystemPermissionMode;
    }): Promise<PermissionState>;
    requestPermission(descriptor?: {
      mode?: FileSystemPermissionMode;
    }): Promise<PermissionState>;
  }
}

interface FilePickerOptions {
  multiple?: boolean;
  mode?: "read" | "readwrite";
}

export {};
