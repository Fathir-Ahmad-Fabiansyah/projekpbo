import React, { useEffect, useState } from "react";
import { Field } from "./ui.jsx";

export function ReportPhoto({ item, className = "" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [item.fotoUrl]);
  if (!item.fotoUrl || failed) return null;
  return (
    <img
      className={`report-photo ${className}`}
      src={item.fotoUrl}
      alt={`Foto ${item.namaBarang}`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export function PhotoPicker({
  value,
  onChange,
  disabled = false,
  required = false,
  privatePhoto = false,
  help,
}) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!value) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);
  return (
    <div className="photo-picker">
      <Field
        label={required ? "Foto barang (wajib)" : "Foto barang (opsional)"}
        help={
          help ||
          (privatePhoto
            ? "JPEG atau PNG maksimal 10 MB. Setelah dikirim, foto hanya bisa dilihat pelapor"
            : "JPEG atau PNG maksimal 10 MB. Foto tampil publik. Tutupi nomor identitas, nomor seri, dan ciri rahasia")
        }
      >
        <input
          type="file"
          accept="image/jpeg,image/png"
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files[0];
            event.target.value = "";
            if (!file) return;
            if (!["image/jpeg", "image/png"].includes(file.type)) {
              onChange(null);
              setError("Pilih foto JPEG atau PNG.");
              return;
            }
            if (file.size > 10 * 1024 * 1024) {
              onChange(null);
              setError("Foto maksimal 10 MB.");
              return;
            }
            setError("");
            onChange(file);
          }}
        />
      </Field>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {value && preview && (
        <div className="photo-preview">
          <img src={preview} alt="Pratinjau foto barang" />
          <p>{value.name}</p>
          <button
            type="button"
            className="secondary"
            disabled={disabled}
            onClick={() => onChange(null)}
          >
            Batalkan pilihan foto
          </button>
        </div>
      )}
    </div>
  );
}
