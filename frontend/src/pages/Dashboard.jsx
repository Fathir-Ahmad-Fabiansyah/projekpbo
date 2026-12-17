import React, { useState } from "react";
import {
  useLoad,
  useCollection,
  LoadState,
  Notice,
  Empty,
  PageTitle,
  Badge,
  Metrics,
  FilterTabs,
  Pagination,
  Field,
  dateText,
  labels,
} from "../ui.jsx";
import { ClaimCard, DepositCard } from "./Workflow.jsx";
import { StaffUsers } from "./StaffUsers.jsx";

function pageOf(items, page, size = 6) {
  return {
    data: items.slice(page * size, (page + 1) * size),
    page,
    size,
    totalElements: items.length,
  };
}

export function MyReportsPage() {
  const state = useCollection("/api/akun/laporan");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(0);
  const items = state.data;
  const filtered = items?.filter((item) => !kind || item.jenis === kind) || [];
  const current = pageOf(filtered, page);
  const count = (status) =>
    items?.filter((item) => item.status === status).length;
  const pending =
    items?.filter((item) => item.status === "MENUNGGU_PENITIPAN") || [];
  return (
    <>
      <PageTitle
        eyebrow="RUANG PRIBADI / LAPORAN SAYA"
        title="Setiap laporan, satu langkah peduli."
        action={
          <a className="button" href="#/laporan/baru">
            + Buat Laporan
          </a>
        }
      >
        Pantau laporan kehilangan dan penemuan yang Anda kirimkan di lingkungan
        UPNVJ.
      </PageTitle>
      <p className="field-note">
        <a href="#/masuk">Pengaturan akun dan hubungkan Google</a>
      </p>
      <Metrics
        items={[
          {
            label: "Total laporan",
            value: items?.length,
            help: "Semua laporan Anda",
          },
          {
            label: "Laporan aktif",
            value: count("AKTIF"),
            help: "Masih dalam pencarian",
          },
          {
            label: "Temuan tersedia",
            value: count("TERSEDIA"),
            help: "Buka klaim masuk untuk memeriksa pengaju",
          },
          {
            label: "Selesai",
            value: count("SELESAI"),
            help: "Laporan telah ditutup",
          },
        ]}
      />
      <section className="panel table-panel">
        <h2>Riwayat laporan</h2>
        <FilterTabs
          label="Jenis laporan saya"
          values={[
            ["", "Semua laporan"],
            ["KEHILANGAN", "Kehilangan"],
            ["PENEMUAN", "Penemuan"],
          ]}
          selected={kind}
          onSelect={(value) => {
            setKind(value);
            setPage(0);
          }}
        />
        <LoadState state={state} emptyTitle="Anda belum membuat laporan">
          {() =>
            filtered.length ? (
              <>
                <div className="table-scroll">
                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>Barang / nomor laporan</th>
                        <th>Tipe</th>
                        <th>Waktu kejadian</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {current.data.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <a
                              href={
                                item.jenis === "PENEMUAN" &&
                                item.status === "SELESAI"
                                  ? `#/laporan/${item.id}/kelola`
                                  : `#/laporan/${item.id}`
                              }
                            >
                              <strong>{item.namaBarang}</strong>
                              <small>
                                #{item.id} · {item.area}, {item.kampus}
                              </small>
                            </a>
                          </td>
                          <td data-label="Tipe">{labels[item.jenis]}</td>
                          <td data-label="Waktu kejadian">
                            {dateText(item.waktuKejadian)}
                          </td>
                          <td data-label="Status">
                            <Badge status={item.status} />
                          </td>
                          <td data-label="Aksi">
                            <a
                              className="button secondary"
                              href={`#/laporan/${item.id}/kelola`}
                            >
                              {item.jenis === "PENEMUAN"
                                ? "Lihat klaim masuk"
                                : "Kelola laporan"}
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination data={current} onPage={setPage} />
              </>
            ) : (
              <Empty title="Belum ada laporan pada tipe ini" />
            )
          }
        </LoadState>
      </section>
      {pending.length > 0 && (
        <aside className="report-callout">
          <div>
            <h2>Ada barang temuan yang belum dititipkan.</h2>
            <p>
              {pending[0].namaBarang}
              {pending.length > 1
                ? ` dan ${pending.length - 1} barang lainnya`
                : ""}{" "}
              menunggu penerimaan oleh petugas.
            </p>
          </div>
          <a className="button light" href="#/alur">
            Lihat Alur Penitipan
          </a>
        </aside>
      )}
    </>
  );
}

const statusCopy = {
  DIAJUKAN: [
    "Pengajuan Anda sudah tercatat.",
    "Penemu akan memeriksa ciri spesifik yang Anda kirimkan dan dapat menghubungi WhatsApp Anda",
  ],
  DALAM_PEMERIKSAAN: [
    "Kepemilikan Anda sedang diverifikasi.",
    "Petugas sedang membandingkan bukti dengan ciri privat dan barang fisik.",
  ],
  DISETUJUI: [
    "Klaim disetujui. Siapkan pengambilan.",
    "Tunggu penemu menghubungi WhatsApp Anda untuk mengatur serah terima — bawa bukti pendukung",
  ],
  SELESAI: [
    "Barang telah kembali kepada Anda.",
    "Penyerahan sudah dicatat. Rinciannya tersedia pada riwayat penyerahan.",
  ],
  DITOLAK: [
    "Pemeriksaan klaim telah selesai.",
    "Catatan penolakan tersimpan di klaim Anda.",
  ],
  DIBATALKAN: [
    "Pengajuan klaim dibatalkan.",
    "Riwayat dan alasan pembatalan tetap tercatat pada klaim Anda.",
  ],
};

function ClaimTimeline({ claim }) {
  const stage =
    {
      DIAJUKAN: 0,
      DALAM_PEMERIKSAAN: 1,
      DISETUJUI: 2,
      SELESAI: 3,
      DITOLAK: 1,
      DIBATALKAN: 0,
    }[claim.status] ?? 0;
  const final = ["DITOLAK", "DIBATALKAN"].includes(claim.status);
  return (
    <section className="panel timeline-panel">
      <h2>Perjalanan klaim Anda</h2>
      <ol className="claim-timeline">
        <li className="done">
          <span>01</span>
          <div>
            <strong>Pengajuan diterima</strong>
            <p>{dateText(claim.diajukanAt)} · Bukti tercatat secara privat.</p>
          </div>
        </li>
        <li className={stage >= 1 ? "current" : ""}>
          <span>02</span>
          <div>
            <strong>Pemeriksaan klaim</strong>
            <p>
              {final
                ? labels[claim.status] + ". Periksa catatan keputusan."
                : stage >= 2
                  ? "Pemeriksaan selesai dan klaim disetujui."
                  : stage === 1
                    ? `Sedang diperiksa oleh ${claim.petugas?.nama || "petugas"}.`
                    : "Menunggu penemu memeriksa ciri barang"}
            </p>
          </div>
        </li>
        <li className={stage >= 2 && !final ? "current" : ""}>
          <span>03</span>
          <div>
            <strong>Penyerahan barang</strong>
            <p>
              {claim.status === "SELESAI"
                ? "Barang telah diserahkan dan laporan ditutup."
                : final
                  ? "Tidak dilanjutkan melalui klaim ini."
                  : stage === 2
                    ? "Menunggu penemu mengonfirmasi barang sudah diserahkan"
                    : "Dilakukan setelah klaim disetujui."}
            </p>
          </div>
        </li>
      </ol>
      {claim.temuan.status !== "SELESAI" && (
        <a className="text-link" href={`#/laporan/${claim.temuan.id}`}>
          Lihat Detail Barang
        </a>
      )}
    </section>
  );
}

export function ActivityPage() {
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const state = useCollection("/api/klaim", version);
  const filtered =
    state.data?.filter((claim) =>
      status === "arsip"
        ? Boolean(claim.diakhiriAt)
        : !claim.diakhiriAt && (!status || claim.status === status),
    ) || [];
  const pageSize = 4;
  const visiblePage = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / pageSize) - 1),
  );
  const current = pageOf(filtered, visiblePage, pageSize);
  return (
    <>
      <PageTitle
        eyebrow="RUANG PRIBADI / KLAIM SAYA"
        title="Ikuti perjalanan barang Anda."
      >
        Pantau pemeriksaan bukti, baca keputusan, dan persiapkan penyerahan
        barang.
      </PageTitle>
      <div className="section-heading">
        <FilterTabs
          label="Status klaim saya"
          values={[
            ["", "Daftar klaim"],
            ["DIAJUKAN", "Diajukan"],
            ["DALAM_PEMERIKSAAN", "Diperiksa"],
            ["DISETUJUI", "Disetujui"],
            ["SELESAI", "Selesai"],
            ["arsip", "Diarsipkan"],
          ]}
          selected={status}
          onSelect={(value) => {
            setStatus(value);
            setPage(0);
          }}
        />
        <a className="text-link" href="#/riwayat">
          Riwayat penyerahan
        </a>
      </div>
      <LoadState state={state} emptyTitle="Anda belum memiliki klaim">
        {() =>
          filtered.length ? (
            <div className="claim-records">
              {current.data.map((claim) => (
                <section key={claim.id}>
                  <header className="claim-banner">
                    <Badge status={claim.status} />
                    <h2>{statusCopy[claim.status]?.[0]}</h2>
                    <p>
                      Klaim #{claim.id} · Laporan #{claim.temuan.id} ·{" "}
                      {dateText(claim.diajukanAt)}
                    </p>
                  </header>
                  <div className="claim-record-grid">
                    <ClaimTimeline claim={claim} />
                    <ClaimCard
                      claim={claim}
                      onChange={() => setVersion((value) => value + 1)}
                    />
                  </div>
                </section>
              ))}
              <Pagination data={current} onPage={setPage} />
            </div>
          ) : (
            <Empty title="Tidak ada klaim pada status ini" />
          )
        }
      </LoadState>
      {state.error && (
        <button
          className="secondary"
          onClick={() => setVersion((value) => value + 1)}
        >
          Coba lagi
        </button>
      )}
      <aside className="report-callout">
        <div>
          <h2>Bukti Anda tersimpan secara privat.</h2>
          <p>
            Bukti dapat dibaca pengaju, penemu laporan terkait, dan petugas —
            kontak hanya dibuka kepada penemu{" "}
            {filtered[0] && statusCopy[filtered[0].status]?.[1]}
          </p>
        </div>
        <a className="button light" href="#/temuan">
          Jelajahi Barang Lain
        </a>
      </aside>
    </>
  );
}

