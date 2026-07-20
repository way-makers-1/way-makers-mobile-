import { AppError } from "@/lib/utils/error-handler";

export interface FileValidationOptions {
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  source?: string;
}

export const DEFAULT_MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
export const DEFAULT_USER_STORAGE_QUOTA = 10 * 1024 * 1024 * 1024; // 10 GB (Cloudflare R2 Standard Quota)

const DANGEROUS_EXTENSIONS = new Set([
  "exe", "bat", "cmd", "sh", "php", "js", "vbs", "dll", "scr", "pif", "msi", "cpl", "jar"
]);

const ALLOWED_MIME_PREFIXES = [
  "image/",
  "video/",
  "audio/",
  "text/",
];

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation", // .pptx
  "application/zip",
  "application/x-zip-compressed",
  "application/x-rar-compressed",
  "application/octet-stream", // Fallback for links or cloud drive attachments
  "application/json",
]);

/**
 * Validates uploaded file metadata against security guidelines (Issue 5).
 * Prevents executable/script uploads and oversized files.
 */
export function validateUploadedFile(options: FileValidationOptions): void {
  const { fileName = "", fileSize = 0, mimeType = "", source = "Unknown" } = options;

  if (fileSize > DEFAULT_MAX_FILE_SIZE) {
    const sizeMb = Math.round(fileSize / (1024 * 1024));
    throw new AppError(`File exceeds maximum size limit of 50 MB (received ${sizeMb} MB) from ${source}.`, 400);
  }

  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  if (DANGEROUS_EXTENSIONS.has(ext)) {
    throw new AppError(`Security violation: File type (.${ext}) is restricted from ${source}.`, 400);
  }

  if (mimeType) {
    const isPrefixAllowed = ALLOWED_MIME_PREFIXES.some((prefix) => mimeType.startsWith(prefix));
    const isExactAllowed = ALLOWED_MIME_TYPES.has(mimeType);

    if (!isPrefixAllowed && !isExactAllowed) {
      throw new AppError(`Unsupported file MIME type (${mimeType}) from ${source}.`, 400);
    }
  }
}

/**
 * Checks if incoming file upload exceeds user storage quota (Issue 5).
 */
export async function checkUserStorageQuota(
  supabase: any,
  userId: string,
  incomingSizeBytes: number,
  quotaBytes = DEFAULT_USER_STORAGE_QUOTA
): Promise<void> {
  if (!supabase || !userId || incomingSizeBytes <= 0) return;

  try {
    const { data, error } = await supabase
      .from("task_submissions")
      .select("file_size")
      .eq("submitter_id", userId);

    if (error) {
      console.warn("Could not check user storage quota:", error.message);
      return;
    }

    const currentTotal = (data || []).reduce((sum: number, item: any) => sum + (Number(item.file_size) || 0), 0);
    if (currentTotal + incomingSizeBytes > quotaBytes) {
      const quotaGb = (quotaBytes / (1024 * 1024 * 1024)).toFixed(1);
      throw new AppError(`Storage quota exceeded (${quotaGb} GB limit). Please delete older submissions before adding new files.`, 400);
    }
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    console.warn("Storage quota check error:", err);
  }
}
