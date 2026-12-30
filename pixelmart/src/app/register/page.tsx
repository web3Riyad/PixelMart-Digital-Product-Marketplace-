"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useState } from "react";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { authClient } from "@/lib/auth-client";

type AccountIntent = "buyer" | "seller";
type PhotoMode = "url" | "file";

interface ToastState {
  type: "success" | "error";
  message: string;
}

interface FieldErrors {
  name?: string;
  email?: string;
  image?: string;
  password?: string;
}

export default function RegisterPage() {
  const router = useRouter();

  const [intent, setIntent] = useState<AccountIntent>("buyer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoMode, setPhotoMode] = useState<PhotoMode>("file");
  const [image, setImage] = useState("");
  const [fileName, setFileName] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const passwordChecks = {
    minLength: password.length >= 6,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
  };

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, image: "Please select a valid image file." }));
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: "Image size must be 2 MB or less." }));
      return;
    }

    setErrors((prev) => ({ ...prev, image: undefined }));
    setFileName(file.name);
    setUploadingPhoto(true);

    try {
      const imgbbKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
      if (imgbbKey) {
        const formData = new FormData();
        formData.append("image", file);
        const res = await fetch(`https://api.imgbb.com/1/upload?key=${imgbbKey}`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data?.data?.display_url) {
          throw new Error("imgbb upload failed");
        }
        setImage(data.data.display_url);
        showToast("success", "Profile photo uploaded successfully.");
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        });
        setImage(dataUrl);
      }
    } catch (err) {
      console.error("Photo upload error:", err);
      setErrors((prev) => ({
        ...prev,
        image: "Could not upload image. Try another file or paste a direct link.",
      }));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};

    if (!name.trim() || name.trim().length < 2) {
      next.name = "Please enter your full name (at least 2 characters).";
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Please enter a valid email address.";
    }

    if (!image.trim()) {
      next.image =
        photoMode === "file"
          ? "Please choose a profile photo from your device."
          : "Please provide a direct profile photo link (https://...).";
    } else if (!image.trim().startsWith("data:image/")) {
      try {
        const parsed = new URL(image.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          next.image = "Photo URL must start with http:// or https://.";
        }
      } catch {
        next.image = "Please enter a valid image URL.";
      }
    }

    if (
      !passwordChecks.minLength ||
      !passwordChecks.hasUpper ||
      !passwordChecks.hasLower
    ) {
      next.password =
        "Password must be at least 6 characters with one uppercase and one lowercase letter.";
    }

    return next;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      showToast("error", "Please fix the highlighted fields before continuing.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        image: image.trim(),
      });

      if (error) {
        showToast(
          "error",
          error.message || "Registration failed. Please check your details."
        );
        return;
      }

      showToast(
        "success",
        intent === "seller"
          ? "Account created as Buyer! Redirecting to your Seller Application..."
          : "Account created successfully! Welcome to PixelMart."
      );

      window.setTimeout(() => {
        router.push(intent === "seller" ? "/become-seller" : "/dashboard/buyer");
      }, 1200);
    } catch (err) {
      console.error("Registration error:", err);
      showToast("error", "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const previewValid =
    image.trim().startsWith("http://") ||
    image.trim().startsWith("https://") ||
    image.trim().startsWith("data:image/");

  return (
    <section className="filter-product-section relative py-12 sm:py-16">
      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            role="status"
            aria-live="polite"
            className={`fixed top-20 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg sm:right-6 ${
              toast.type === "success"
                ? "border-emerald-500/30 bg-emerald-600 text-white"
                : "border-red-500/30 bg-[#330808] text-white dark:bg-[#B06F4B] dark:text-white"
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="opacity-80 hover:opacity-100"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="grid overflow-hidden rounded-3xl border border-border bg-background shadow-xl lg:grid-cols-12 dark:bg-surface"
        >
          {/* Left Showcase Panel */}
          <div className="hidden flex-col justify-between bg-[#330808] p-8 text-white lg:col-span-5 lg:flex dark:bg-[#150C0E]">
            <div>
              <span className="featured-badge inline-block rounded-full px-3 py-1 text-xs font-semibold text-white">
                Join PixelMart
              </span>
              <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white">
                Start Discovering or Selling Digital Assets
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#FFE4E6]">
                Every new account starts safely with the{" "}
                <strong className="text-white">Buyer</strong> role. Creators
                can apply to become a verified Seller right after sign-up.
              </p>

              {/* Clean RBAC Role Guide */}
              <div className="mt-6 space-y-2.5 rounded-2xl border border-white/15 bg-white/5 p-4">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#FCD34D]" />
                  <p className="text-xs text-[#FFE4E6]">
                    <span className="font-semibold text-white">Buyer (Default):</span>{" "}
                    Browse, purchase, download assets, and post verified reviews.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#B06F4B]" />
                  <p className="text-xs text-[#FFE4E6]">
                    <span className="font-semibold text-white">Seller (Via Application):</span>{" "}
                    Submit a store application for Admin approval to list products.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-white/15">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/images/hero-uikit.jpg"
                  alt="PixelMart digital asset preview"
                  fill
                  sizes="40vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-10 lg:col-span-7">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Create an account
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-primary hover:underline"
                >
                  Log in here
                </Link>
              </p>
            </div>

            {/* Role Intent Toggle (Always assigns Buyer role securely on server) */}
            <div className="mb-6">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
                How do you plan to use PixelMart?
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIntent("buyer")}
                  className={`flex flex-col rounded-xl border p-3.5 text-left transition-all ${
                    intent === "buyer"
                      ? "border-primary bg-surface ring-1 ring-primary dark:bg-background"
                      : "border-border bg-background hover:border-primary/40 dark:bg-background/50"
                  }`}
                >
                  <span className="text-sm font-bold text-foreground">
                    Buyer Account
                  </span>
                  <span className="mt-0.5 text-xs text-muted">
                    Assigned by default
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIntent("seller")}
                  className={`flex flex-col rounded-xl border p-3.5 text-left transition-all ${
                    intent === "seller"
                      ? "border-primary bg-surface ring-1 ring-primary dark:bg-background"
                      : "border-border bg-background hover:border-primary/40 dark:bg-background/50"
                  }`}
                >
                  <span className="text-sm font-bold text-foreground">
                    Sell Digital Products
                  </span>
                  <span className="mt-0.5 text-xs text-muted">
                    Starts as Buyer → apply after sign-up
                  </span>
                </button>
              </div>
              {intent === "seller" && (
                <p className="mt-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-muted dark:bg-background">
                  For platform security, your account is created with the{" "}
                  <strong className="text-foreground">Buyer</strong> role first.
                  After sign-up you&apos;ll be taken to the Become a Seller
                  application page for Admin review.
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Name */}
              <div>
                <label
                  htmlFor="register-name"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Full Name
                </label>
                <input
                  id="register-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className={`w-full rounded-xl border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                    errors.name ? "border-red-500" : "border-border"
                  }`}
                />
                {errors.name && (
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-rose-400">
                    {errors.name}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="register-email"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Email Address
                </label>
                <input
                  id="register-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full rounded-xl border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                    errors.email ? "border-red-500" : "border-border"
                  }`}
                />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-rose-400">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Profile Photo: Local File Upload OR Direct Link */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor={photoMode === "url" ? "register-image" : "register-image-file"}
                    className="block text-sm font-medium text-foreground"
                  >
                    Profile Photo
                  </label>
                  <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-xs dark:bg-background">
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoMode("file");
                        setErrors((prev) => ({ ...prev, image: undefined }));
                      }}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        photoMode === "file"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoMode("url");
                        setErrors((prev) => ({ ...prev, image: undefined }));
                      }}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        photoMode === "url"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      Image Link
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface text-sm font-bold text-primary dark:bg-background">
                    {previewValid ? (
                      <Image
                        src={image.trim()}
                        alt="Avatar preview"
                        width={44}
                        height={44}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (name.trim().charAt(0) || "P").toUpperCase()
                    )}
                  </div>

                  {photoMode === "url" ? (
                    <input
                      id="register-image"
                      type="url"
                      value={image.startsWith("data:image/") ? "" : image}
                      onChange={(e) => {
                        setFileName("");
                        setImage(e.target.value);
                      }}
                      placeholder="https://i.ibb.co/... or direct image link"
                      className={`w-full rounded-xl border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                        errors.image ? "border-red-500" : "border-border"
                      }`}
                    />
                  ) : (
                    <label
                      htmlFor="register-image-file"
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed bg-background px-4 py-2.5 text-sm transition-colors hover:border-primary/60 ${
                        errors.image ? "border-red-500" : "border-border"
                      }`}
                    >
                      <span className="truncate text-muted">
                        {uploadingPhoto
                          ? "Uploading photo..."
                          : fileName || "Choose image from your device (max 2 MB)"}
                      </span>
                      <span className="shrink-0 rounded-md bg-surface px-2.5 py-1 text-xs font-semibold text-primary dark:bg-surface">
                        Browse
                      </span>
                      <input
                        id="register-image-file"
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
                {errors.image && (
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-rose-400">
                    {errors.image}
                  </p>
                )}
              </div>

              {/* Password + Strength Checklist */}
              <div>
                <label
                  htmlFor="register-password"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className={`w-full rounded-xl border bg-background px-4 py-2.5 pr-11 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                      errors.password ? "border-red-500" : "border-border"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" x2="23" y1="1" y2="23" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                {/* Password Rule Indicators */}
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <span
                    className={
                      passwordChecks.minLength
                        ? "font-medium text-emerald-600 dark:text-emerald-400"
                        : "text-muted"
                    }
                  >
                    {passwordChecks.minLength ? "✓" : "○"} 6+ characters
                  </span>
                  <span
                    className={
                      passwordChecks.hasUpper
                        ? "font-medium text-emerald-600 dark:text-emerald-400"
                        : "text-muted"
                    }
                  >
                    {passwordChecks.hasUpper ? "✓" : "○"} 1 uppercase letter
                  </span>
                  <span
                    className={
                      passwordChecks.hasLower
                        ? "font-medium text-emerald-600 dark:text-emerald-400"
                        : "text-muted"
                    }
                  >
                    {passwordChecks.hasLower ? "✓" : "○"} 1 lowercase letter
                  </span>
                </div>

                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-rose-400">
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || uploadingPhoto}
                className="mt-2 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? "Creating Account..."
                  : intent === "seller"
                    ? "Register & Continue to Seller Application"
                    : "Create Buyer Account"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs font-medium uppercase tracking-wider text-muted">
                or
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <GoogleAuthButton
              callbackURL={intent === "seller" ? "/become-seller" : "/dashboard/buyer"}
              label="Sign up with Google"
              onError={(msg) => showToast("error", msg)}
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