export function StaffPage() {
  const [tab, setTab] = useState("klaim");
  const [depositStatus, setDepositStatus] = useState("TERSEDIA");
  const [claimStatus, setClaimStatus] = useState("");
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const status = tab === "penitipan" ? depositStatus : claimStatus;
  const viewingUsers = tab === "pengguna";
  const state = useLoad(
    viewingUsers
      ? null
      : `/api/petugas/${tab === "penitipan" ? "laporan" : "klaim"}?size=8&page=${page}${status ? `&status=${status}` : ""}`,
    version,
  );
  const submitted = useLoad(
    viewingUsers ? null : "/api/petugas/klaim?status=DIAJUKAN&size=1",
    version,
  );
  const checking = useLoad(
    viewingUsers ? null : "/api/petugas/klaim?status=DALAM_PEMERIKSAAN&size=1",
    version,
  );
  const approved = useLoad(
    viewingUsers ? null : "/api/petugas/klaim?status=DISETUJUI&size=1",
    version,
  );
  const available = useLoad(
    viewingUsers ? null : "/api/petugas/laporan?status=TERSEDIA&size=1",
    version,
  );
  const awaiting = useLoad(
    viewingUsers
      ? null
      : "/api/petugas/laporan?status=MENUNGGU_PENYERAHAN&size=1",
    version,
  );
  const handed = useLoad(
    viewingUsers ? null : "/api/penyerahan?size=1",
    version,
  );
  const statuses =
    tab === "penitipan"
      ? ["MENUNGGU_PENITIPAN", "TERSEDIA", "MENUNGGU_PENYERAHAN", "SELESAI"]
      : [
          "DIAJUKAN",
          "DALAM_PEMERIKSAAN",
          "DISETUJUI",
          "DITOLAK",
          "DIBATALKAN",
          "SELESAI",
        ];
  const total = (result) => result.data?.totalElements;
  const sum = (a, b) =>
    total(a) != null && total(b) != null ? total(a) + total(b) : null;
  const summaryError = [
    submitted,
    checking,
    approved,
    available,
    awaiting,
    handed,
  ].find((result) => result.error)?.error;
  const refresh = () => setVersion((value) => value + 1);
  return (
    <>
      <PageTitle
        eyebrow="PORTAL PETUGAS / PONDOK LABU & LIMO"
        title="Pusat kendali layanan Foundly."
      >
        {viewingUsers
          ? "Lihat akun yang terdaftar, status aktif, dan keterhubungan Google."
          : "Periksa bukti secara privat. Pastikan setiap barang kembali kepada pemilik yang sah."}
      </PageTitle>
      {!viewingUsers && (
        <Metrics
          items={[
            { label: "Menunggu verifikasi", value: sum(submitted, checking) },
            { label: "Siap diserahkan", value: total(approved) },
            {
              label: "Barang dalam penitipan",
              value: sum(available, awaiting),
            },
            { label: "Penyerahan tercatat", value: total(handed) },
          ]}
        />
      )}
      {!viewingUsers && <Notice error={summaryError} />}
      <div className="staff-toolbar">
        <FilterTabs
          label="Proses petugas"
          values={[
            ["klaim", "Pemeriksaan klaim"],
            ["penitipan", "Penitipan barang"],
            ["pengguna", "Pengguna"],
          ]}
          selected={tab}
          onSelect={(value) => {
            setTab(value);
            setPage(0);
            setSelectedId(null);
          }}
        />
        {!viewingUsers && (
          <Field label="Filter status">
            <select
              value={status}
              onChange={(event) => {
                (tab === "penitipan" ? setDepositStatus : setClaimStatus)(
                  event.target.value,
                );
                setPage(0);
                setSelectedId(null);
              }}
            >
              <option value="">Semua status</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {labels[value]}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
      {viewingUsers ? (
        <StaffUsers />
      ) : (
        <LoadState state={state} emptyTitle="Tidak ada antrean pada status ini">
          {(data) => {
            const selected =
              data.data.find(
                (item) =>
                  (tab === "penitipan" ? item.laporan.id : item.id) ===
                  selectedId,
              ) || data.data[0];
            return (
              <>
                <div className="staff-grid">
                  <div>
                    <section className="panel table-panel">
                      <h2>
                        {tab === "penitipan"
                          ? "Antrean penitipan"
                          : "Antrean klaim"}
                      </h2>
                      <p className="muted">
                        Pilih satu {tab === "penitipan" ? "laporan" : "klaim"}{" "}
                        untuk diproses. Urutan terbaru didaftarkan.
                      </p>
                      <div className="queue-list">
                        <div className="queue-head">
                          <span>
                            {tab === "penitipan"
                              ? "LAPORAN / BARANG"
                              : "KLAIM / BARANG"}
                          </span>
                          <span>STATUS</span>
                        </div>
                        {data.data.map((item) => {
                          const report =
                            tab === "penitipan" ? item.laporan : item.temuan;
                          const id = tab === "penitipan" ? report.id : item.id;
                          return (
                            <button
                              type="button"
                              key={id}
                              className={`queue-row ${id === (tab === "penitipan" ? selected.laporan.id : selected.id) ? "selected" : ""}`}
                              aria-pressed={
                                id ===
                                (tab === "penitipan"
                                  ? selected.laporan.id
                                  : selected.id)
                              }
                              onClick={() => setSelectedId(id)}
                            >
                              <span>
                                <strong>#{id}</strong>
                                <span>{report.namaBarang}</span>
                                <small>
                                  {dateText(
                                    tab === "penitipan"
                                      ? report.waktuKejadian
                                      : item.diajukanAt,
                                  )}
                                </small>
                              </span>
                              <Badge
                                status={
                                  tab === "penitipan"
                                    ? report.status
                                    : item.status
                                }
                              />
                            </button>
                          );
                        })}
                      </div>
                      <Pagination
                        data={data}
                        onPage={(value) => {
                          setPage(value);
                          setSelectedId(null);
                        }}
                      />
                    </section>
                    <aside className="handover-protocol">
                      <h2>Sebelum penyerahan fisik</h2>
                      <ol>
                        <li>Cocokkan identitas asli dan bukti kepemilikan.</li>
                        <li>
                          Pastikan barang dan penerima sesuai klaim yang
                          disetujui.
                        </li>
                        <li>
                          Catat penyerahan untuk menutup laporan dan klaim
                          terkait.
                        </li>
                      </ol>
                      <a className="text-link" href="#/riwayat">
                        Buka riwayat penyerahan
                      </a>
                    </aside>
                  </div>
                  <div className="review-pane">
                    {tab === "penitipan" ? (
                      <DepositCard
                        key={selected.laporan.id}
                        data={selected}
                        onChange={refresh}
                      />
                    ) : (
                      <ClaimCard
                        key={selected.id}
                        claim={selected}
                        staff
                        onChange={refresh}
                      />
                    )}
                  </div>
                </div>
              </>
            );
          }}
        </LoadState>
      )}
      {!viewingUsers && (state.error || summaryError) && (
        <button className="secondary" onClick={refresh}>
          Coba lagi
        </button>
      )}
    </>
  );
}
