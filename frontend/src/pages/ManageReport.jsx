import React, { useEffect, useRef, useState } from "react";
import { api } from "../api/index.js";
import { PhotoPicker, ReportPhoto } from "../ReportPhoto.jsx";
import { IncomingLossResponses } from "./LossResponses.jsx";
import {
  useLoad,
  useAuth,
  LoadState,
  Notice,
  PageTitle,
  Badge,
  Field,
  Pagination,
  dateText,
  navigate,
} from "../ui.jsx";

export function ManageReportPage({ id }) {
  const [version, setVersion] = useState(0);
  const state = useLoad(`/api/penemu/laporan/${id}`, version);
  return (
    <>
      <a className="back-link" href="#/laporan-saya">
        ← Kembali ke laporan saya
      </a>
      <LoadState state={state}>
        {(report) => (
          <ManageReport
            report={report}
            version={version}
            onChange={() => setVersion((value) => value + 1)}
          />
        )}
      </LoadState>
    </>
  );
}

function ManagePhoto({ report, onChange }) {
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { setFlash } = useAuth();
  async function save(remove = false) {
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      if (photo) body.append("foto", photo);
      await api.request(`/api/penemu/laporan/${report.id}/foto`, {
        method: remove ? "DELETE" : "PUT",
        ...(remove ? {} : { body }),
      });
      setPhoto(null);
      setFlash(remove ? "Foto barang dihapus." : "Foto barang disimpan.");
      onChange();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel photo-management" aria-label="Kelola foto barang">
      <h2>Foto barang</h2>
      <ReportPhoto item={report} />
      <PhotoPicker value={photo} onChange={setPhoto} disabled={busy} />
      <Notice error={error} />
      <div className="form-actions">
        <button disabled={!photo || busy} onClick={() => save()}>
          {busy ? "Menyimpan…" : "Simpan foto"}
        </button>
        {report.fotoUrl && !report.fotoWajib && (
          <button
            className="secondary"
            disabled={busy}
            onClick={() => save(true)}
          >
            Hapus foto
          </button>
        )}
      </div>
    </section>
  );
}

