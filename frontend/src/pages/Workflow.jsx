import React, { useState } from "react";
import { api } from "../api/index.js";
import { ReportPhoto } from "../ReportPhoto.jsx";
import {
  useAuth,
  useLoad,
  LoadState,
  Notice,
  Field,
  PageTitle,
  Badge,
  Pagination,
  dateText,
  labels,
  Icon,
} from "../ui.jsx";

function PrivateReport({ reportId }) {
  const state = useLoad(`/api/petugas/laporan/${reportId}`);
  return (
    <LoadState state={state}>
      {(data) => (
        <div className="private-box">
          <h4>Ciri privat laporan temuan</h4>
          <p className="preserve-text">{data.ciriPrivat}</p>
          <small>
            Pelapor: {data.pelapor.nama} · {data.pelapor.email}
          </small>
          <p>Penitipan: {data.lokasiPenitipan || "Belum diterima"}</p>
        </div>
      )}
    </LoadState>
  );
}

export function ClaimCard({ claim, staff = false, onChange, outcome }) {
  const { user, setFlash } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [privateOpen, setPrivateOpen] = useState(false);
  const [decision, setDecision] = useState("true");
  async function action(path, body, success) {
    setBusy(true);
    setError(null);
    try {
      await api.request(path, {
        method: "POST",
        ...(body === undefined ? {} : { body }),
      });
      setFlash(success);
      onChange();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  const canReview =
    staff &&
    claim.status === "DALAM_PEMERIKSAAN" &&
    claim.petugas?.id === user?.id;
  const canWithdraw =
    !staff && ["DIAJUKAN", "DALAM_PEMERIKSAAN"].includes(claim.status);
  const canCancelApproved = staff && claim.status === "DISETUJUI";
  return (
    <article className="panel claim-card" aria-label={`Klaim #${claim.id}`}>
      <div className="section-heading">
        <div>
          <span className="category-label">KLAIM #{claim.id}</span>
          <h3>
            {claim.temuan.status === "SELESAI" ? (
              claim.temuan.namaBarang
            ) : (
              <a href={`#/laporan/${claim.temuan.id}`}>
                {claim.temuan.namaBarang}
              </a>
            )}
          </h3>
        </div>
        <Badge status={claim.status} label={outcome} />
      </div>
      <div className="claim-meta">
        <span>Diajukan {dateText(claim.diajukanAt)}</span>
        {staff && (
          <span>
            Pengaju: {claim.pengaju.nama} · {claim.pengaju.email}
          </span>
        )}
        {claim.petugas && <span>Pemeriksa: {claim.petugas.nama}</span>}
        {claim.laporanKehilanganId && (
          <a href={`#/laporan/${claim.laporanKehilanganId}`}>
            Laporan pendukung #{claim.laporanKehilanganId}
          </a>
        )}
      </div>
      <details className="evidence-details" open={staff}>
        <summary>Bukti kepemilikan · {claim.bukti.length} bukti privat</summary>
        <ol>
          {claim.bukti.map((b, i) => (
            <li key={i} className="preserve-text">
              {b}
            </li>
          ))}
        </ol>
        {claim.fotoBuktiUrl && (
          <ReportPhoto
            item={{ namaBarang: "bukti klaim", fotoUrl: claim.fotoBuktiUrl }}
          />
        )}
      </details>
      {!staff && claim.status === "DISETUJUI" && (
        <AcceptedFinder claim={claim} />
      )}
      {claim.alasanKeputusan && (
        <div className="subtle-box">
          <strong>Catatan keputusan</strong>
          <p className="preserve-text">{claim.alasanKeputusan}</p>
        </div>
      )}
      {staff && (
        <>
          <button
            type="button"
            className="text-button"
            onClick={() => setPrivateOpen((v) => !v)}
          >
            {privateOpen ? "Tutup ciri privat" : "Lihat ciri privat pembanding"}
          </button>
          {privateOpen && <PrivateReport reportId={claim.temuan.id} />}
        </>
      )}
      <Notice error={error} />
      {staff && claim.status === "DIAJUKAN" && (
        <button
          disabled={busy}
          onClick={() =>
            action(
              `/api/petugas/klaim/${claim.id}/periksa`,
              undefined,
              "Klaim diambil untuk diperiksa.",
            )
          }
        >
          {busy ? "Memproses…" : "Mulai pemeriksaan"}
        </button>
      )}
      {canReview && (
        <form
          className="action-form"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            action(
              `/api/petugas/klaim/${claim.id}/keputusan`,
              { disetujui: decision === "true", alasan: data.get("alasan") },
              decision === "true"
                ? "Klaim disetujui. Barang menunggu penyerahan."
                : "Klaim ditolak dengan alasan.",
            );
          }}
        >
          <Field label="Keputusan">
            <select
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
            >
              <option value="true">Setujui klaim</option>
              <option value="false">Tolak klaim</option>
            </select>
          </Field>
          <Field
            label="Alasan keputusan"
            help={
              decision === "false"
                ? "Alasan wajib saat menolak klaim."
                : "Tuliskan hasil pemeriksaan untuk memperjelas keputusan."
            }
          >
            <textarea
              name="alasan"
              required={decision === "false"}
              maxLength="2000"
              rows="2"
            />
          </Field>
          <button disabled={busy}>
            {busy ? "Menyimpan…" : "Simpan keputusan"}
          </button>
        </form>
      )}
      {staff && claim.status === "DALAM_PEMERIKSAAN" && !canReview && (
        <p className="muted">
          Sedang diperiksa petugas {claim.petugas?.nama}. Hanya pemeriksa
          tersebut dapat mengambil keputusan.
        </p>
      )}
      {canCancelApproved && (
        <>
          <form
            className="action-form handover-form"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              action(
                `/api/petugas/klaim/${claim.id}/serahkan`,
                { catatan: form.get("catatan") },
                "Penyerahan tercatat. Klaim dan laporan terkait sudah selesai.",
              );
            }}
          >
            <h4>Catat penyerahan barang</h4>
            <p className="muted">
              Penerima: {claim.pengaju.nama}. Pastikan identitas dan barang
              diperiksa saat bertemu.
            </p>
            <Field label="Catatan penyerahan">
              <textarea name="catatan" maxLength="2000" rows="2" />
            </Field>
            <label className="check-label">
              <input type="checkbox" required /> Identitas penerima dan barang
              telah diperiksa.
            </label>
            <button disabled={busy}>
              {busy ? "Mencatat…" : "Catat penyerahan"}
            </button>
          </form>
          <details className="cancel-details">
            <summary>Batalkan persetujuan sebelum penyerahan</summary>
            <CancelForm claim={claim} busy={busy} action={action} />
          </details>
        </>
      )}
      {canWithdraw && (
        <details className="cancel-details">
          <summary>Tarik klaim ini</summary>
          <CancelForm claim={claim} busy={busy} action={action} />
        </details>
      )}
    </article>
  );
}

