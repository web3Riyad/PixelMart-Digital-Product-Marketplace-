"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authFetch } from "@/lib/api-client";
import { uploadImageFile } from "@/lib/upload-image";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function BuyerProfilePage() {
  const { data: session } = authClient.useSession();
  const email = session?.user?.email;

  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [role, setRole] = useState("buyer");
  const [accountStatus, setAccountStatus] = useState("active");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!email) return;
    let active = true;

    async function loadProfile() {
      try {
        const res = await fetch(
          `${API_URL}/api/buyer/profile?email=${encodeURIComponent(email || "")}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active || !data.profile) return;
        setName(data.profile.name || "");
        setImage(data.profile.image || "");
        setPhone(data.profile.phone || "");
        setBio(data.profile.bio || "");
        setRole(data.profile.role || "buyer");
        setAccountStatus(data.profile.accountStatus || "active");
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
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
      const res = await authFetch(`${API_URL}/api/buyer/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, image, phone, bio }),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setFeedback("Profile updated successfully!");
    } catch (err) {
      console.error("Failed to update profile:", err);
      setFeedback("Could not update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-muted">Loading profile...</p>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Profile Settings
        </h2>
        <p className="mt-1 text-sm text-muted">
          Update your personal details. Role and account status are managed by
          PixelMart administrators.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground">
          {feedback}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-border bg-surface p-6"
      >
        {/* Avatar preview */}
        <div className="flex items-center gap-4 border-b border-border pb-5">
          {image ? (
            <Image
              src={image}
              alt={name || "Profile"}
              width={64}
              height={64}
              unoptimized
              className="h-16 w-16 rounded-full border border-border object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
              {(name || "B").charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <p className="text-base font-bold text-foreground">{name || "Buyer"}</p>
            <p className="text-xs text-muted">{email}</p>
            <div className="mt-1.5 flex gap-2">
              <span className="rounded-full bg-background px-2.5 py-0.5 text-[11px] font-semibold capitalize text-primary">
                Role: {role}
              </span>
              <span className="rounded-full bg-background px-2.5 py-0.5 text-[11px] font-semibold capitalize text-emerald-600 dark:text-emerald-400">
                Status: {accountStatus}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Email (read-only)
            </label>
            <input
              type="email"
              readOnly
              value={email || ""}
              className="w-full cursor-not-allowed rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm text-muted"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+880 1XXX-XXXXXX"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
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
                      setFeedback("Photo uploaded! Click Save Changes to keep it.");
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
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-muted">
            Bio
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell creators a little about yourself..."
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <button
          type="submit"
          disabled={saving || uploadingPhoto}
          className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
