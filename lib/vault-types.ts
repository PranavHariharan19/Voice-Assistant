export type VaultCategory = "note" | "receipt" | "media" | "document" | "timeline";

export interface VaultAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

export interface TimelineEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  title?: string;
  text: string;
  attachments: VaultAttachment[];
  createdAt: string;
}

export interface TimelineDraft {
  date: string;
  time: string;
  title: string;
  text: string;
  attachments: VaultAttachment[];
}

export interface DecryptedVaultData {
  text: string;
  category: VaultCategory;
  attachments: VaultAttachment[];
  timelineEntries: TimelineEntry[];
}

export function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function createEmptyTimelineDraft(): TimelineDraft {
  return {
    date: getTodayDateInput(),
    time: "",
    title: "",
    text: "",
    attachments: [],
  };
}

export function hasTimelineDraftContent(draft: TimelineDraft): boolean {
  return Boolean(
    draft.title.trim() || draft.text.trim() || draft.attachments.length > 0
  );
}

export function buildTimelineEntryFromDraft(
  draft: TimelineDraft,
  existingId?: string,
  existingCreatedAt?: string
): TimelineEntry {
  return {
    id: existingId || `tl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    date: draft.date || getTodayDateInput(),
    time: draft.time.trim() || undefined,
    title: draft.title.trim() || undefined,
    text: draft.text.trim(),
    attachments: draft.attachments,
    createdAt: existingCreatedAt || new Date().toISOString(),
  };
}

export function sortTimelineEntries(
  entries: TimelineEntry[],
  order: "asc" | "desc" = "asc"
): TimelineEntry[] {
  return [...entries].sort((a, b) => {
    const keyA = `${a.date}T${a.time || "00:00"}`;
    const keyB = `${b.date}T${b.time || "00:00"}`;
    const cmp = keyA.localeCompare(keyB);
    if (cmp !== 0) return order === "asc" ? cmp : -cmp;
    const createdCmp = (a.createdAt || "").localeCompare(b.createdAt || "");
    return order === "asc" ? createdCmp : -createdCmp;
  });
}

export function parseDecryptedContent(raw: string): DecryptedVaultData {
  try {
    const trimmed = raw.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      const parsed = JSON.parse(trimmed);
      if (
        parsed.version === 2 ||
        parsed.version === 3 ||
        parsed.attachments !== undefined ||
        parsed.timelineEntries !== undefined
      ) {
        const timelineEntries: TimelineEntry[] = Array.isArray(parsed.timelineEntries)
          ? parsed.timelineEntries.map((entry: Partial<TimelineEntry>, idx: number) => ({
              id: entry.id || `tl_migrated_${idx}`,
              date: entry.date || getTodayDateInput(),
              time: entry.time || undefined,
              title: entry.title || undefined,
              text: entry.text || "",
              attachments: Array.isArray(entry.attachments) ? entry.attachments : [],
              createdAt: entry.createdAt || new Date().toISOString(),
            }))
          : [];

        const category: VaultCategory =
          parsed.category ||
          (timelineEntries.length > 0
            ? "timeline"
            : parsed.attachments?.length
              ? "receipt"
              : "note");

        return {
          text: parsed.text || "",
          category,
          attachments: Array.isArray(parsed.attachments) ? parsed.attachments : [],
          timelineEntries,
        };
      }
    }
  } catch {}

  return {
    text: raw,
    category: "note",
    attachments: [],
    timelineEntries: [],
  };
}

export async function fileToDataUrl(file: File): Promise<VaultAttachment> {
  return new Promise((resolve, reject) => {
    // Compress images larger than 1MB via canvas to keep encrypted payloads fast and compact
    if (file.type.startsWith("image/") && file.size > 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          const maxDim = 1600;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          resolve({
            id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            name: file.name,
            type: "image/jpeg",
            size: Math.round((dataUrl.length * 3) / 4),
            dataUrl,
          });
        };
        img.onerror = reject;
        img.src = e.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          dataUrl: reader.result as string,
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }
  });
}

export function formatTimelineDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  return dateObj.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
