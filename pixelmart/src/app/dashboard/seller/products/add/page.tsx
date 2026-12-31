"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";
import { uploadImageFile } from "@/lib/upload-image";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Category {
  _id: string;
  name: string;
}

export default function AddProductPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const sessionUser = session?.user as
    | { id?: string; name?: string; email?: string }
    | undefined;

  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [previewImages, setPreviewImages] = useState("");
  const [fileKey, setFileKey] = useState("");
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [tags, setTags] = useState("");
  const [fileType, setFileType] = useState("ZIP");
  const [fileSize, setFileSize] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await fetch(`${API_URL}/api/categories`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.categories)) {
          setCategories(data.categories);
          if (data.categories.length > 0) setCategory(data.categories[0].name);
        }
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sessionUser?.email) return;
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await authFetch(`${API_URL}/api/seller/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sellerId: sessionUser.id,
          sellerName: sessionUser.name,
          sellerEmail: sessionUser.email,
          name,
          category,
          shortDescription,
          fullDescription,
          thumbnail,
          previewImages: previewImages
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          fileKey,
          price: Number(price),
          discountPrice: discountPrice ? Number(discountPrice) : null,
          tags,
          fileType,
          fileSize,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Could not submit product." });
        return;
      }

      setFeedback({
        type: "success",
        text: "Product submitted with Pending status for Admin approval!",
      });
      window.setTimeout(() => {
        router.push("/dashboard/seller/products");
      }, 1000);
    } catch (err) {
      console.error("Add product error:", err);
      setFeedback({ type: "error", text: "Failed to submit product." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Add Digital Product
        </h2>
        <p className="mt-1 text-sm text-muted">
          New submissions are saved with <strong>Pending</strong> status until
          reviewed and approved by an Admin.
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
              : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-rose-400"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border bg-surface p-6 sm:p-8"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., SaaS Dashboard Starter Kit"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Category *
            </label>
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            >
              {categories.map((cat) => (
                <option key={cat._id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-muted">
            Short Description *
          </label>
          <input
            type="text"
            required
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Concise one-line summary of your product"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-muted">
            Full Description *
          </label>
          <textarea
            rows={4}
            required
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            placeholder="Include features, included files, software compatibility, and license details..."
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-muted">
                Thumbnail Image *
              </label>
              <label className="cursor-pointer rounded-md border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-primary hover:border-primary/40">
                {uploadingThumb ? "Uploading..." : "Upload File"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingThumb(true);
                    setFeedback(null);
                    try {
                      const url = await uploadImageFile(file);
                      setThumbnail(url);
                      setFeedback({ type: "success", text: "Thumbnail uploaded!" });
                    } catch (err) {
                      setFeedback({
                        type: "error",
                        text: err instanceof Error ? err.message : "Upload failed.",
                      });
                    } finally {
                      setUploadingThumb(false);
                    }
                  }}
                />
              </label>
            </div>
            <input
              type="text"
              required
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
              placeholder="https://... or click Upload File"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Preview Image URLs (comma-separated)
            </label>
            <input
              type="text"
              value={previewImages}
              onChange={(e) => setPreviewImages(e.target.value)}
              placeholder="https://..., https://..."
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Regular Price ($) *
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="49"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Discount Price ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={discountPrice}
              onChange={(e) => setDiscountPrice(e.target.value)}
              placeholder="35 (optional)"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              File Type *
            </label>
            <select
              value={fileType}
              onChange={(e) => setFileType(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            >
              {["ZIP", "FIG", "TS/JS", "SVG", "PSD", "PDF", "PPTX"].map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Digital Product File Key / Identifier *
            </label>
            <input
              type="text"
              required
              value={fileKey}
              onChange={(e) => setFileKey(e.target.value)}
              placeholder="private-assets/my-template.zip"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              File Size *
            </label>
            <input
              type="text"
              required
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
              placeholder="e.g., 18.4 MB"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-muted">
            Tags (comma-separated)
          </label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="nextjs, tailwind, dashboard, ecommerce"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || uploadingThumb}
          className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? "Submitting..." : "Submit for Admin Approval"}
        </button>
      </form>
    </div>
  );
}
