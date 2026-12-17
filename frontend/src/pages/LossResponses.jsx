import React, { useState } from "react";
import { api } from "../api/index.js";
import { PhotoPicker, ReportPhoto } from "../ReportPhoto.jsx";
import {
  Badge,
  ConfirmDialog,
  Field,
  LoadState,
  Notice,
  Pagination,
  useLoad,
  navigate,
  useAuth,
} from "../ui.jsx";

export function ResponseForm({ report }) {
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
      className="loss-response-form"
      aria-label="Kirim tanggapan barang"
      onSubmit={send}
    >
      <h2 id="response-heading">Saya menemukan barang ini</h2>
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

export function AcceptancePopup({ entries, onRead, claim = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const hasActive = entries.some((entry) =>
    claim ? entry.klaimAktif : entry.laporanAktif,
  );

  async function acknowledge(view) {
    setBusy(true);
    setError(null);
    try {
      await api.request(
        claim
          ? "/api/klaim/notifikasi/dibaca"
          : "/api/tanggapan-kehilangan/notifikasi/dibaca",
        {
          method: "POST",
          body: { ids: entries.map((entry) => entry.id) },
        },
      );
      onRead();
      if (view)
        navigate(
          claim
            ? hasActive
              ? "/klaim-saya"
              : "/riwayat"
            : hasActive
              ? "/tanggapan-saya"
              : "/riwayat/laporan",
        );
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      title={claim ? "Klaimmu diterima" : "Tanggapanmu diterima"}
      busy={busy}
      error={error}
      onCancel={() => acknowledge(false)}
      onSubmit={() => acknowledge(true)}
      cancelLabel="Tutup"
      submitLabel={
        hasActive
          ? claim
            ? "Lihat klaim"
            : "Lihat tanggapan"
          : "Lihat riwayat"
      }
    >
      <p>
        {claim
          ? hasActive
            ? "Buka klaim untuk melihat kontak pribadi dan foto barang dari penemu"
            : "Barang sudah diserahkan. Lihat hasil penerimaan di riwayat klaim"
          : hasActive
            ? "Buka tanggapan untuk melihat kontak pelapor"
            : "Lihat keputusan pelapor di riwayat"}
      </p>
      <ul className="accepted-notification-items">
        {entries.map((entry) => (
          <li key={entry.id}>{entry.namaBarang}</li>
        ))}
      </ul>
    </ConfirmDialog>
  );
}

export function SentResponses() {
  return <LossResponses />;
}

export function LossResponseHistory() {
  return <LossResponses history />;
}

function LossResponses({ reportId, version = 0, onChange, history = false }) {
  const [page, setPage] = useState(0);
  const path = reportId
    ? `/api/tanggapan-kehilangan/laporan/${reportId}`
    : "/api/tanggapan-kehilangan";
  const state = useLoad(
    `${path}?page=${page}&size=10${history ? "&riwayat=true" : ""}`,
    version,
  );
  const Heading = reportId || history ? "h2" : "h1";
  return (
    <section className="loss-responses">
      <Heading>
        {reportId
          ? "Tanggapan dari penemu"
          : history
            ? "Riwayat tanggapan penemuan"
            : "Tanggapan saya"}
      </Heading>
      {!reportId && !history && (
        <a className="text-link" href="#/riwayat/laporan">
          Lihat riwayat tanggapan
        </a>
      )}
      <LoadState
        state={state}
        emptyTitle={
          reportId
            ? "Belum ada tanggapan"
            : history
              ? "Belum ada riwayat tanggapan"
              : "Belum ada tanggapan aktif"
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
                  history={history}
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

function ResponseCard({ entry, onChange, history }) {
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
      {onChange && <ReportPhoto item={entry} />}
      {!onChange && !history && entry.status === "DISETUJUI" && (
        <Notice success="Tanggapanmu diterima. Hubungi pelapor untuk mengembalikan barang" />
      )}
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
      {!onChange && !history && (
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
