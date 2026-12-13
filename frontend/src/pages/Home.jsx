import React, { useState } from "react";
import {
  useLoad,
  navigate,
  LoadState,
  FilterTabs,
  Icon,
  PageTitle,
} from "../ui.jsx";
import { ReportCard } from "./Reports.jsx";

export function HomePage() {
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
          <a className="landing-intent" href="#/temuan">
            <span className="landing-intent-icon">
              <Icon name="search" />
            </span>
            <div>
              <h2>Aku kehilangan barang</h2>
              <p>Cek laporan temuan, siapa tahu barangmu sudah ditemukan</p>
            </div>
            <Icon name="arrow" />
          </a>
          <a className="landing-intent" href="#/laporan/baru?jenis=PENEMUAN">
            <span className="landing-intent-icon">
              <Icon name="bag" />
            </span>
            <div>
              <h2>Aku menemukan barang</h2>
              <p>Buat laporan dan titipkan barangnya kepada petugas</p>
            </div>
            <Icon name="arrow" />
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
            placeholder="Misalnya kartu mahasiswa atau earphone"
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
      <div className="landing-categories">
        <span>Cari berdasarkan kategori</span>
        {[
          ["KARTU_IDENTITAS", "card", "Kartu identitas"],
          ["ELEKTRONIK", "laptop", "Elektronik"],
          ["UMUM", "bag", "Barang umum"],
        ].map(([category, icon, label]) => (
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
            ["KEHILANGAN", "Dicari pemilik"],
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
      <section className="landing-how">
        <div className="landing-how-heading">
          <p className="eyebrow">CARA KERJA FOUNDLY</p>
          <h2>
            Dari tertinggal
            <br />
            sampai kembali
          </h2>
          <a className="text-link" href="#/alur">
            Baca panduannya <Icon name="arrow" />
          </a>
        </div>
        <div className="landing-steps">
          {[
            [
              "01",
              "Cari atau laporkan",
              "Telusuri laporan yang ada atau buat laporan barang hilang dan temuan",
            ],
            [
              "02",
              "Buktikan kepemilikan",
              "Kalau barangnya milikmu, ajukan klaim dan kirim bukti kepada petugas",
            ],
            [
              "03",
              "Ambil setelah disetujui",
              "Petugas memeriksa bukti lalu mencatat penyerahan barang kepada pemilik",
            ],
          ].map(([n, title, text]) => (
            <div key={n}>
              <span>{n}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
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

export function SystemPage() {
  const flows = [
    [
      "Alur pengguna",
      "Mencari barang dan mengajukan kepemilikan",
      [
        ["Masuk", "Gunakan akun Foundly Anda.", "/masuk"],
        ["Beranda", "Mulai pencarian di lingkungan kampus.", "/"],
        [
          "Pilih laporan",
          "Baca informasi publik dan panduan bukti.",
          "/laporan",
        ],
        ["Ajukan klaim", "Pilih temuan dan kirim bukti privat.", "/temuan"],
        [
          "Status klaim",
          "Pantau hasil pemeriksaan dan penyerahan.",
          "/klaim-saya",
        ],
      ],
    ],
    [
      "Alur penemu",
      "Melaporkan dan menitipkan barang yang ditemukan",
      [
        ["Masuk", "Penemu menggunakan akun pengguna yang sama.", "/masuk"],
        [
          "Formulir laporan",
          "Isi laporan temuan, lalu titipkan barang kepada petugas.",
          "/laporan/baru?jenis=PENEMUAN",
        ],
        [
          "Laporan saya",
          "Pantau penerimaan penitipan dan status barang.",
          "/laporan-saya",
        ],
      ],
    ],
    [
      "Alur petugas",
      "Memeriksa kepemilikan sebelum penyerahan fisik",
      [
        [
          "Penitipan barang",
          "Catat penerimaan dan lokasi penyimpanan.",
          "/petugas",
        ],
        [
          "Antrean klaim",
          "Bandingkan bukti dengan ciri privat dan barang fisik.",
          "/petugas",
        ],
        [
          "Penyerahan",
          "Catat serah terima sesudah klaim disetujui.",
          "/riwayat",
        ],
      ],
    ],
  ];
  return (
    <>
      <PageTitle
        eyebrow="DOKUMENTASI SISTEM / FOUNDLY UPNVJ"
        title="Tiga alur. Satu sistem yang terjaga."
      >
        Pengguna dapat menjadi pelapor, penemu, atau pengaju klaim. Petugas
        memeriksa bukti dan mencatat penyerahan.
      </PageTitle>
      <div className="system-flows">
        {flows.map(([title, description, steps]) => (
          <section key={title} className="flow-panel">
            <header>
              <h2>{title}</h2>
              <p>{description}</p>
            </header>
            <ol>
              {steps.map(([label, text, path]) => (
                <li key={label}>
                  <a href={`#${path}`}>
                    <strong>{label}</strong>
                    <span>{text}</span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <section className="faq-section">
        <h2>Pertanyaan sebelum melapor</h2>
        {[
          [
            "Apakah harus membuat laporan kehilangan sebelum mengklaim?",
            "Tidak. Laporan kehilangan pendukung bersifat opsional. Anda tetap perlu memberikan bukti kepemilikan yang diperiksa petugas.",
          ],
          [
            "Kapan barang temuan dapat diklaim?",
            "Setelah petugas menerima penitipan dan status barang menjadi Tersedia klaim. Persetujuan klaim belum berarti barang sudah diserahkan.",
          ],
          [
            "Siapa yang dapat melihat ciri dan bukti privat?",
            "Ciri privat laporan hanya dibuka kepada petugas. Bukti klaim hanya dapat dibaca oleh pengaju klaim dan petugas.",
          ],
          [
            "Ke mana barang harus dititipkan?",
            "Koordinasikan dengan petugas yang menangani laporan. Lokasi penyimpanan dicatat saat penerimaan barang; Foundly belum menetapkan daftar unit penitipan resmi.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
    </>
  );
}
