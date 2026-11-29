"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";

const acceptedFormats = "image/jpeg,image/png,image/webp";
const maxPhotoBytes = 6 * 1024 * 1024;

export function encodePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function SignupPhoto({ photo, onChange }: {
  photo: File | null;
  onChange: (file: File | null) => void;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!selected) return;
    if (!acceptedFormats.split(",").includes(selected.type) || selected.size === 0 || selected.size > maxPhotoBytes) {
      setError("Choose a JPG, PNG, or WebP photo up to 6 MB.");
      return;
    }
    setError("");
    onChange(selected);
  }

  return (
    <fieldset className="photo-field">
      <legend>Profile photo</legend>
      <div className="photo-panel">
        <p id="photo-instructions">Use a recent, clear photo in good light. Face the camera with your full face visible. Remove sunglasses, masks, and anything that obscures your face. Avoid filters and group photos.</p>
        <div className="photo-actions">
          <button type="button" className="button secondary" aria-describedby="photo-instructions" onClick={() => camera.current?.click()}>Take photo</button>
          <button type="button" className="button secondary" aria-describedby="photo-instructions" onClick={() => gallery.current?.click()}>Choose from gallery</button>
        </div>
        <input ref={camera} type="file" accept={acceptedFormats} capture="user" hidden onChange={selectPhoto} />
        <input ref={gallery} type="file" accept={acceptedFormats} hidden onChange={selectPhoto} />
        {error && <p className="form-error" role="alert">{error}</p>}
        {photo && preview && (
          <div className="photo-preview">
            {/* This temporary object URL is only available in the current browser. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Selected profile photo" width={88} height={88} />
            <button type="button" className="text-button" onClick={() => { onChange(null); setError(""); }}>Remove photo</button>
          </div>
        )}
      </div>
    </fieldset>
  );
}
