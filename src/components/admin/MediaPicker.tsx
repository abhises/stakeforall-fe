"use client";
/* eslint-disable @next/next/no-img-element -- library pictures and previews, already sized when uploaded */

import { useCallback, useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui";
import { api } from "@/lib/api";
import { fileSize, IMAGE_TYPES, prepareImage } from "@/lib/images";
import type { BlogImage } from "@/lib/types";

/**
 * The blog's image library, as in the HouseholdMe admin: upload pictures (button or drag and drop) or pick one
 * uploaded before. Picking returns the picture; the field that opened it decides what to do with it.
 */
export function MediaPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (img: BlogImage) => void }) {
  const [items, setItems] = useState<BlogImage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(0);
  const [chosen, setChosen] = useState<BlogImage | null>(null);
  const [alt, setAlt] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async (p: number, search: string) => {
    setLoading(true);
    try {
      const r = await api.blogImages(p, search);
      setItems((prev) => (p === 1 ? r.items : [...prev, ...r.items]));
      setTotal(r.total);
      setPage(p);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => void load(1, q), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [open, q, load]);

  const choose = (img: BlogImage | null) => {
    setChosen(img);
    setAlt(img?.alt ?? "");
    setConfirmDelete(false);
  };

  async function upload(files: FileList | File[]) {
    const list = [...files].filter((f) => IMAGE_TYPES.includes(f.type));
    if (!list.length) return setError("Use a JPEG, PNG, WebP or GIF picture.");
    setError("");
    setUploading(list.length);
    let last: BlogImage | null = null;
    for (const file of list) {
      try {
        const { blob, width, height } = await prepareImage(file);
        const name = file.name.replace(/\.[a-z0-9]+$/i, "");
        last = await api.uploadBlogImage(blob, { name, alt: "", width, height });
        const added = last;
        setItems((prev) => [added, ...prev]);
        setTotal((n) => n + 1);
      } catch (e) {
        setError(`${file.name}: ${(e as Error).message}`);
      }
      setUploading((n) => n - 1);
    }
    if (last) choose(last);
  }

  async function pick() {
    if (!chosen) return;
    let img = chosen;
    if (alt.trim() !== chosen.alt) {
      try {
        img = await api.updateBlogImage(chosen.id, alt.trim());
      } catch {
        img = { ...chosen, alt: alt.trim() };
      }
    }
    onPick(img);
    choose(null);
    onClose();
  }

  async function remove() {
    if (!chosen) return;
    try {
      await api.deleteBlogImage(chosen.id);
      setItems((prev) => prev.filter((i) => i.id !== chosen.id));
      setTotal((n) => n - 1);
      choose(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Images" wide>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void upload(e.dataTransfer.files);
        }}
        className={`flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed p-4 ${dragging ? "border-lime-deep bg-lime-soft/50" : "border-line"}`}
      >
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading > 0} className="btn-dark">
          {uploading ? `Uploading ${uploading}…` : "Upload pictures"}
        </button>
        <span className="text-sm text-muted">or drop them here. Big photos are scaled down to 2000 px first.</span>
        <input
          ref={fileRef}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void upload(e.target.files);
            e.target.value = "";
          }}
        />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the library" aria-label="Search the library" className="input ml-auto w-full sm:w-56" />
      </div>
      {error && <p className="mt-2 text-sm text-alert-ink">{error}</p>}

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1fr_240px]">
        <div className="max-h-[55dvh] overflow-y-auto">
          {items.length === 0 && !loading ? (
            <p className="py-10 text-center text-sm text-muted">{q ? "No pictures match." : "No pictures yet. Upload the first one."}</p>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((img) => (
                <li key={img.id}>
                  <button
                    type="button"
                    onClick={() => choose(img)}
                    onDoubleClick={() => {
                      choose(img);
                      onPick(img);
                      onClose();
                    }}
                    aria-pressed={chosen?.id === img.id}
                    title={img.name}
                    className={`block aspect-square w-full overflow-hidden rounded-lg bg-paper ${chosen?.id === img.id ? "ring-3 ring-lime-deep" : "ring-1 ring-line hover:ring-ink"}`}
                  >
                    <img src={img.url} alt={img.alt} loading="lazy" className="size-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {items.length < total && (
            <button type="button" onClick={() => void load(page + 1, q)} disabled={loading} className="btn-line mt-3 w-full">
              {loading ? "Loading…" : `Show more (${total - items.length})`}
            </button>
          )}
        </div>

        <aside className="rounded-xl bg-paper p-3 text-sm">
          {chosen ? (
            <>
              <img src={chosen.url} alt="" className="aspect-[3/2] w-full rounded-lg bg-white object-contain" />
              <p className="mt-2 truncate font-semibold" title={chosen.name}>{chosen.name || "Untitled"}</p>
              <p className="text-xs text-muted">
                {chosen.width > 0 ? `${chosen.width} × ${chosen.height} · ` : ""}
                {fileSize(chosen.size)}
              </p>
              <label className="mt-3 block">
                <span className="label">Description for screen readers</span>
                <textarea value={alt} onChange={(e) => setAlt(e.target.value)} rows={2} maxLength={300} className="input bg-white" placeholder="What the picture shows" />
              </label>
              <button type="button" onClick={() => void pick()} className="btn-dark mt-3 w-full">Use this picture</button>
              {confirmDelete ? (
                <div className="mt-2 rounded-lg bg-alert p-2 text-xs text-alert-ink">
                  Delete for good? Posts using it will show no picture there.
                  <div className="mt-1 flex gap-2">
                    <button type="button" onClick={() => void remove()} className="rounded bg-alert-ink px-2 py-0.5 font-semibold text-white">Delete</button>
                    <button type="button" onClick={() => setConfirmDelete(false)} className="px-2 py-0.5 font-semibold">Keep</button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="mt-2 w-full text-xs font-semibold text-alert-ink hover:underline">
                  Delete from the library
                </button>
              )}
            </>
          ) : (
            <p className="py-6 text-center text-muted">Click a picture to see it here. Double-click to use it straight away.</p>
          )}
        </aside>
      </div>
    </Modal>
  );
}

