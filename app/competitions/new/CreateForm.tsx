"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import ImageUpload from "@/components/ImageUpload";
import { uploadImage } from "@/lib/upload";
import { createClient } from "@/lib/supabase/client";

type Row = { key: string; name: string; image: string | null };

const newRow = (): Row => ({ key: crypto.randomUUID(), name: "", image: null });

const ERRORS: Record<string, string> = {
  TITLE_REQUIRED: "Add a title.",
  SUBJECT_IMAGE_REQUIRED: "Add a subject photo.",
  MIN_TWO_COMPETITORS: "Add at least two competitors.",
  MAX_TWELVE_COMPETITORS: "Max 12 competitors.",
  COMPETITOR_FIELDS_REQUIRED: "Each competitor needs a name and photo.",
};

export default function CreateForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([newRow(), newRow()]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function addRow() {
    if (rows.length >= 12) return;
    setRows((r) => [...r, newRow()]);
  }

  function removeRow(key: string) {
    setRows((r) => (r.length <= 2 ? r : r.filter((row) => row.key !== key)));
  }

  function validate(): string | null {
    if (!title.trim()) return "Add a title.";
    if (!subject) return "Add a subject photo.";
    if (rows.length < 2) return "Add at least two competitors.";
    for (const row of rows) {
      if (!row.name.trim() || !row.image)
        return "Each competitor needs a name and photo.";
    }
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("create_competition", {
        p_title: title.trim(),
        p_description: description.trim() || null,
        p_subject_url: subject,
        p_competitors: rows.map((r) => ({
          name: r.name.trim(),
          image_url: r.image,
        })),
      });
      if (error) {
        const code = error.message.split(":")[0].trim();
        throw new Error(ERRORS[code] ?? error.message);
      }
      router.push(`/competitions/${data}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="glass space-y-5 rounded-3xl p-5 sm:p-6">
        <Field label="Title">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="Best pizza in town 🍕"
            className="input"
          />
        </Field>

        <Field label="Description" optional>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={600}
            rows={2}
            placeholder="What are we judging, and how?"
            className="input resize-none"
          />
        </Field>

        <Field label="Subject photo">
          <ImageUpload
            label="Subject of the faceoff"
            value={subject}
            onChange={setSubject}
            upload={uploadImage}
            aspect="video"
          />
        </Field>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Competitors</h2>
          <span className="text-sm text-muted">{rows.length}/12</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {rows.map((row, i) => (
              <motion.div
                key={row.key}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className="glass relative rounded-2xl p-4"
              >
                {rows.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    aria-label="Remove competitor"
                    className="absolute right-3 top-3 z-10 grid size-7 place-items-center rounded-full bg-black/50 text-sm text-white/80 backdrop-blur transition-colors hover:bg-rose-500 hover:text-white"
                  >
                    ✕
                  </button>
                )}
                <ImageUpload
                  label={`Competitor ${i + 1}`}
                  value={row.image}
                  onChange={(url) => updateRow(row.key, { image: url })}
                  upload={uploadImage}
                  aspect="square"
                  compact
                />
                <input
                  value={row.name}
                  onChange={(e) => updateRow(row.key, { name: e.target.value })}
                  maxLength={80}
                  placeholder="Name"
                  className="input mt-3"
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {rows.length < 12 && (
          <button
            type="button"
            onClick={addRow}
            className="mt-4 w-full rounded-2xl border border-dashed border-border py-3 text-sm font-semibold text-muted transition-colors hover:border-brand/60 hover:text-ink"
          >
            + Add competitor
          </button>
        )}
      </div>

      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </motion.p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand to-brand-2 py-3.5 text-base font-bold text-white shadow-xl shadow-brand/30 transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
      >
        {submitting ? (
          <>
            <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Launching…
          </>
        ) : (
          "Launch faceoff 🚀"
        )}
      </button>
    </form>
  );
}

function Field({
  label,
  optional,
  children,
}: {
  label: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
        {label}
        {optional && <span className="text-xs font-normal text-muted">optional</span>}
      </span>
      {children}
    </label>
  );
}
