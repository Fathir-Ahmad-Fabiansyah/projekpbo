import React, { useState } from "react";
import {
  useAuth,
  useLoad,
  navigate,
  LoadState,
  FilterTabs,
  Icon,
  reportCategories,
} from "../ui.jsx";
import { ReportBoards, ReportCard } from "./Reports.jsx";

export function HomePage() {
  const { user } = useAuth();
  const [kind, setKind] = useState("");
  const [version, setVersion] = useState(0);
  const latest = useLoad(
    `/api/laporan?size=3&page=0${kind ? `&jenis=${kind}` : ""}`,
    version,
  );
  function search(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget))
      if (value.trim()) params.set(key, value.trim());
    navigate(`/laporan?${params}`);
  }
  const actionHref = (destination) =>
    user
      ? `#${destination}`
      : `#/masuk?next=${encodeURIComponent(destination)}`;
  return (
    <>
      <section className="landing-hero" aria-labelledby="home-title">
        <div className="landing-copy">
          <p className="eyebrow">BARANG HILANG &amp; TEMUAN DI UPNVJ</p>
          <h1 id="home-title">
            Yang hilang,
            <br />
            <span>kita cari kembali</span>
          </h1>
          <p>
            Cari barangmu yang tertinggal atau bantu kembalikan barang yang kamu
            temukan di kampus
          </p>
        </div>
        <div className="landing-intents">
          <a className="landing-intent" href={actionHref("/temuan")}>
            <span className="landing-intent-icon">
              <Icon name="search" />
            </span>
            <div className="landing-intent-copy">
              <h2>Aku kehilangan barang</h2>
              <p>Cek laporan temuan, siapa tahu barangmu sudah ditemukan</p>
              <span className="landing-intent-action">
                {user ? "Lihat temuan" : "Masuk"}
                <Icon name="arrow" />
              </span>
            </div>
          </a>
          <a
            className="landing-intent"
            href={actionHref("/laporan/baru?jenis=PENEMUAN")}
          >
            <span className="landing-intent-icon">
              <Icon name="bag" />
            </span>
            <div className="landing-intent-copy">
              <h2>Aku menemukan barang</h2>
              <p>
                Buat laporan, periksa klaim masuk, dan bantu barangnya kembali
              </p>
              <span className="landing-intent-action">
                {user ? "Buat laporan" : "Masuk"}
                <Icon name="arrow" />
              </span>
            </div>
          </a>
        </div>
      </section>
      <form
        className="landing-search"
        aria-label="Pencarian beranda"
        onSubmit={search}
      >
        <div>
          <label htmlFor="home-search">Barang apa yang kamu cari?</label>
          <input
            id="home-search"
            name="kataKunci"
            placeholder="Misalnya KTM atau earphone"
            maxLength="120"
          />
        </div>
        <div>
          <label htmlFor="home-campus">Lokasi kampus</label>
          <select id="home-campus" name="kampus">
            <option value="">Semua kampus</option>
            <option>Pondok Labu</option>
            <option>Limo</option>
          </select>
        </div>
        <button type="submit">
          <Icon name="search" />
          Cari barang
        </button>
      </form>
      <ReportBoards />
      <div className="landing-categories">
        <span>Cari berdasarkan kategori</span>
        {reportCategories.map(({ value: category, icon, label }) => (
          <a key={category} href={`#/laporan?kategori=${category}`}>
            <Icon name={icon} />
            {label}
          </a>
        ))}
      </div>
      <section className="landing-latest" aria-labelledby="latest-title">
        <div className="landing-heading">
          <div>
            <h2 id="latest-title">Kabar barang di kampus</h2>
            <p>Laporan kehilangan dan temuan, di satu tempat</p>
          </div>
          <a className="text-link" href="#/laporan">
            Lihat semua laporan <Icon name="arrow" />
          </a>
        </div>
        <FilterTabs
          label="Jenis laporan terbaru"
          values={[
            ["", "Semua laporan"],
            ["PENEMUAN", "Ditemukan"],
            ["KEHILANGAN", "Hilang"],
          ]}
          selected={kind}
          onSelect={setKind}
        />
        <LoadState state={latest} emptyTitle="Belum ada laporan terbaru">
          {(data) => (
            <div className="report-grid home-grid">
              {data.data.map((item) => (
                <ReportCard item={item} key={item.id} />
              ))}
            </div>
          )}
        </LoadState>
        {latest.error && (
          <button
            className="secondary"
            onClick={() => setVersion((v) => v + 1)}
          >
            Coba muat laporan lagi
          </button>
        )}
      </section>
      <section className="landing-invite">
        <div>
          <h2>Belum ketemu barangmu?</h2>
          <p>Buat laporan kehilangan supaya warga kampus bisa ikut membantu</p>
        </div>
        <a className="button secondary" href="#/laporan/baru?jenis=KEHILANGAN">
          Laporkan kehilangan <Icon name="arrow" />
        </a>
      </section>
    </>
  );
}