/**
 * A picture field: Pick opens the library, Remove clears it (the field may stay empty), and an https:// address can
 * still be pasted. `onPick` also gets the library picture, e.g. to fill in its description.
 */
export function ImageField({
  label,
  value,
  onChange,
  help,
  placeholder,
  onPick,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  help?: string;
  placeholder?: string;
  onPick?: (img: BlogImage) => void;
}) {
  const [open, setOpen] = useState(false);
  const shown = /^(https:\/\/|\/(?!\/))/.test(value.trim()) ? value.trim() : "";
  return (
    <div>
      <span className="label">{label}</span>
      {shown ? (
        <div className="group relative">
          <img src={shown} alt="" className="aspect-[3/2] w-full rounded-lg bg-paper object-cover ring-1 ring-line" />
          <div className="absolute inset-x-2 bottom-2 flex gap-1.5">
            <button type="button" onClick={() => setOpen(true)} className="rounded-lg bg-white/95 px-2.5 py-1 text-xs font-semibold shadow">Change</button>
            <button type="button" onClick={() => onChange("")} className="rounded-lg bg-white/95 px-2.5 py-1 text-xs font-semibold text-alert-ink shadow">Remove</button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex aspect-[3/1] w-full items-center justify-center rounded-lg border-2 border-dashed border-line text-sm font-semibold text-muted hover:border-ink hover:text-ink"
        >
          + Pick or upload a picture
        </button>
      )}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "or paste an https:// address"}
        aria-label={`${label}: address`}
        className="input mt-2 text-xs"
      />
      {help && <span className="mt-1 block text-xs text-muted">{help}</span>}
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onPick={(img) => {
          onChange(img.url);
          onPick?.(img);
        }}
      />
    </div>
  );
}
