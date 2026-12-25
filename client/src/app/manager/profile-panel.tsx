"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw, Save, ShieldCheck, Store, UserRound } from "lucide-react";

import { apiFetch, getErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { formatDate } from "./manager-types";

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  status: string;
  assignedStoreId: string | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-[#e6f4df] text-[#2f6b32]",
  INACTIVE: "bg-[#f3ece2] text-[#8a6a3e]",
  SUSPENDED: "bg-[#f9e5e2] text-[#a14137]",
};

export default function ManagerProfilePanel({ onSaved }: { onSaved: () => void }) {
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<ProfileUser>("/users/me", { auth: true })
      .then(({ data }) => {
        if (cancelled) return;
        setProfile(data);
        setName(data.name ?? "");
        setImage(data.image ?? "");
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(err, "Unable to load your profile."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || saving) return;

    const trimmedName = name.trim();
    const trimmedImage = image.trim();
    if (trimmedName.length < 1 || trimmedName.length > 120) {
      toast("Name must be between 1 and 120 characters.", "error");
      return;
    }
    if (trimmedImage) {
      try {
        const parsed = new URL(trimmedImage);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("bad");
      } catch {
        toast("Photo URL must be a valid http(s) URL.", "error");
        return;
      }
    }

    const nextImage = trimmedImage || null;
    const changes: { name?: string; image?: string | null } = {};
    if (trimmedName !== profile.name) changes.name = trimmedName;
    if (nextImage !== profile.image) changes.image = nextImage;
    if (Object.keys(changes).length === 0) {
      toast("No profile changes to save.", "info");
      return;
    }

    setSaving(true);
    try {
      const { data } = await apiFetch<ProfileUser>("/users/me", {
        method: "PATCH",
        auth: true,
        body: JSON.stringify(changes),
      });
      setProfile(data);
      setName(data.name ?? "");
      setImage(data.image ?? "");
      toast("Profile updated successfully.", "success");
      onSaved();
    } catch (err) {
      toast(getErrorMessage(err, "Could not update your profile."), "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.2fr]">
        <div className="h-72 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
        <div className="h-96 animate-pulse rounded-3xl border border-[#e6ede2] bg-white" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-3xl border border-[#f0d8d2] bg-[#fff8f6] p-8 text-center">
        <AlertCircle size={30} className="mx-auto mb-3 text-[#b45b4c]" />
        <h3 className="font-extrabold text-[#693c35]">Profile unavailable</h3>
        <p className="mt-2 text-sm text-[#92665e]">{error || "Please try again."}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#28733a] px-5 py-3 text-sm font-bold text-white"
        >
          <RefreshCw size={15} /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-black tracking-tight">Store Manager profile</h2>
        <p className="mt-1 text-sm text-[#829084]">
          View your account details and update your display name or profile photo URL.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.2fr]">
        <div className="rounded-3xl border border-[#e6ede2] bg-white p-6 shadow-[0_8px_30px_rgba(25,55,31,.04)]">
          <div className="flex items-center gap-4">
            {profile.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.image}
                alt=""
                className="h-16 w-16 rounded-full object-cover ring-4 ring-[#eaf5e5]"
              />
            ) : (
              <span className="grid h-16 w-16 place-items-center rounded-full bg-[#eaf5e5] text-[#2f6b32]">
                <UserRound size={26} />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-lg font-black text-[#203b27]">
                {profile.name || "Store Manager"}
              </h3>
              <p className="truncate text-sm text-[#7b8c7d]">{profile.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#214F34] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  Store Manager
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
                    STATUS_STYLES[profile.status] ?? "bg-[#eef1ec] text-[#5e6b60]"
                  }`}
                >
                  {profile.status}
                </span>
              </div>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-[#eef3eb] pt-5 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-[#829084]">User ID</dt>
              <dd className="truncate font-mono text-[#4e6352]">{profile.id}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="flex items-center gap-1.5 text-[#829084]">
                <Store size={12} /> Assigned store
              </dt>
              <dd className="truncate font-mono text-[#4e6352]">
                {profile.assignedStoreId ?? "No store assigned"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#829084]">Member since</dt>
              <dd className="font-semibold text-[#4e6352]">
                {formatDate(profile.createdAt, false)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#829084]">Last updated</dt>
              <dd className="font-semibold text-[#4e6352]">{formatDate(profile.updatedAt)}</dd>
            </div>
          </dl>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-3xl border border-[#e6ede2] bg-white p-6 shadow-[0_8px_30px_rgba(25,55,31,.04)]"
        >
          <div>
            <label htmlFor="manager-name" className="mb-2 block text-sm font-semibold text-[#274635]">
              Display name
            </label>
            <input
              id="manager-name"
              type="text"
              value={name}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
              required
              className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
            />
          </div>

          <div>
            <label
              htmlFor="manager-image"
              className="mb-2 block text-sm font-semibold text-[#274635]"
            >
              Profile photo URL <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              id="manager-image"
              type="url"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="h-12 w-full rounded-xl border border-[#dce8d9] bg-[#fbfdf9] px-4 text-sm text-[#203b27] outline-none focus:border-[#548B5D] focus:bg-white focus:ring-4 focus:ring-[#548B5D]/10"
            />
            <p className="mt-1.5 text-[11px] text-[#8b9c8d]">
              Leave blank to remove your profile photo.
            </p>
          </div>

          <div>
            <label
              htmlFor="manager-email"
              className="mb-2 block text-sm font-semibold text-[#274635]"
            >
              Email address
            </label>
            <input
              id="manager-email"
              type="email"
              value={profile.email}
              readOnly
              disabled
              className="h-12 w-full cursor-not-allowed rounded-xl border border-[#e6ede2] bg-[#f4f7f2] px-4 text-sm text-[#7b8c7d]"
            />
            <p className="mt-1.5 text-[11px] text-[#8b9c8d]">
              Email changes are managed through account security settings.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#28733a] px-6 text-sm font-extrabold text-white shadow-lg shadow-[#28733a]/15 transition hover:bg-[#1e5a2d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
            {saving ? "Saving..." : "Save profile"}
          </button>
          <p className="flex items-center gap-1.5 text-[11px] text-[#8b9c8d]">
            <ShieldCheck size={13} /> Store assignment and role are managed by an administrator.
          </p>
        </form>
      </div>
    </div>
  );
}