function AcceptedFinder({ claim }) {
  const state = useLoad(`/api/klaim/${claim.id}/penemu`);
  return (
    <section className="finder-contact" aria-label="Kontak dan foto penemu">
      <h4>Klaimmu diterima</h4>
      <LoadState state={state}>
        {(data) => {
          const digits = data.nomorWhatsapp?.replace(/\D/g, "");
          const whatsapp = digits?.startsWith("0")
            ? `62${digits.slice(1)}`
            : digits;
          return (
            <>
              <p>Hubungi penemu untuk mengatur serah terima barang.</p>
              {whatsapp ? (
                <p>
                  <a
                    href={`https://wa.me/${whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Hubungi penemu lewat WhatsApp
                  </a>
                </p>
              ) : (
                <p>Penemu belum melengkapi kontak pada laporan lama ini.</p>
              )}
              {data.instagram && (
                <p>
                  <a
                    href={`https://www.instagram.com/${encodeURIComponent(data.instagram)}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Instagram penemu: @{data.instagram}
                  </a>
                </p>
              )}
              <ReportPhoto
                item={{
                  namaBarang: claim.temuan.namaBarang,
                  fotoUrl: data.fotoUrl,
                }}
              />
              {!data.fotoUrl && <p>Penemu belum menambahkan foto barang.</p>}
            </>
          );
        }}
      </LoadState>
    </section>
  );
}

function CancelForm({ claim, busy, action }) {
  return (
    <form
      className="action-form"
      onSubmit={(e) => {
        e.preventDefault();
        const reason = new FormData(e.currentTarget).get("alasan");
        action(
          `/api/klaim/${claim.id}/batal`,
          { alasan: reason },
          "Klaim dibatalkan.",
        );
      }}
    >
      <Field label="Alasan pembatalan">
        <textarea name="alasan" required maxLength="2000" rows="2" />
      </Field>
      <button className="danger" disabled={busy}>
        {busy ? "Memproses…" : "Batalkan klaim"}
      </button>
    </form>
  );
}

export function DepositCard({ data, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { setFlash } = useAuth();
  const report = data.laporan;
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api.request(`/api/petugas/laporan/${report.id}/terima`, {
        method: "POST",
        body,
      });
      setFlash("Penitipan diterima. Barang kini tersedia untuk diklaim.");
      onChange();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article
      className="panel deposit-card"
      aria-label={`Penitipan #${report.id}`}
    >
      <div className="section-heading">
        <div>
          <span className="category-label">LAPORAN #{report.id}</span>
          <h3>
            {report.status === "SELESAI" ? (
              report.namaBarang
            ) : (
              <a href={`#/laporan/${report.id}`}>{report.namaBarang}</a>
            )}
          </h3>
        </div>
        <Badge status={report.status} />
      </div>
      <p>
        {report.kampus} · {report.area}
      </p>
      <p className="muted">
        Pelapor: {data.pelapor.nama} · {data.pelapor.email}
      </p>
      <details>
        <summary>Ciri privat untuk pemeriksaan barang</summary>
        <p className="private-box preserve-text">{data.ciriPrivat}</p>
      </details>
      <Notice error={error} />
      {["MENUNGGU_PENITIPAN", "TERSEDIA"].includes(report.status) &&
      !data.penerimaPenitipan ? (
        <form onSubmit={submit} className="action-form">
          <Field
            label="Lokasi penitipan"
            help="Catat unit, ruang, atau lemari tempat barang disimpan."
          >
            <input
              name="lokasiPenitipan"
              required
              maxLength="500"
              placeholder="Contoh: ruang petugas, lemari A"
            />
          </Field>
          <button disabled={busy}>
            {busy ? "Menyimpan…" : "Terima penitipan"}
          </button>
        </form>
      ) : (
        <p className="subtle-box">
          Disimpan di {data.lokasiPenitipan || "Lokasi belum tercatat"} ·
          diterima {dateText(data.diterimaAt)}
        </p>
      )}
    </article>
  );
}

export function HistoryPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const state = useLoad(`/api/penyerahan?page=${page}&size=10`, version);
  return (
    <>
      <PageTitle
        eyebrow="KEMBALI KE TANGAN YANG TEPAT"
        title="Riwayat penyerahan"
      >
        {user.peran === "PETUGAS"
          ? "Catatan pengembalian barang yang telah diselesaikan petugas."
          : "Catatan barang yang Anda kembalikan atau terima"}
      </PageTitle>
      <LoadState state={state} emptyTitle="Belum ada penyerahan tercatat">
        {(data) => (
          <>
            <div className="claim-list">
              {data.data.map((item) => (
                <article className="panel history-card" key={item.id}>
                  <div className="history-icon">
                    <Icon name="shield" />
                  </div>
                  <div>
                    <span className="category-label">
                      PENYERAHAN #{item.id} · KLAIM #{item.klaimId}
                    </span>
                    <h3>{item.namaBarang}</h3>
                    <p>
                      Diserahkan kepada <strong>{item.penerima.nama}</strong>
                    </p>
                    <p className="muted">
                      {dateText(item.waktuPenyerahan)} · Dicatat oleh{" "}
                      {item.petugas.nama}
                    </p>
                    {item.catatan && (
                      <p className="preserve-text">{item.catatan}</p>
                    )}
                  </div>
                  <Badge status="SELESAI" />
                </article>
              ))}
            </div>
            <Pagination data={data} onPage={setPage} />
          </>
        )}
      </LoadState>
      {state.error && (
        <button className="secondary" onClick={() => setVersion((v) => v + 1)}>
          Coba lagi
        </button>
      )}
    </>
  );
}
