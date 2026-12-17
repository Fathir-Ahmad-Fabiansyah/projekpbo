import React, { useState } from "react";
import { api } from "../api/index.js";
import { PhotoPicker, ReportPhoto } from "../ReportPhoto.jsx";
import { IncomingLossResponses } from "./LossResponses.jsx";
import {
  useLoad,
  useAuth,
  LoadState,
  Notice,
  ConfirmDialog,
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
      <PhotoPicker
        value={photo}
        onChange={setPhoto}
        disabled={busy}
        help={
          report.jenis === "PENEMUAN"
            ? "JPEG atau PNG maksimal 10 MB. Foto privat, hanya pengaju yang klaimnya diterima yang dapat melihat foto ini"
            : undefined
        }
      />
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const found = report.jenis === "PENEMUAN";
  const closed = ["SELESAI", "DIBATALKAN"].includes(report.status);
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
        setFlash(
          "Barang sudah ditemukan. Laporan disembunyikan dari beranda dan pencarian",
        );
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
        {closed
          ? "Laporan sudah ditutup dan disimpan di Riwayat laporan"
          : found
            ? "Periksa deskripsi dan foto bukti, lalu terima atau tolak klaim yang masuk"
            : "Kelola laporan kehilangan Anda"}
      </PageTitle>
      <div className="panel report-management-bar">
        <div>
          <Badge status={report.status} />
          <p>
            {report.area}, {report.kampus}
          </p>
        </div>
        <div className="form-actions">
          {!closed && (
            <a className="button secondary" href={`#/laporan/${report.id}`}>
              Lihat laporan publik
            </a>
          )}
          {!found && report.status === "AKTIF" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => reportAction(false)}
            >
              {busy && !deleting ? "Menutup laporan" : "Barang sudah ditemukan"}
            </button>
          )}
          <button
            className="danger-button"
            disabled={busy || report.status === "MENUNGGU_PENYERAHAN"}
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
      {found && !closed && <ManageContact report={report} />}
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
            Laporan akan hilang dari beranda dan pencarian — klaim yang belum
            diputuskan akan dibatalkan, sedangkan riwayat tetap tersimpan
          </p>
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
      {claim.fotoBuktiUrl && (
        <ReportPhoto
          item={{
            namaBarang: `bukti ${claim.pengaju.nama}`,
            fotoUrl: claim.fotoBuktiUrl,
          }}
        />
      )}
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

function ManageContact({ report }) {
  const state = useLoad(`/api/penemu/laporan/${report.id}/kontak`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { setFlash } = useAuth();
  async function save(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      await api.request(`/api/penemu/laporan/${report.id}/kontak`, {
        method: "PUT",
        body,
      });
      setFlash("Kontak pribadi disimpan");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel photo-management">
      <h2>Kontak pribadi penemu</h2>
      <p>
        Hanya pengaju yang klaimnya diterima yang dapat melihat kontak ini.
        Lengkapi kontak untuk laporan lama.
      </p>
      <LoadState state={state}>
        {(data) => (
          <form onSubmit={save}>
            <fieldset disabled={busy} className="contact-editor">
              <Field label="Nomor WhatsApp">
                <input
                  name="nomorWhatsapp"
                  type="tel"
                  required
                  maxLength={40}
                  defaultValue={data.nomorWhatsapp || ""}
                />
              </Field>
              <Field label="Instagram (opsional)">
                <input
                  name="instagram"
                  maxLength={31}
                  defaultValue={data.instagram || ""}
                />
              </Field>
            </fieldset>
            <Notice error={error} />
            <button disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan kontak"}
            </button>
          </form>
        )}
      </LoadState>
    </section>
  );
}