function ManageReport({ report, version, onChange }) {
  const { setFlash } = useAuth();
  const [page, setPage] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const found = report.jenis === "PENEMUAN";
  const returned = found && report.status === "SELESAI";
  const [showSecret, setShowSecret] = useState(false);
  const secret = useLoad(
    found && showSecret ? `/api/penemu/laporan/${report.id}/ciri` : null,
  );
  const claims = useLoad(
    found
      ? `/api/penemu/laporan/${report.id}/klaim?page=${page}&size=10`
      : null,
    version,
  );
  async function reportAction(remove) {
    setBusy(true);
    setError(null);
    try {
      await api.request(
        `/api/penemu/laporan/${report.id}${remove ? "" : "/selesai"}`,
        { method: remove ? "DELETE" : "POST" },
      );
      if (remove) {
        setFlash(
          "Laporan dihapus dari daftar publik — riwayat klaim tetap disimpan",
        );
        navigate("/laporan-saya");
      } else {
        setFinishing(false);
        setFlash("Laporan selesai — barang sudah ditemukan");
        onChange();
      }
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        eyebrow={`LAPORAN SAYA / #${report.id}`}
        title={report.namaBarang}
      >
        {returned
          ? "Barang sudah dikembalikan. Laporan ini otomatis disembunyikan dari publik"
          : found
            ? "Baca ciri spesifik, hubungi pengaju, lalu putuskan klaim yang sesuai dengan barangnya"
            : "Periksa foto dan deskripsi dari penemu sebelum menerima tanggapannya"}
      </PageTitle>
      <div className="panel report-management-bar">
        <div>
          <Badge status={report.status} />
          <p>
            {report.area}, {report.kampus}
          </p>
        </div>
        <div className="form-actions">
          {!returned && (
            <a className="button secondary" href={`#/laporan/${report.id}`}>
              Lihat laporan publik
            </a>
          )}
          {!found && report.status === "AKTIF" && (
            <button onClick={() => setFinishing(true)}>
              Barang sudah ditemukan
            </button>
          )}
          <button
            className="danger-button"
            disabled={report.status === "MENUNGGU_PENYERAHAN"}
            onClick={() => setDeleting(true)}
          >
            Hapus laporan
          </button>
        </div>
      </div>
      {report.status === "MENUNGGU_PENYERAHAN" && (
        <p className="field-note">
          Selesaikan serah terima pada klaim yang diterima sebelum menghapus
          laporan
        </p>
      )}
      <Notice error={error} />
      <ManagePhoto
        key={report.fotoUrl || "empty"}
        report={report}
        onChange={onChange}
      />
      {!found && (
        <IncomingLossResponses
          reportId={report.id}
          version={version}
          onChange={onChange}
        />
      )}
      {found && (
        <section aria-label="Klaim masuk">
          <h2>Klaim masuk</h2>
          <button
            className="secondary"
            type="button"
            aria-expanded={showSecret}
            onClick={() => setShowSecret(!showSecret)}
          >
            {showSecret ? "Sembunyikan ciri terkunci" : "Lihat ciri terkunci"}
          </button>
          {showSecret && (
            <LoadState state={secret}>
              {(data) => <p className="preserve-text">{data.ciri}</p>}
            </LoadState>
          )}
          <p className="privacy-note">
            Kontak di halaman ini hanya dapat dilihat Anda sebagai penemu
            laporan terkait
          </p>
          <LoadState
            state={claims}
            emptyTitle="Belum ada yang mengklaim barang ini"
          >
            {(data) => (
              <>
                <div className="claim-list">
                  {data.data.map((entry) => (
                    <FinderClaimCard
                      key={entry.klaim.id}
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
      )}
      {deleting && (
        <ConfirmDialog
          title="Hapus laporan ini?"
          busy={busy}
          error={error}
          onCancel={() => setDeleting(false)}
          onSubmit={() => reportAction(true)}
          submitLabel="Ya, hapus laporan"
        >
          <p>
            {found
              ? "Laporan disembunyikan dari beranda dan pencarian. Klaim yang masih menunggu keputusan dibatalkan"
              : "Laporan disembunyikan dari beranda dan pencarian. Tanggapan yang masih menunggu keputusan dibatalkan"}
          </p>
        </ConfirmDialog>
      )}
      {finishing && (
        <ConfirmDialog
          title="Barang sudah ditemukan?"
          busy={busy}
          error={error}
          onCancel={() => setFinishing(false)}
          onSubmit={() => reportAction(false)}
          submitLabel="Tandai laporan selesai"
        >
          <p>Konfirmasi bahwa barang milik Anda sudah kembali</p>
        </ConfirmDialog>
      )}
    </>
  );
}

function FinderClaimCard({ entry, onChange }) {
  const { klaim: claim, nomorWhatsapp, instagram } = entry;
  const [choice, setChoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const pending = ["DIAJUKAN", "DALAM_PEMERIKSAAN"].includes(claim.status);
  const digits = nomorWhatsapp?.replace(/\D/g, "");
  const whatsapp = digits?.startsWith("0") ? `62${digits.slice(1)}` : digits;
  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await api.request(
        `/api/penemu/klaim/${claim.id}/${choice === "finish" ? "serahkan" : "keputusan"}`,
        {
          method: "POST",
          body:
            choice === "finish"
              ? { catatan: note }
              : { disetujui: choice === "accept", alasan: reason },
        },
      );
      setChoice(null);
      onChange();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article
      className="panel claim-card finder-claim"
      aria-label={`Klaim masuk #${claim.id}`}
    >
      <div className="card-heading">
        <div>
          <p className="eyebrow">KLAIM #{claim.id}</p>
          <h3>{claim.pengaju.nama}</h3>
        </div>
        <Badge status={claim.status} />
      </div>
      <p className="muted">Diajukan {dateText(claim.diajukanAt)}</p>
      <h4>Ciri spesifik dari pengaju</h4>
      <ul className="private-evidence">
        {claim.bukti.map((text, index) => (
          <li className="preserve-text" key={index}>
            {text}
          </li>
        ))}
      </ul>
      <div className="finder-contact">
        <h4>Kontak pribadi pengaju</h4>
        {nomorWhatsapp ? (
          <p>
            WhatsApp:{" "}
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {nomorWhatsapp}
            </a>
          </p>
        ) : (
          <p className="muted">Kontak belum tersedia pada klaim lama ini</p>
        )}
        {instagram && (
          <p>
            Instagram:{" "}
            <a
              href={`https://www.instagram.com/${encodeURIComponent(instagram)}/`}
              target="_blank"
              rel="noopener noreferrer"
            >
              @{instagram}
            </a>
          </p>
        )}
      </div>
      {claim.alasanKeputusan && (
        <p className="preserve-text">Catatan: {claim.alasanKeputusan}</p>
      )}
      <Notice error={error} />
      {pending && (
        <div className="form-actions">
          <button
            onClick={() => {
              setError(null);
              setReason("");
              setChoice("accept");
            }}
          >
            <span aria-hidden="true">✓ </span>Terima klaim
          </button>
          <button
            className="danger-button"
            onClick={() => {
              setError(null);
              setReason("");
              setChoice("reject");
            }}
          >
            <span aria-hidden="true">✕ </span>Tolak klaim
          </button>
        </div>
      )}
      {claim.status === "DISETUJUI" && (
        <div className="subtle-box">
          <p>
            Klaim diterima — hubungi pemilik dan periksa barang saat serah
            terima
          </p>
          <button
            onClick={() => {
              setError(null);
              setChoice("finish");
            }}
          >
            Barang sudah diserahkan
          </button>
        </div>
      )}
      {claim.status === "SELESAI" && (
        <p className="privacy-note">
          ✓ Barang sudah dikembalikan — laporan selesai
        </p>
      )}
      {choice && (
        <ConfirmDialog
          title={
            choice === "finish"
              ? "Selesaikan pengembalian barang"
              : choice === "accept"
                ? "Terima klaim ini?"
                : "Tolak klaim ini?"
          }
          busy={busy}
          error={error}
          onCancel={() => setChoice(null)}
          onSubmit={submit}
          submitLabel={
            choice === "finish"
              ? "Tandai laporan selesai"
              : choice === "accept"
                ? "Konfirmasi terima"
                : "Konfirmasi tolak"
          }
        >
          <p>
            {choice === "finish"
              ? `Pastikan barang sudah diterima oleh ${claim.pengaju.nama}. Setelah dikonfirmasi, laporan otomatis hilang dari beranda dan pencarian`
              : choice === "accept"
                ? "Hanya satu klaim yang dapat diterima — pastikan cirinya sesuai dengan barang yang Anda temukan"
                : "Jelaskan ciri yang tidak cocok agar pengaju memahami keputusan Anda"}
          </p>
          {choice === "finish" ? (
            <>
              <Field label="Catatan serah terima (opsional)">
                <textarea
                  rows="3"
                  maxLength="2000"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={busy}
                />
              </Field>
              <label className="check-label">
                <input type="checkbox" required disabled={busy} />
                Barang sudah saya serahkan kepada pemilik
              </label>
            </>
          ) : (
            <Field
              label={
                choice === "reject"
                  ? "Alasan penolakan"
                  : "Catatan pemeriksaan (opsional)"
              }
            >
              <textarea
                rows="3"
                required={choice === "reject"}
                maxLength="2000"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={busy}
              />
            </Field>
          )}
        </ConfirmDialog>
      )}
    </article>
  );
}

function ConfirmDialog({
  title,
  children,
  busy,
  error,
  onCancel,
  onSubmit,
  submitLabel,
}) {
  const dialog = useRef(null);
  const cancelButton = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    element.showModal();
    cancelButton.current.focus();
    return () => {
      element.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);
  return (
    <dialog
      className="confirmation-dialog"
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <h2>{title}</h2>
        {children}
        <Notice error={error} />
        <div className="form-actions">
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={onCancel}
            ref={cancelButton}
          >
            Batal
          </button>
          <button disabled={busy}>{busy ? "Menyimpan…" : submitLabel}</button>
        </div>
      </form>
    </dialog>
  );
}
