import {
  ACCEPTED_EXTENSIONS,
  MAX_FILE_BYTES,
  formatBytes,
} from "./constants";

export function validateFile(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (extension === "doc") {
    return "Older .doc files aren't supported. Save the file as .docx and try again.";
  }

  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(extension)) {
    return "That file type isn't supported yet. Try a PDF, DOCX, TXT, or Markdown file.";
  }

  if (file.size === 0) {
    return "That file is empty. Try another one.";
  }

  if (file.size > MAX_FILE_BYTES) {
    return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_FILE_BYTES)}.`;
  }

  return null;
}
