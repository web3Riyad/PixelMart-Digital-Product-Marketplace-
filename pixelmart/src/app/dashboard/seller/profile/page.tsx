"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";
import { uploadImageFile } from "@/lib/upload-image";
import type { Product } from "@/types/product";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function SellerProfilePage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email?.toLowerCase() || "";

  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [approvedProducts, setApprovedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!email) return;
    let active = true;
    async function load() {
      try {
        const res = await fetch(
          `${API_URL}/api/seller/profile?email=${encodeURIComponent(email)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        if (data.profile) {
          setName(data.profile.name || "");
          setImage(data.profile.image || "");
          setPhone(data.profile.phone || "");
          setBio(data.profile.bio || "");
          setStoreName(data.profile.storeName || "");
          setStoreDescription(data.profile.storeDescription || "");
        }
        setApprovedProducts(
          Array.isArray(data.approvedProducts) ? data.approvedProducts : []
        );
      } catch (err) {
        console.error("Failed to fetch seller profile:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [email]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await authFetch(`${API_URL}/api/seller/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name,
          image,
          phone,
          bio,
          storeName,
          storeDescription,
        }),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setFeedback("Seller profile updated!");
    } catch {
      setFeedback("Failed to update seller profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-muted">Loading profile...</p>;
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSave}
        className="max-w-2xl space-y-5 rounded-2xl border border-border bg-surface p-6"
      >
        <div className="flex items-center gap-4 border-b border-border pb-5">
          {image ? (
            <Image
              src={image}
              alt={name || "Seller"}
              width={64}
              height={64}
              unoptimized
              className="h-16 w-16 rounded-full border border-border object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
              {(storeName || name || "S").charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <p className="text-base font-bold text-foreground">
              {storeName || name || "Seller"}
            </p>
            <p className="text-xs text-muted">{email}</p>
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground">
            {feedback}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Store Name
            </label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Contact Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground"
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-muted">
                Profile Image
              </label>
              <label className="cursor-pointer rounded-md border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-primary hover:border-primary/40">
                {uploadingPhoto ? "Uploading..." : "Upload File"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingPhoto(true);
                    setFeedback(null);
                    try {
                      const url = await uploadImageFile(file);
                      setImage(url);
                      setFeedback("Photo uploaded! Click Save Profile to keep it.");
                    } catch (err) {
                      setFeedback(err instanceof Error ? err.message : "Upload failed.");
                    } finally {
                      setUploadingPhoto(false);
                    }
                  }}
                />
              </label>
            </div>
            <input
              type="text"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://... or click Upload File"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-muted">
            Store Description
          </label>
          <textarea
            rows={2}
            value={storeDescription}
            onChange={(e) => setStoreDescription(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-muted">
            Bio
          </label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground"
          />
        </div>

        <button
          type="submit"
          disabled={saving || uploadingPhoto}
          className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>

      {/* Public Approved Listings */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-foreground">
          Approved Public Listings ({approvedProducts.length})
        </h3>
        {approvedProducts.length === 0 ? (
          <p className="text-sm text-muted">No approved listings yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {approvedProducts.map((p) => (
              <Link
                key={p._id}
                href={`/products/${p._id}`}
                className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/40"
              >
                <p className="truncate font-semibold text-foreground">{p.name}</p>
                <p className="mt-1 text-xs text-muted">
                  {p.category} • ${p.discountPrice ?? p.price} • {p.totalSales} sales
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
