"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
  upload: (file: File) => Promise<string>;
  aspect?: "video" | "square";
  compact?: boolean;
};

export default function ImageUpload({
  label,
  value,
  onChange,
  upload,
  aspect = "video",
  compact = false,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  async function handle(file?: File | null) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const url = await upload(file);
      onChange(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  const ratio = aspect === "square" ? "aspect-square" : "aspect-video";

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handle(e.dataTransfer.files?.[0]);
        }}
        className={`group relative ${ratio} w-full overflow-hidden rounded-2xl border border-dashed transition-colors ${
          drag ? "border-brand bg-brand/10" : "border-border bg-white/[0.02] hover:border-brand/60"
        }`}
      >
        <AnimatePresence mode="wait">
          {value ? (
            <motion.img
              key={value}
              src={value}
              alt={label}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <motion.div
              key="placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 grid place-items-center text-center"
            >
              <div className={compact ? "px-2" : "px-4"}>
                <div className={compact ? "text-2xl" : "text-3xl"}>📷</div>
                <p className="mt-1 text-sm font-medium text-ink/90">{label}</p>
                {!compact && (
                  <p className="mt-0.5 text-xs text-muted">Click or drop an image</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {value && (
          <div className="absolute inset-0 flex items-end justify-end bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100">
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-black">
              Replace
            </span>
          </div>
        )}

        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-black/50 backdrop-blur-sm">
            <div className="size-7 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          </div>
        )}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handle(e.target.files?.[0])}
      />
      {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
