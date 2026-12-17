import React, { useState } from "react";
import {
  Badge,
  Empty,
  FilterTabs,
  LoadState,
  PageTitle,
  Pagination,
  dateText,
  useCollection,
} from "../ui.jsx";
import { ClaimCard } from "./Workflow.jsx";
import { LossResponseHistory } from "./LossResponses.jsx";

const claimOutcomes = {
  SELESAI: "Diterima",
  DITOLAK: "Ditolak",
  DIBATALKAN: "Dibatalkan",
};
const reportKinds = { KEHILANGAN: "Kehilangan", PENEMUAN: "Temuan" };

export function UserHistoryPage({ reports = false }) {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const state = useCollection(
    reports ? "/api/akun/laporan/riwayat" : "/api/klaim",
  );
  const items = (state.data ?? []).filter((item) =>
    reports
      ? !filter || item.jenis === filter
      : claimOutcomes[item.status] && (!filter || item.status === filter),
  );
  const size = 6;
  const current = { page, size, totalElements: items.length };
  return (
    <section>
      <PageTitle
        eyebrow="AKUN / RIWAYAT"
        title={reports ? "Riwayat laporan" : "Riwayat klaim"}
      >
        {reports
          ? "Laporan kehilangan dan temuan disimpan 7 hari setelah ditutup"
          : "Klaim ditolak atau dibatalkan disimpan 7 hari setelah keputusan. Klaim diterima disimpan 7 hari setelah barang diserahkan"}
      </PageTitle>
      <nav className="history-nav" aria-label="Jenis riwayat">
        <a href="#/riwayat" aria-current={reports ? undefined : "page"}>
          Riwayat klaim
        </a>
        <a href="#/riwayat/laporan" aria-current={reports ? "page" : undefined}>
          Riwayat laporan
        </a>
      </nav>
      <FilterTabs
        label={reports ? "Jenis laporan" : "Hasil klaim"}
        values={[
          ["", "Semua"],
          ...Object.entries(reports ? reportKinds : claimOutcomes),
        ]}
        selected={filter}
        onSelect={(value) => {
          setFilter(value);
          setPage(0);
        }}
      />
      <LoadState
        state={state}
        emptyTitle={
          reports ? "Belum ada riwayat laporan" : "Belum ada riwayat klaim"
        }
      >
        {() =>
          items.length ? (
            <>
              <div className="claim-list">
                {items
                  .slice(page * size, (page + 1) * size)
                  .map((item) =>
                    reports ? (
                      <ReportHistoryCard key={item.id} report={item} />
                    ) : (
                      <ClaimCard
                        key={item.id}
                        claim={item}
                        outcome={claimOutcomes[item.status]}
                      />
                    ),
                  )}
              </div>
              <Pagination data={current} onPage={setPage} />
            </>
          ) : (
            <Empty
              title={
                filter
                  ? "Belum ada riwayat di pilihan ini"
                  : reports
                    ? "Belum ada riwayat laporan"
                    : "Belum ada riwayat klaim"
              }
            />
          )
        }
      </LoadState>
      {reports && <LossResponseHistory />}
    </section>
  );
}

function ReportHistoryCard({ report }) {
  const finished = report.status === "SELESAI";
  return (
    <article
      className="panel history-report"
      aria-label={`Laporan #${report.id}`}
    >
      <div className="section-heading">
        <div>
          <p className="muted">{reportKinds[report.jenis]}</p>
          <h2>{report.namaBarang}</h2>
        </div>
        <Badge
          status={finished ? "SELESAI" : "DIBATALKAN"}
          label={finished ? "Selesai" : "Ditutup"}
        />
      </div>
      <p>
        {report.area}, {report.kampus}
      </p>
      <p className="muted">Ditutup {dateText(report.ditutupAt)}</p>
      {!report.diarsipkan && (
        <a className="text-link" href={`#/laporan/${report.id}/kelola`}>
          Lihat catatan laporan
        </a>
      )}
    </article>
  );
}
