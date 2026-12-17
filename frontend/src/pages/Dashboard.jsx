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
  const items = state.data?.filter(
    (item) => !["SELESAI", "DIBATALKAN"].includes(item.status),
  );
  const filtered = items?.filter((item) => !kind || item.jenis === kind) || [];
  const current = pageOf(filtered, page);
  const count = (status) =>
    items?.filter((item) => item.status === status).length;
  return (
    <>
      <PageTitle
        eyebrow="RUANG PRIBADI / LAPORAN SAYA"
        title="Laporan saya"
        action={
          <a className="button" href="#/laporan/baru">
            + Buat Laporan
          </a>
        }
      >
        Lihat laporan kehilangan dan temuan yang masih berjalan
      </PageTitle>
      <p className="field-note">
        <a href="#/masuk">Pengaturan akun dan hubungkan Google</a>
      </p>
      <Metrics
        items={[
          {
            label: "Laporan berjalan",
            value: items?.length,
            help: "Kehilangan dan temuan",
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
            label: "Menunggu penyerahan",
            value: count("MENUNGGU_PENYERAHAN"),
            help: "Klaim sudah diterima",
          },
        ]}
      />
      <section className="panel table-panel">
        <div className="section-heading">
          <h2>Laporan aktif</h2>
          <a className="text-link" href="#/riwayat/laporan">
            Riwayat laporan
          </a>
        </div>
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
        <LoadState state={state} emptyTitle="Belum ada laporan aktif">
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
    </>
  );
}

const activeClaimPhases = {
  DIAJUKAN: ["Diajukan", "Bukti sudah dikirim. Tunggu penemu mulai memeriksa."],
  DALAM_PEMERIKSAAN: [
    "Sedang diperiksa",
    "Penemu atau petugas sedang memeriksa ciri barang.",
  ],
  DISETUJUI: [
    "Menunggu penyerahan",
    "Klaim diterima. Lihat kontak dan foto penemu untuk mengatur serah terima.",
  ],
};

export function ActivityPage({ refreshVersion = 0 }) {
  const [version, setVersion] = useState(0);
  const [phase, setPhase] = useState("");
  const [page, setPage] = useState(0);
  const state = useCollection("/api/klaim", `${version}:${refreshVersion}`);
  const claims = (state.data ?? []).filter(
    (claim) =>
      activeClaimPhases[claim.status] && (!phase || claim.status === phase),
  );
  const current = pageOf(claims, page, 4);
  return (
    <>
      <PageTitle eyebrow="AKUN" title="Klaim saya">
        Pantau klaim barang yang masih diproses
      </PageTitle>
      <div className="section-heading">
        <FilterTabs
          label="Fase klaim"
          values={[
            ["", "Semua aktif"],
            ...Object.entries(activeClaimPhases).map(([key, [label]]) => [
              key,
              label,
            ]),
          ]}
          selected={phase}
          onSelect={(value) => {
            setPhase(value);
            setPage(0);
          }}
        />
        <a className="text-link" href="#/riwayat">
          Riwayat klaim
        </a>
      </div>
      <LoadState state={state} emptyTitle="Belum ada klaim aktif">
        {() =>
          claims.length ? (
            <div className="claim-records">
              {current.data.map((claim) => (
                <section key={claim.id}>
                  <div className="claim-banner">
                    <h2>{activeClaimPhases[claim.status][0]}</h2>
                    <p>{activeClaimPhases[claim.status][1]}</p>
                  </div>
                  <ClaimCard
                    claim={claim}
                    onChange={() => {
                      setPage(0);
                      setVersion((value) => value + 1);
                    }}
                  />
                </section>
              ))}
              <Pagination data={current} onPage={setPage} />
            </div>
          ) : (
            <Empty
              title={
                phase ? "Belum ada klaim di fase ini" : "Belum ada klaim aktif"
              }
            >
              {phase
                ? null
                : "Klaim yang ditolak atau sudah selesai ada di riwayat"}
            </Empty>
          )
        }
      </LoadState>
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
                      <a className="text-link" href="#/petugas/penyerahan">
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
