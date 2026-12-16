import React, { useState } from "react";
import { api } from "../api/index.js";
import { PhotoPicker, ReportPhoto } from "../ReportPhoto.jsx";
import {
  Badge,
  Field,
  LoadState,
  Notice,
  Pagination,
  useLoad,
  navigate,
  useAuth,
} from "../ui.jsx";

export function RespondToLoss({ id }) {
  const state = useLoad(`/api/laporan/${id}`);
  return (
    <>
      <a className="back-link" href={`#/laporan/${id}`}>
        Kembali ke laporan
      </a>
      <LoadState state={state}>
        {(report) =>
          report.jenis === "KEHILANGAN" && report.status === "AKTIF" ? (
            <ResponseForm report={report} />
          ) : (
            <h1>Laporan sudah tidak menerima tanggapan</h1>
          )
        }
      </LoadState>
    </>
  );
}

function ResponseForm({ report }) {
  const { setFlash } = useAuth();
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function send(event) {
    event.preventDefault();
    if (!photo) {
      setError(new Error("Pilih foto barang yang kamu temukan"));
      return;
    }
    const body = new FormData(event.currentTarget);
    body.append("foto", photo);
    setBusy(true);
    setError(null);
    try {
      await api.request(`/api/tanggapan-kehilangan/laporan/${report.id}`, {
        method: "POST",
        body,
      });
      setFlash("Tanggapan dikirim ke pelapor");
      navigate("/tanggapan-saya");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="panel loss-response-form"
      aria-label="Kirim tanggapan barang"
      onSubmit={send}
    >
      <h1>Saya menemukan barang ini</h1>
      <p>{report.namaBarang}</p>
      <p className="muted">
        Kontak pelapor terlihat di Tanggapan saya setelah dia menerima
        tanggapanmu
      </p>
      <Notice error={error} />
      <PhotoPicker
        value={photo}
        onChange={setPhoto}
        disabled={busy}
        required
        privatePhoto
      />
      <Field
        label="Deskripsi barang yang kamu temukan"
        help="Jelaskan ciri yang kamu lihat serta lokasi dan waktu penemuan"
      >
        <textarea
          name="deskripsi"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
        />
      </Field>
      <button type="submit" disabled={busy}>
        {busy ? "Mengirim" : "Kirim ke pelapor"}
      </button>
    </form>
  );
}

export function IncomingLossResponses({ reportId, version, onChange }) {
  return (
    <LossResponses reportId={reportId} version={version} onChange={onChange} />
  );
}

export function SentResponses() {
  return <LossResponses />;
}

function LossResponses({ reportId, version = 0, onChange }) {
  const [page, setPage] = useState(0);
  const path = reportId
    ? `/api/tanggapan-kehilangan/laporan/${reportId}`
    : "/api/tanggapan-kehilangan";
  const state = useLoad(`${path}?page=${page}&size=10`, version);
  const Heading = reportId ? "h2" : "h1";
  return (
    <section className="loss-responses">
      <Heading>{reportId ? "Tanggapan dari penemu" : "Tanggapan saya"}</Heading>
      <LoadState
        state={state}
        emptyTitle={
          reportId
            ? "Belum ada tanggapan"
            : "Belum ada tanggapan yang kamu kirim"
        }
      >
        {(data) => (
          <>
            <div className="claim-list">
              {data.data.map((entry) => (
                <ResponseCard
                  key={entry.id}
                  entry={entry}
                  onChange={onChange}
                />
              ))}
            </div>
            <Pagination data={data} onPage={setPage} />
          </>
        )}
      </LoadState>
    </section>
  );
}

function ResponseCard({ entry, onChange }) {
  const [decision, setDecision] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const digits = entry.nomorWhatsapp?.replace(/\D/g, "");
  const whatsapp = digits?.startsWith("0") ? `62${digits.slice(1)}` : digits;
  async function save() {
    setBusy(true);
    setError(null);
    try {
      await api.request(`/api/tanggapan-kehilangan/${entry.id}/keputusan`, {
        method: "POST",
        body: { disetujui: decision },
      });
      onChange();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
      setDecision(null);
    }
  }
  return (
    <article className="panel loss-response-card">
      <div className="card-heading">
        <h3>{onChange ? entry.pengirim : entry.namaBarang}</h3>
        <Badge status={entry.status} />
      </div>
      <ReportPhoto item={entry} />
      <p className="preserve-text">{entry.deskripsi}</p>
      {whatsapp && (
        <p>
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Hubungi pelapor lewat WhatsApp
          </a>
        </p>
      )}
      {entry.instagram && (
        <p>
          <a
            href={`https://www.instagram.com/${encodeURIComponent(entry.instagram)}/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram pelapor @{entry.instagram}
          </a>
        </p>
      )}
      {entry.status === "DISETUJUI" && onChange && (
        <p className="muted">
          Kontakmu sudah dibuka untuk penemu ini. Tandai barang sudah ditemukan
          setelah barang kembali
        </p>
      )}
      {!onChange && (
        <a className="text-link" href={`#/laporan/${entry.laporanId}`}>
          Lihat laporan kehilangan
        </a>
      )}
      <Notice error={error} />
      {onChange &&
        entry.status === "DIAJUKAN" &&
        (decision === null ? (
          <div className="form-actions">
            <button type="button" onClick={() => setDecision(true)}>
              ✓ Terima tanggapan
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => setDecision(false)}
            >
              ✕ Tolak tanggapan
            </button>
          </div>
        ) : (
          <div className="subtle-box">
            <p>
              {decision
                ? "Terima dan bagikan kontakmu kepada penemu ini?"
                : "Tolak tanggapan ini?"}
            </p>
            <div className="form-actions">
              <button type="button" disabled={busy} onClick={save}>
                Konfirmasi {decision ? "terima" : "tolak"}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => setDecision(null)}
              >
                Batal
              </button>
            </div>
          </div>
        ))}
    </article>
  );
}
