"use client";

import { useState } from "react";
import {
  VaultAttachment,
  TimelineEntry,
  TimelineDraft,
  createEmptyTimelineDraft,
  hasTimelineDraftContent,
  buildTimelineEntryFromDraft,
  sortTimelineEntries,
  fileToDataUrl,
  formatTimelineDate,
} from "@/lib/vault-types";

interface AttachmentGridProps {
  attachments: VaultAttachment[];
  onRemove?: (id: string) => void;
  onPreview?: (att: VaultAttachment) => void;
}

export function DraftAttachmentChips({
  attachments,
  onRemove,
}: {
  attachments: VaultAttachment[];
  onRemove: (id: string) => void;
}) {
  if (attachments.length === 0) return null;

  return (
    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
      {attachments.map((att) => (
        <div
          key={att.id}
          className="relative flex items-center gap-2 p-2 bg-white border border-gray-200 rounded-xl"
        >
          {att.type.startsWith("image/") ? (
            <img
              src={att.dataUrl}
              alt={att.name}
              className="w-9 h-9 object-cover rounded-lg shrink-0 border border-gray-200"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center text-[10px] font-bold shrink-0">
              PDF
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-800 truncate">{att.name}</p>
            <p className="text-[10px] text-gray-400 font-medium">
              {Math.round(att.size / 1024)} KB
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(att.id)}
            className="text-gray-400 hover:text-red-500 p-1 rounded-md transition-colors cursor-pointer"
            title="Remove file"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
              <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}

interface TimelineEntryComposerProps {
  draft: TimelineDraft;
  onDraftChange: (draft: TimelineDraft) => void;
  onCommitEntry: () => void;
  onCancelEdit?: () => void;
  isEditingEntry?: boolean;
  submitLabel?: string;
  isSaving?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
}

export function TimelineEntryComposer({
  draft,
  onDraftChange,
  onCommitEntry,
  onCancelEdit,
  isEditingEntry = false,
  submitLabel,
  isSaving = false,
  onUploadingChange,
}: TimelineEntryComposerProps) {
  const [isUploading, setIsUploading] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    onUploadingChange?.(true);
    try {
      const processed: VaultAttachment[] = [];
      for (let i = 0; i < files.length; i++) {
        processed.push(await fileToDataUrl(files[i]));
      }
      onDraftChange({
        ...draft,
        attachments: [...draft.attachments, ...processed],
      });
    } catch (err) {
      console.error("Failed to process media:", err);
      alert("Failed to process attachment file.");
    } finally {
      setIsUploading(false);
      onUploadingChange?.(false);
    }
  }

  const canCommit = hasTimelineDraftContent(draft) && !isUploading && !isSaving;

  return (
    <div className="bg-gray-50/80 border border-gray-200 rounded-2xl p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-[#00A19B]">
          {isEditingEntry ? "Edit Milestone" : "New Timeline Entry"}
        </span>
        {isEditingEntry && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
          >
            Cancel Edit
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="text-[11px] font-bold text-[#17211F]/60 uppercase ml-1 block mb-1">
            Date
          </label>
          <input
            type="date"
            value={draft.date}
            onChange={(e) => onDraftChange({ ...draft, date: e.target.value })}
            className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/50"
          />
        </div>
        <div>
          <label className="text-[11px] font-bold text-[#17211F]/60 uppercase ml-1 block mb-1">
            Time (Optional)
          </label>
          <input
            type="time"
            value={draft.time}
            onChange={(e) => onDraftChange({ ...draft, time: e.target.value })}
            className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/50"
          />
        </div>
      </div>

      <div>
        <input
          type="text"
          value={draft.title}
          onChange={(e) => onDraftChange({ ...draft, title: e.target.value })}
          placeholder="Milestone label (optional, e.g. Initial Checkup, Day 1)"
          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/50"
        />
      </div>

      <div>
        <textarea
          rows={2}
          value={draft.text}
          onChange={(e) => onDraftChange({ ...draft, text: e.target.value })}
          placeholder="Write what happened at this milestone..."
          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm font-medium text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/50"
        />
      </div>

      <div>
        <div className="border-2 border-dashed border-gray-200 hover:border-[#00A19B]/50 rounded-xl p-2.5 text-center bg-white hover:bg-[#00A19B]/5 transition-colors relative cursor-pointer">
          <input
            type="file"
            multiple
            accept="image/*,application/pdf"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <p className="text-xs font-semibold text-gray-600 pointer-events-none">
            {isUploading ? "Processing media..." : "+ Attach photos, receipts, or PDFs"}
          </p>
        </div>

        <DraftAttachmentChips
          attachments={draft.attachments}
          onRemove={(id) =>
            onDraftChange({
              ...draft,
              attachments: draft.attachments.filter((a) => a.id !== id),
            })
          }
        />
      </div>

      <button
        type="button"
        disabled={!canCommit}
        onClick={onCommitEntry}
        className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#17211F] text-white hover:bg-[#00A19B] transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        {isSaving
          ? "Saving..."
          : submitLabel || (isEditingEntry ? "Save Milestone Changes" : "+ Add Entry to Timeline")}
      </button>
    </div>
  );
}

interface TimelineBuilderProps {
  entries: TimelineEntry[];
  onChange: (entries: TimelineEntry[]) => void;
  draft: TimelineDraft;
  onDraftChange: (draft: TimelineDraft) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export function TimelineBuilder({
  entries,
  onChange,
  draft,
  onDraftChange,
  onUploadingChange,
}: TimelineBuilderProps) {
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const sortedEntries = sortTimelineEntries(entries, "asc");

  function handleCommitDraft() {
    if (!hasTimelineDraftContent(draft)) return;

    if (editingEntryId) {
      const existing = entries.find((e) => e.id === editingEntryId);
      const updated = buildTimelineEntryFromDraft(
        draft,
        editingEntryId,
        existing?.createdAt
      );
      onChange(entries.map((e) => (e.id === editingEntryId ? updated : e)));
      setEditingEntryId(null);
    } else {
      const next = buildTimelineEntryFromDraft(draft);
      onChange([...entries, next]);
    }
    onDraftChange(createEmptyTimelineDraft());
  }

  function handleStartEdit(entry: TimelineEntry) {
    setEditingEntryId(entry.id);
    onDraftChange({
      date: entry.date,
      time: entry.time || "",
      title: entry.title || "",
      text: entry.text,
      attachments: entry.attachments,
    });
  }

  function handleCancelEdit() {
    setEditingEntryId(null);
    onDraftChange(createEmptyTimelineDraft());
  }

  function handleRemoveEntry(id: string) {
    if (editingEntryId === id) {
      handleCancelEdit();
    }
    onChange(entries.filter((e) => e.id !== id));
  }

  return (
    <div className="space-y-3">
      <TimelineEntryComposer
        draft={draft}
        onDraftChange={onDraftChange}
        onCommitEntry={handleCommitDraft}
        onCancelEdit={handleCancelEdit}
        isEditingEntry={Boolean(editingEntryId)}
        onUploadingChange={onUploadingChange}
      />

      {sortedEntries.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase text-[#17211F]/60">
              Timeline Preview ({sortedEntries.length}{" "}
              {sortedEntries.length === 1 ? "entry" : "entries"})
            </span>
          </div>

          <div className="max-h-52 overflow-y-auto pr-1 pl-3 border-l-2 border-[#00A19B]/30 space-y-2.5 ml-1.5">
            {sortedEntries.map((entry) => (
              <div
                key={entry.id}
                className={`relative bg-gray-50 border rounded-xl p-2.5 transition-colors ${
                  editingEntryId === entry.id
                    ? "border-[#00A19B] ring-1 ring-[#00A19B]/30"
                    : "border-gray-200"
                }`}
              >
                <span className="absolute -left-[19px] top-3.5 w-2.5 h-2.5 rounded-full bg-[#00A19B] ring-2 ring-white" />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-[#00A19B]">
                        {formatTimelineDate(entry.date)}
                      </span>
                      {entry.time && (
                        <span className="text-[10px] font-semibold text-gray-400">
                          • {entry.time}
                        </span>
                      )}
                      {entry.title && (
                        <span className="text-xs font-bold text-[#17211F] truncate">
                          — {entry.title}
                        </span>
                      )}
                    </div>
                    {entry.text && (
                      <p className="text-xs text-gray-600 line-clamp-2 mt-1">
                        {entry.text}
                      </p>
                    )}
                    {entry.attachments.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        {entry.attachments.map((att) =>
                          att.type.startsWith("image/") ? (
                            <img
                              key={att.id}
                              src={att.dataUrl}
                              alt={att.name}
                              className="w-7 h-7 rounded-md object-cover border border-gray-200"
                            />
                          ) : (
                            <span
                              key={att.id}
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-600"
                            >
                              PDF
                            </span>
                          )
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(entry)}
                      className="p-1 text-gray-400 hover:text-[#00A19B] rounded transition-colors cursor-pointer"
                      title="Edit entry"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207 11.207 2.5zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293l6.5-6.5z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveEntry(entry.id)}
                      className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors cursor-pointer"
                      title="Remove entry"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface TimelineViewerProps {
  entries: TimelineEntry[];
  onPreviewMedia: (att: VaultAttachment) => void;
  onQuickAppend?: (entry: TimelineEntry) => Promise<void>;
}

export function TimelineViewer({
  entries,
  onPreviewMedia,
  onQuickAppend,
}: TimelineViewerProps) {
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickDraft, setQuickDraft] = useState<TimelineDraft>(() =>
    createEmptyTimelineDraft()
  );
  const [isSavingQuickAdd, setIsSavingQuickAdd] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");

  const sortedEntries = sortTimelineEntries(entries, sortOrder).filter((entry) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      (entry.title && entry.title.toLowerCase().includes(q)) ||
      entry.text.toLowerCase().includes(q) ||
      entry.date.includes(q) ||
      entry.attachments.some((a) => a.name.toLowerCase().includes(q))
    );
  });

  const totalAttachments = entries.reduce(
    (sum, entry) => sum + entry.attachments.length,
    0
  );

  async function handleSaveQuickAdd() {
    if (!onQuickAppend || !hasTimelineDraftContent(quickDraft)) return;
    setIsSavingQuickAdd(true);
    try {
      const entry = buildTimelineEntryFromDraft(quickDraft);
      await onQuickAppend(entry);
      setQuickDraft(createEmptyTimelineDraft());
      setShowQuickAdd(false);
    } finally {
      setIsSavingQuickAdd(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
          <span>
            {entries.length} {entries.length === 1 ? "milestone" : "milestones"}
          </span>
          {totalAttachments > 0 && (
            <>
              <span>•</span>
              <span>
                {totalAttachments} {totalAttachments === 1 ? "file" : "files"}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16">
              <path fillRule="evenodd" d="M11.5 15a.5.5 0 0 0 .5-.5V2.707l3.146 3.147a.5.5 0 0 0 .708-.708l-4-4a.5.5 0 0 0-.708 0l-4 4a.5.5 0 1 0 .708.708L11 2.707V14.5a.5.5 0 0 0 .5.5zm-7-14a.5.5 0 0 1 .5.5v11.793l3.146-3.147a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 .708-.708L4 13.293V1.5a.5.5 0 0 1 .5-.5z" />
            </svg>
            {sortOrder === "asc" ? "Oldest First" : "Newest First"}
          </button>

          {onQuickAppend && (
            <button
              type="button"
              onClick={() => setShowQuickAdd(!showQuickAdd)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                showQuickAdd
                  ? "bg-gray-200 text-gray-700"
                  : "bg-[#00A19B] text-white shadow-sm shadow-[#00A19B]/20 hover:bg-[#008b85]"
              }`}
            >
              {showQuickAdd ? "Close" : "+ Add Entry"}
            </button>
          )}
        </div>
      </div>

      {/* Inline Search when timeline has 4+ entries */}
      {entries.length >= 4 && (
        <input
          type="text"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Filter milestones by keyword or date (YYYY-MM-DD)..."
          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-medium text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/40"
        />
      )}

      {/* Quick Append Composer */}
      {showQuickAdd && onQuickAppend && (
        <TimelineEntryComposer
          draft={quickDraft}
          onDraftChange={setQuickDraft}
          onCommitEntry={handleSaveQuickAdd}
          submitLabel="Save Entry to Timeline"
          isSaving={isSavingQuickAdd}
        />
      )}

      {/* Timeline Track */}
      {sortedEntries.length === 0 ? (
        <div className="py-10 text-center text-sm text-gray-400 font-medium">
          {entries.length === 0
            ? "No timeline entries yet. Click '+ Add Entry' to start."
            : "No milestones match your filter."}
        </div>
      ) : (
        <div className="relative pl-6 border-l-2 border-[#00A19B]/25 space-y-5 ml-2.5 py-1">
          {sortedEntries.map((entry) => (
            <div key={entry.id} className="relative">
              {/* Node Dot */}
              <span className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full bg-[#00A19B] ring-4 ring-white shadow-sm" />

              <div className="bg-gray-50/90 border border-gray-200/80 rounded-2xl p-4 space-y-2.5 hover:border-[#00A19B]/35 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#00A19B]/10 text-[#00A19B]">
                      {formatTimelineDate(entry.date)}
                    </span>
                    {entry.time && (
                      <span className="text-xs font-semibold text-gray-400">
                        {entry.time}
                      </span>
                    )}
                  </div>
                </div>

                {entry.title && (
                  <h4 className="text-base font-bold text-[#17211F]">
                    {entry.title}
                  </h4>
                )}

                {entry.text && (
                  <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {entry.text}
                  </p>
                )}

                {entry.attachments.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {entry.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="bg-white rounded-xl p-2.5 border border-gray-200 flex flex-col justify-between group hover:border-[#00A19B]/40 transition-all"
                      >
                        {att.type.startsWith("image/") ? (
                          <div
                            onClick={() => onPreviewMedia(att)}
                            className="relative h-32 w-full rounded-lg overflow-hidden bg-gray-100 cursor-pointer group mb-2"
                          >
                            <img
                              src={att.dataUrl}
                              alt={att.name}
                              className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                              View Full
                            </div>
                          </div>
                        ) : (
                          <div className="h-20 w-full rounded-lg bg-red-50 text-red-600 flex flex-col items-center justify-center gap-1 mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider">
                              PDF Document
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <div className="truncate">
                            <p
                              className="text-xs font-bold text-gray-800 truncate"
                              title={att.name}
                            >
                              {att.name}
                            </p>
                            <p className="text-[10px] text-gray-400 font-medium">
                              {Math.round(att.size / 1024)} KB
                            </p>
                          </div>

                          <a
                            href={att.dataUrl}
                            download={att.name}
                            className="px-2 py-1 rounded-lg bg-gray-50 border border-gray-200 hover:border-[#00A19B] text-gray-700 hover:text-[#00A19B] text-[11px] font-semibold shrink-0 transition-colors"
                          >
                            Save
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
