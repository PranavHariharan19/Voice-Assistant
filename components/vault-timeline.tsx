"use client";

import { useRef, useState } from "react";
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
  isValidDisplayDate,
  toIsoDateKey,
} from "@/lib/vault-types";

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
  onCancel?: () => void;
  cancelLabel?: string;
  isEditingEntry?: boolean;
  submitLabel?: string;
  isSaving?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
}

export function TimelineEntryComposer({
  draft,
  onDraftChange,
  onCommitEntry,
  onCancel,
  cancelLabel = "Cancel",
  isEditingEntry = false,
  submitLabel,
  isSaving = false,
  onUploadingChange,
}: TimelineEntryComposerProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);
  const datePickerRef = useRef<HTMLInputElement>(null);

  function openDatePicker() {
    const el = datePickerRef.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === "function") {
        el.showPicker();
      } else {
        el.focus();
        el.click();
      }
    } catch {
      el.focus();
      el.click();
    }
  }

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

  function handleCommitClick() {
    if (!isValidDisplayDate(draft.date)) {
      setDateError("Enter date as dd/mm/yyyy.");
      return;
    }
    setDateError(null);
    onCommitEntry();
  }

  const canCommit = hasTimelineDraftContent(draft) && !isUploading && !isSaving;

  return (
    <div className="bg-gray-50/90 border border-gray-200 rounded-2xl p-4 space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-[#00A19B]">
          {isEditingEntry ? "Edit Milestone" : "New Timeline Entry"}
        </span>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
          >
            {cancelLabel}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="text-[11px] font-bold text-[#17211F]/60 uppercase ml-1 block mb-1">
            Date (dd/mm/yyyy)
          </label>
          <div className="relative flex items-center">
            <input
              type="text"
              placeholder="dd/mm/yyyy"
              value={draft.date}
              onChange={(e) => {
                setDateError(null);
                onDraftChange({ ...draft, date: e.target.value });
              }}
              className="w-full bg-white border border-gray-200 rounded-xl pl-3 pr-9 py-2 text-xs font-semibold text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/50"
            />
            <button
              type="button"
              onClick={openDatePicker}
              className="absolute right-2 p-1 text-gray-400 hover:text-[#00A19B] cursor-pointer"
              title="Pick date from calendar"
              aria-label="Pick date from calendar"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
              </svg>
            </button>
            <input
              ref={datePickerRef}
              type="date"
              value={isValidDisplayDate(draft.date) ? toIsoDateKey(draft.date) : ""}
              onChange={(e) => {
                if (e.target.value) {
                  setDateError(null);
                  onDraftChange({
                    ...draft,
                    date: formatTimelineDate(e.target.value),
                  });
                }
              }}
              aria-hidden="true"
              tabIndex={-1}
              className="absolute right-1 top-1 w-7 h-7 opacity-0 pointer-events-none"
            />
          </div>
          {dateError && (
            <p className="text-[11px] font-bold text-red-500 mt-1 ml-1">{dateError}</p>
          )}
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
          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-medium text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/50"
        />
      </div>

      <div>
        <textarea
          rows={4}
          value={draft.text}
          onChange={(e) => onDraftChange({ ...draft, text: e.target.value })}
          placeholder="Write what happened at this milestone..."
          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-medium text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/50"
        />
      </div>

      <div>
        <div className="border-2 border-dashed border-gray-200 hover:border-[#00A19B]/50 rounded-xl p-3 text-center bg-white hover:bg-[#00A19B]/5 transition-colors relative cursor-pointer">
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

      <div className="flex items-center gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#17211F]/60 hover:bg-gray-200/70 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
        )}
        <button
          type="button"
          disabled={!canCommit}
          onClick={handleCommitClick}
          className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#00A19B] text-white hover:bg-[#008984] shadow-sm shadow-[#00A19B]/20 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          {isSaving
            ? "Saving..."
            : submitLabel || (isEditingEntry ? "Save Milestone Changes" : "+ Add Entry to Timeline")}
        </button>
      </div>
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
      date: formatTimelineDate(entry.date),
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
        onCancel={editingEntryId ? handleCancelEdit : undefined}
        cancelLabel="Cancel Edit"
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
  const [showAddForm, setShowAddForm] = useState(false);
  const [quickDraft, setQuickDraft] = useState<TimelineDraft>(() =>
    createEmptyTimelineDraft()
  );
  const [isSavingQuickAdd, setIsSavingQuickAdd] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");

  const sortedEntries = sortTimelineEntries(entries, sortOrder).filter((entry) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    const displayDate = formatTimelineDate(entry.date);
    return (
      (entry.title && entry.title.toLowerCase().includes(q)) ||
      entry.text.toLowerCase().includes(q) ||
      displayDate.includes(q) ||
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
      setShowAddForm(false);
    } finally {
      setIsSavingQuickAdd(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-3 flex-wrap">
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

          {entries.length >= 4 && (
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter by keyword or dd/mm/yyyy..."
              className="w-56 sm:w-64 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-medium text-[#17211F] focus:outline-none focus:ring-2 focus:ring-[#00A19B]/40"
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16">
              <path fillRule="evenodd" d="M11.5 15a.5.5 0 0 0 .5-.5V2.707l3.146 3.147a.5.5 0 0 0 .708-.708l-4-4a.5.5 0 0 0-.708 0l-4 4a.5.5 0 1 0 .708.708L11 2.707V14.5a.5.5 0 0 0 .5.5zm-7-14a.5.5 0 0 1 .5.5v11.793l3.146-3.147a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 .708-.708L4 13.293V1.5a.5.5 0 0 1 .5-.5z" />
            </svg>
            {sortOrder === "asc" ? "Oldest First" : "Newest First"}
          </button>

          {onQuickAppend && !showAddForm && (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#00A19B] text-white shadow-sm shadow-[#00A19B]/25 hover:bg-[#008984] transition-colors cursor-pointer"
            >
              Add Entry
            </button>
          )}
        </div>
      </div>

      {/* Main Split Container: Timeline on Left (or Full Width when form closed), Add Form on Right */}
      <div className="flex-1 min-h-0 flex flex-col-reverse lg:flex-row gap-6">
        {/* Timeline Track Pane */}
        <div
          className={`min-h-0 overflow-y-auto pr-2 transition-all duration-200 ${
            showAddForm ? "flex-1 lg:w-7/12" : "w-full"
          }`}
        >
          {sortedEntries.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-400 font-medium">
              {entries.length === 0
                ? "No timeline entries yet. Click 'Add Entry' to add your first milestone."
                : "No milestones match your filter."}
            </div>
          ) : (
            <div className="relative pl-7 border-l-2 border-[#00A19B]/25 space-y-6 ml-3 py-2 max-w-4xl">
              {sortedEntries.map((entry) => {
                const imageAttachments = entry.attachments.filter((a) =>
                  a.type.startsWith("image/")
                );
                const otherAttachments = entry.attachments.filter(
                  (a) => !a.type.startsWith("image/")
                );

                return (
                  <div key={entry.id} className="relative">
                    {/* Node Dot */}
                    <span className="absolute -left-[35px] top-2 w-4 h-4 rounded-full bg-[#00A19B] ring-4 ring-white shadow-sm" />

                    <div className="bg-gray-50/90 border border-gray-200/80 rounded-2xl p-5 space-y-3.5 hover:border-[#00A19B]/35 transition-colors">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#00A19B]/10 text-[#00A19B]">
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
                        <h4 className="text-lg font-bold text-[#17211F]">
                          {entry.title}
                        </h4>
                      )}

                      {entry.text && (
                        <p className="text-sm sm:text-base text-gray-700 whitespace-pre-wrap leading-relaxed">
                          {entry.text}
                        </p>
                      )}

                      {/* Large Image Display */}
                      {imageAttachments.length > 0 && (
                        <div
                          className={`grid gap-4 pt-1 ${
                            imageAttachments.length === 1 || showAddForm
                              ? "grid-cols-1"
                              : "grid-cols-1 md:grid-cols-2"
                          }`}
                        >
                          {imageAttachments.map((att) => (
                            <div
                              key={att.id}
                              className="bg-white rounded-2xl p-3 border border-gray-200 flex flex-col justify-between group hover:border-[#00A19B]/40 transition-all"
                            >
                              <div
                                onClick={() => onPreviewMedia(att)}
                                className="relative w-full rounded-xl overflow-hidden bg-gray-100 cursor-pointer group mb-2.5 flex items-center justify-center"
                              >
                                <img
                                  src={att.dataUrl}
                                  alt={att.name}
                                  className={`w-full object-contain transition-transform duration-200 group-hover:scale-[1.02] ${
                                    imageAttachments.length === 1
                                      ? "max-h-[480px] min-h-[240px]"
                                      : "h-72 sm:h-80"
                                  }`}
                                />
                                <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <span className="px-3 py-1.5 rounded-full bg-black/70 text-white text-xs font-bold">
                                    View Full Size
                                  </span>
                                </div>
                              </div>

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
                                  className="px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-200 hover:border-[#00A19B] text-gray-700 hover:text-[#00A19B] text-xs font-semibold shrink-0 transition-colors"
                                >
                                  Save
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Non-Image (PDF) Attachments */}
                      {otherAttachments.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          {otherAttachments.map((att) => (
                            <div
                              key={att.id}
                              className="bg-white rounded-xl p-3 border border-gray-200 flex items-center justify-between gap-3 hover:border-[#00A19B]/40 transition-all"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-11 h-11 rounded-lg bg-red-50 text-red-600 flex items-center justify-center text-xs font-bold shrink-0">
                                  PDF
                                </div>
                                <div className="min-w-0">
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
                              </div>

                              <a
                                href={att.dataUrl}
                                download={att.name}
                                className="px-2.5 py-1.5 rounded-lg bg-gray-50 border border-gray-200 hover:border-[#00A19B] text-gray-700 hover:text-[#00A19B] text-xs font-semibold shrink-0 transition-colors"
                              >
                                Save
                              </a>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side Form Panel (Visible only when Add Entry is clicked) */}
        {showAddForm && onQuickAppend && (
          <div className="w-full lg:w-5/12 shrink-0 min-h-0 overflow-y-auto border-b lg:border-b-0 lg:border-l border-gray-200 pb-4 lg:pb-0 lg:pl-6">
            <TimelineEntryComposer
              draft={quickDraft}
              onDraftChange={setQuickDraft}
              onCommitEntry={handleSaveQuickAdd}
              onCancel={() => {
                setShowAddForm(false);
                setQuickDraft(createEmptyTimelineDraft());
              }}
              cancelLabel="Cancel"
              submitLabel="Save Entry to Timeline"
              isSaving={isSavingQuickAdd}
            />
          </div>
        )}
      </div>
    </div>
  );
}
