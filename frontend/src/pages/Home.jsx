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

const assets = "/assets/figma/";
const services = [
  [
    "pencarian.svg",
    16.6667,
    10.8333,
    "Pencarian Barang",
    "Temukan laporan berdasarkan kategori dan lokasi kejadian di kampus.",
    "/laporan",
  ],
  [
    "kehilangan.svg",
    18.3333,
    15.8333,
    "Laporan Kehilangan",
    "Catat kehilangan tanpa membagikan ciri rahasia kepada publik.",
    "/laporan/baru?jenis=KEHILANGAN",
  ],
  [
    "penemuan.svg",
    17.5,
    17.0833,
    "Laporan Penemuan",
    "Laporkan temuan, lalu titipkan barang kepada petugas untuk diperiksa.",
    "/laporan/baru?jenis=PENEMUAN",
  ],
  [
    "verifikasi.svg",
    13.3333,
    16.6667,
    "Verifikasi Klaim",
    "Petugas membandingkan bukti sebelum mencatat penyerahan fisik.",
    "/alur",
  ],
];

export function HomePage() {
  const [kind, setKind] = useState("");
  const [version, setVersion] = useState(0);
  const latest = useLoad(
    `/api/laporan?size=4&page=0${kind ? `&jenis=${kind}` : ""}`,
    version,
  );
  const found = useLoad("/api/laporan?jenis=PENEMUAN&size=1");
  const lost = useLoad("/api/laporan?jenis=KEHILANGAN&size=1");
  function search(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget))
      if (value.trim()) params.set(key, value.trim());
    navigate(`/laporan?${params}`);
  }
  return (
    <>
      <section
        className="home-hero"
        aria-labelledby="home-title"
        data-figma-node="6:1292"
      >
        <div className="hero-copy">
          <p className="hero-kicker">
            <span />
            KOMUNITAS KAMPUS UPNVJ
          </p>
          <h1 id="home-title">
            Barang Hilang?
            <br />
            <em>Temukan Kembali</em> di Foundly.
          </h1>
          <p>
            Temukan, laporkan, dan kembalikan barang melalui satu platform untuk
            komunitas UPNVJ. Dari Pondok Labu sampai Limo.
          </p>
          <form
            className="hero-search"
            aria-label="Pencarian beranda"
            onSubmit={search}
          >
            <img
              src={`${assets}search.svg`}
              width="24.5"
              height="16.5"
              alt=""
            />
            <label className="sr-only" htmlFor="home-search">
              Cari barang di beranda
            </label>
            <input
              id="home-search"
              name="kataKunci"
              placeholder="Cari KTM, headphone, kunci motor…"
              maxLength="120"
            />
            <label className="sr-only" htmlFor="home-category">
              Kategori pencarian beranda
            </label>
            <select id="home-category" name="kategori">
              <option value="">Semua kategori</option>
              <option value="ELEKTRONIK">Elektronik</option>
              <option value="KARTU_IDENTITAS">Kartu identitas</option>
              <option value="UMUM">Barang umum</option>
            </select>
            <button type="submit">
              Cari Barang <span aria-hidden="true">→</span>
            </button>
          </form>
          <div className="hero-actions">
            <a className="button light" href="#/laporan/baru">
              <Icon name="plus" />
              Laporkan Barang
            </a>
            <span className="campus-caption">
              <span>PL</span>
              <span>LM</span>Pondok Labu &amp; Limo
            </span>
          </div>
          <dl className="hero-counts">
            <div>
              <dd>{found.data?.totalElements ?? "…"}</dd>
              <dt>Laporan temuan tercatat</dt>
            </div>
            <div>
              <dd>{lost.data?.totalElements ?? "…"}</dd>
              <dt>Laporan kehilangan tercatat</dt>
            </div>
          </dl>
          {(found.error || lost.error) && (
            <p className="hero-data-note">
              Jumlah laporan belum dapat dimuat. Katalog tetap dapat dicoba
              kembali.
            </p>
          )}
        </div>
        <div className="hero-collage">
          <img
            className="hero-arc"
            src={`${assets}hero-arc.svg`}
            width="120"
            height="90"
            alt=""
          />
          <figure className="collage-main">
            <img
              src={`${assets}hero-barang.png`}
              width="512"
              height="279"
              alt="Ilustrasi headphone, dompet, dan kartu mahasiswa di meja"
              fetchPriority="high"
            />
            <figcaption>Ilustrasi barang yang sering tertinggal</figcaption>
          </figure>
          <figure>
            <img
              src={`${assets}hero-kampus.png`}
              width="512"
              height="279"
              alt="Ilustrasi area kampus dari desain Foundly"
            />
            <figcaption>Di sekitar kampus</figcaption>
          </figure>
          <figure>
            <img
              src={`${assets}hero-komunitas.png`}
              width="512"
              height="279"
              alt="Ilustrasi barang di ruang bersama mahasiswa"
            />
            <figcaption>Ruang bersama</figcaption>
          </figure>
        </div>
      </section>
      <section className="service-links" aria-label="Layanan Foundly">
        {services.map(([src, width, height, title, text, path]) => (
          <a href={`#${path}`} key={title}>
            <span className="service-icon">
              <img
                src={`${assets}${src}`}
                width={width}
                height={height}
                alt=""
              />
            </span>
            <h2>{title}</h2>
            <p>{text}</p>
          </a>
        ))}
      </section>
      <section className="latest-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">INVENTARIS TERKINI</p>
            <h2>Laporan Barang Terbaru di Kampus</h2>
            <p className="muted">
              Laporan kehilangan dan penemuan yang baru diterbitkan.
            </p>
          </div>
          <FilterTabs
            label="Jenis laporan terbaru"
            values={[
              ["", "Semua"],
              ["PENEMUAN", "Barang Temuan"],
              ["KEHILANGAN", "Barang Hilang"],
            ]}
            selected={kind}
            onSelect={setKind}
          />
        </div>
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
        <div className="center-action">
          <a className="button secondary" href="#/laporan">
            Lihat Seluruh Katalog Barang
          </a>
        </div>
      </section>
      <section className="procedure-section">
        <p className="eyebrow">PROSEDUR AMAN</p>
        <h2>Alur Sederhana &amp; Terverifikasi</h2>
        <p className="muted">
          Laporan membantu pencarian. Bukti dan pemeriksaan petugas menentukan
          langkah pengembalian.
        </p>
        <div className="procedure-grid">
          {[
            [
              "01",
              "Cari atau Laporkan Barang",
              "Cari laporan yang cocok atau ceritakan kehilangan dan penemuan Anda.",
              "/laporan",
              "Buka katalog",
            ],
            [
              "02",
              "Ajukan Klaim Kepemilikan",
              "Sampaikan ciri yang hanya diketahui pemilik melalui bukti teks privat.",
              "/temuan",
              "Cari barang temuan",
            ],
            [
              "03",
              "Verifikasi dan Ambil Barang",
              "Petugas memeriksa bukti, memutuskan klaim, dan mencatat penyerahan.",
              "/alur",
              "Baca alur penyerahan",
            ],
          ].map(([n, title, text, path, cta]) => (
            <article key={n}>
              <span>{n}</span>
              <h3>{title}</h3>
              <p>{text}</p>
              <a href={`#${path}`}>{cta}</a>
            </article>
          ))}
        </div>
      </section>
      <section className="about-section">
        <figure>
          <img
            src={`${assets}tentang-foundly.png`}
            width="512"
            height="279"
            alt="Ilustrasi suasana kampus dari desain Foundly"
            loading="lazy"
          />
          <figcaption>Ilustrasi dari desain Foundly.</figcaption>
        </figure>
        <div>
          <p className="eyebrow">TENTANG FOUNDLY</p>
          <h2>
            Barang kembali.
            <br />
            Kepedulian bertemu.
          </h2>
          <p>
            Informasi barang hilang mudah tercecer. Foundly menyatukan laporan
            dari lingkungan UPN “Veteran” Jakarta agar pencarian lebih terarah.
          </p>
          <p>
            Ciri rahasia disimpan untuk pemeriksaan. Identitas pelapor dan bukti
            kepemilikan tidak ditampilkan di katalog publik.
          </p>
          <ul className="plain-checks">
            <li>Laporan kehilangan dan penemuan dalam satu katalog</li>
            <li>Bukti privat untuk pemeriksaan petugas</li>
            <li>Riwayat penyerahan yang dapat ditelusuri</li>
          </ul>
          <a className="button secondary" href="#/alur">
            Buka Panduan Foundly
          </a>
        </div>
      </section>
      <section className="report-callout">
        <div>
          <h2>Baru menemukan barang di kampus?</h2>
          <p>Satu laporan membantu pemiliknya memulai pencarian.</p>
        </div>
        <a className="button" href="#/laporan/baru?jenis=PENEMUAN">
          Laporkan Penemuan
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
