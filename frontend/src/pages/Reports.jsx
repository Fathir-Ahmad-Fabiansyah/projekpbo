import React, { useEffect, useRef, useState } from "react";
import { api } from "../api/index.js";
import { GoogleSignIn } from "../GoogleSignIn.jsx";
import { PhotoPicker, ReportPhoto } from "../ReportPhoto.jsx";
import { ResponseForm } from "./LossResponses.jsx";
import {
  useAuth,
  useLoad,
  useCollection,
  navigate,
  LoadState,
  Notice,
  Field,
  PageTitle,
  Badge,
  ItemVisual,
  ItemIcon,
  Icon,
  Pagination,
  FilterTabs,
  labels,
  reportCategories,
  dateText,
  jakartaNowInput,
  Avatar,
} from "../ui.jsx";

export function AuthPage({ register }) {
  const { user, setUser, setFlash } = useAuth();
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const passwordId = React.useId();
  const next = new URLSearchParams(window.location.hash.split("?")[1]).get(
    "next",
  );
  const nextPath = next?.startsWith("/") && !next.startsWith("//") ? next : "/";
  const nextQuery =
    nextPath !== "/" ? `?next=${encodeURIComponent(nextPath)}` : "";
  const continueAfterSessionCheck = Boolean(user && !register && nextQuery);
  React.useEffect(() => {
    if (continueAfterSessionCheck) navigate(nextPath);
  }, [continueAfterSessionCheck, nextPath]);
  function googleSuccess(account) {
    setUser(account);
    setFlash(`Selamat datang, ${account.nama}.`);
    navigate(nextPath);
  }
  async function submit(event) {
    event.preventDefault();
    const key = register ? "register" : "login";
    setErrors((previous) => ({ ...previous, [key]: null }));
    setBusy(key);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (register) {
        await api.request("/api/auth/register", { method: "POST", body: data });
        event.target.reset();
        setFlash(
          "Akun berhasil dibuat. Silakan masuk dengan email dan password Anda.",
        );
        navigate(`/masuk${nextQuery}`);
      } else {
        const account = await api.request("/api/auth/login", {
          method: "POST",
          body: data,
        });
        setUser(account);
        setFlash(`Selamat datang, ${account.nama}.`);
        navigate(nextPath);
      }
    } catch (error) {
      setErrors((previous) => ({ ...previous, [key]: error }));
    } finally {
      setBusy("");
    }
  }
  if (continueAfterSessionCheck) return null;
  if (user)
    return (
      <section className="panel account-settings">
        <p className="eyebrow">AKUN FOUNDLY</p>
        <h1>Pengaturan akun</h1>
        <div
          className="avatar account-photo"
          role="img"
          aria-label={`Foto profil ${user.nama}`}
        >
          <Avatar user={user} />
        </div>
        <p>Anda sedang masuk sebagai {user.nama}</p>
        <GoogleSignIn
          link
          onSuccess={async () => {
            setUser(await api.request("/api/auth/me"));
            setFlash(
              "Akun Google berhasil dihubungkan. Anda bisa menggunakannya saat login berikutnya.",
            );
          }}
        />
        <a className="button" href="#/laporan-saya">
          Buka laporan saya
        </a>
      </section>
    );
  return (
    <div className="account-layout">
      <section className="account-form" aria-labelledby="auth-title">
        <a
          className="brand account-brand"
          href="#/"
          aria-label="Foundly, beranda"
        >
          <img
            className="brand-mark"
            src="/foundly-mark.svg"
            alt=""
            width="28"
            height="40"
          />
          <strong>oundly</strong>
        </a>
        <a className="account-back" href="#/">
          <Icon name="back" />
          Kembali ke beranda
        </a>
        <h1 id="auth-title">
          {register ? "Buat akun Foundly" : "Login ke Foundly"}
        </h1>
        <p>
          {register
            ? "Mulai bantu dan temukan barang di kampus"
            : nextPath === "/petugas"
              ? "Masuk dengan akun petugas untuk memeriksa klaim dan mencatat penyerahan"
              : "Masuk untuk lanjut ke laporan dan klaimmu"}
        </p>
        <GoogleSignIn register={register} onSuccess={googleSuccess} />
        <form
          onSubmit={submit}
          aria-label={register ? "Form pendaftaran" : "Form masuk"}
        >
          <Notice error={errors[register ? "register" : "login"]} />
          {register && (
            <Field label="Nama lengkap">
              <input
                name="nama"
                autoComplete="name"
                placeholder="Nama lengkap kamu"
                maxLength="120"
                required
              />
            </Field>
          )}
          <Field label={register ? "Email" : "Email atau username"}>
            <input
              name="email"
              type={register ? "email" : "text"}
              autoComplete={register ? "email" : "username"}
              maxLength="255"
              placeholder={
                register ? "nama@email.com" : "Email atau username kamu"
              }
              required
            />
          </Field>
          <div className="field">
            <label htmlFor={passwordId}>Password</label>
            <div className="account-password">
              <input
                id={passwordId}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                minLength={register ? 8 : undefined}
                maxLength="64"
                placeholder={
                  register
                    ? "Buat password minimal 8 karakter"
                    : "Masukkan password kamu"
                }
                aria-describedby={register ? `${passwordId}-help` : undefined}
                required
              />
              <button
                type="button"
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                aria-pressed={showPassword}
                aria-controls={passwordId}
                onClick={() => setShowPassword(!showPassword)}
              >
                <Icon name="eye" />
              </button>
            </div>
            {register && (
              <small id={`${passwordId}-help`}>Gunakan 8–64 karakter</small>
            )}
          </div>
          {register && (
            <label className="check-label">
              <input type="checkbox" required />
              Saya memahami bahwa ciri dan bukti privat hanya dibuka kepada
              pihak yang berwenang
            </label>
          )}
          <button className="full" disabled={!!busy}>
            {busy
              ? register
                ? "Membuat akun…"
                : "Memproses…"
              : register
                ? "Buat akun"
                : "Masuk ke Foundly"}
            <Icon name="arrow" />
          </button>
        </form>
        <p className="account-switch">
          {register ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
          <a href={`#/${register ? "masuk" : "daftar"}${nextQuery}`}>
            {register ? "Masuk di sini" : "Daftar sekarang"}
          </a>
        </p>
      </section>
    </div>
  );
}

export function ReportBoards({ board = "" }) {
  return (
    <nav className="report-boards" aria-label="Beranda barang">
      <a
        href="#/temuan"
        aria-current={board === "PENEMUAN" ? "page" : undefined}
      >
        Barang temuan
      </a>
      <a
        href="#/kehilangan"
        aria-current={board === "KEHILANGAN" ? "page" : undefined}
      >
        Barang hilang
      </a>
    </nav>
  );
}

export function ReportsPage({ board = "" }) {
  const initial = new URLSearchParams(window.location.hash.split("?")[1]);
  const initialFilters = {
    kataKunci: initial.get("kataKunci") || "",
    kategori: initial.get("kategori") || "",
    kampus: initial.get("kampus") || "",
    area: initial.get("area") || "",
  };
  const [draft, setDraft] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [kind, setKind] = useState(board || initial.get("jenis") || "");
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const params = new URLSearchParams({ size: "6", page: String(page) });
  if (kind) params.set("jenis", kind);
  for (const [key, value] of Object.entries(filters))
    if (value.trim()) params.set(key, value.trim());
  const state = useLoad(`/api/laporan?${params}`, refresh);
  function search(event) {
    event.preventDefault();
    setFilters({ ...draft });
    setPage(0);
    setRefresh((v) => v + 1);
  }
  function reset() {
    setDraft({ kataKunci: "", kategori: "", kampus: "", area: "" });
    setFilters({ kataKunci: "", kategori: "", kampus: "", area: "" });
    setKind(board);
    setPage(0);
    setRefresh((v) => v + 1);
  }
  const change = (event) =>
    setDraft((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  return (
    <>
      <div className="catalog-heading">
        <PageTitle
          eyebrow="BERANDA / CARI BARANG"
          title={
            board === "PENEMUAN"
              ? "Barang temuan di kampus"
              : board === "KEHILANGAN"
                ? "Barang hilang di kampus"
                : "Cari barangmu di sini"
          }
        >
          {board === "PENEMUAN"
            ? "Kalau barang ini milikmu, kirim ciri yang kamu ingat kepada penemu"
            : board === "KEHILANGAN"
              ? "Kalau kamu menemukan barang yang cocok, kirim foto dan deskripsinya ke pelapor"
              : "Cari laporan temuan dan kehilangan dari warga kampus"}
        </PageTitle>
        {board ? (
          <div className="board-actions">
            <a className="button" href={`#/laporan/baru?jenis=${board}`}>
              {board === "PENEMUAN" ? "Laporkan temuan" : "Laporkan kehilangan"}
            </a>
            {board === "KEHILANGAN" && (
              <a className="text-link" href="#/laporan/baru?jenis=PENEMUAN">
                Tidak ada yang cocok? Buat laporan temuan
              </a>
            )}
          </div>
        ) : (
          <div className="protocol-note">
            <Icon name="shield" />
            <span>
              <small>VERIFIKASI KEPEMILIKAN</small>
              <strong>Bukti diperiksa penemu</strong>
            </span>
          </div>
        )}
      </div>
      <ReportBoards board={board} />
      <form
        className="search-panel panel"
        onSubmit={search}
        aria-label="Pencarian laporan"
      >
        <div className="search-top">
          <div className="search-main">
            <div className="search-input">
              <Icon name="search" />
              <label className="sr-only" htmlFor="catalog-search">
                Kata kunci
              </label>
              <input
                id="catalog-search"
                type="search"
                name="kataKunci"
                value={draft.kataKunci}
                onChange={change}
                maxLength="120"
                placeholder="Nama barang, merek, atau ciri umum"
              />
            </div>
            <button type="submit">Cari barang</button>
          </div>
          {!board && (
            <FilterTabs
              label="Jenis laporan"
              values={[
                ["", "Semua"],
                ["PENEMUAN", "Barang Temuan"],
                ["KEHILANGAN", "Barang Hilang"],
              ]}
              selected={kind}
              onSelect={(value) => {
                setKind(value);
                setPage(0);
              }}
            />
          )}
        </div>
        <div className="filter-row">
          <Field label="Kategori">
            <select name="kategori" value={draft.kategori} onChange={change}>
              <option value="">Semua kategori</option>
              {reportCategories.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Kampus">
            <input
              name="kampus"
              value={draft.kampus}
              onChange={change}
              maxLength="120"
              placeholder="Pondok Labu atau Limo"
            />
          </Field>
          <Field label="Area / gedung">
            <input
              name="area"
              value={draft.area}
              onChange={change}
              maxLength="120"
              placeholder="Contoh: FIK"
            />
          </Field>
          <button
            className="secondary reset-filter"
            type="button"
            onClick={reset}
          >
            Reset filter
          </button>
        </div>
        {(kind || Object.values(filters).some(Boolean)) && (
          <div className="active-filters">
            <span>FILTER AKTIF:</span>
            {kind && <span>{labels[kind]}</span>}
            {Object.entries(filters)
              .filter(([, value]) => value)
              .map(([key, value]) => (
                <span key={key}>
                  {key === "kategori" ? labels[value] || value : value}
                </span>
              ))}
          </div>
        )}
      </form>
      <div className="catalog-counter">
        <p>
          {state.data
            ? `Menampilkan ${state.data.data.length ? page * 6 + 1 : 0}–${page * 6 + state.data.data.length} dari ${state.data.totalElements} laporan`
            : "Memuat katalog…"}
        </p>
        <span>Urutan: terbaru didaftarkan</span>
      </div>
      <LoadState state={state} emptyTitle="Belum ada laporan yang cocok">
        {(data) => (
          <>
            <div className="report-grid">
              {data.data.map((item) => (
                <ReportCard key={item.id} item={item} />
              ))}
            </div>
            <Pagination data={data} onPage={setPage} />
          </>
        )}
      </LoadState>
      {state.error && (
        <button className="secondary" onClick={() => setRefresh((v) => v + 1)}>
          Coba lagi
        </button>
      )}
      <section className="privacy-strip">
        <Icon name="shield" />
        <div>
          <h2>Perlindungan Data &amp; Ciri Spesifik</h2>
          <p>
            Nomor seri, isi barang, dan tanda tersembunyi disimpan untuk
            verifikasi. Kecocokan laporan belum menentukan kepemilikan.
          </p>
        </div>
      </section>
    </>
  );
}

export function ReportCard({ item }) {
  const card = (
    <a
      className="report-card"
      href={`#/laporan/${item.id}`}
      aria-label={`Buka ${item.namaBarang}`}
    >
      <div className="report-card-top">
        <span
          className={`report-kind ${item.jenis === "KEHILANGAN" ? "lost" : ""}`}
        >
          {item.jenis === "PENEMUAN" ? "Ditemukan" : "Hilang"}
        </span>
        <ItemIcon category={item.kategori} />
      </div>
      {item.jenis !== "PENEMUAN" && (
        <ReportPhoto item={item} className="card-photo" />
      )}
      <p className="report-category">{labels[item.kategori]}</p>
      <h3>{item.namaBarang}</h3>
      <p className="excerpt">{item.deskripsiPublik}</p>
      <p className="report-location">
        <Icon name="pin" />
        {item.kampus} / {item.area}
      </p>
      <Badge status={item.status} />
      <div className="card-meta">
        <span>{dateText(item.waktuKejadian)}</span>
        <Icon name="arrow" />
      </div>
    </a>
  );
  if (item.jenis !== "KEHILANGAN" || item.status !== "AKTIF") return card;
  return (
    <div className="report-card-with-action">
      {card}
      <a className="button secondary" href={`#/laporan/${item.id}?tanggapi=1`}>
        Saya menemukan barang ini
      </a>
    </div>
  );
}

function FormSection({
  number,
  total = 4,
  title,
  text,
  children,
  privateSection = false,
}) {
  return (
    <section
      className={`panel form-section ${privateSection ? "private-section" : ""}`}
    >
      <header>
        <span>{number}</span>
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <small>
          LANGKAH {number} DARI {total}
        </small>
      </header>
      <div className="form-section-body">{children}</div>
    </section>
  );
}

export function NewReportPage() {
  const { setFlash } = useAuth();
  const preset = new URLSearchParams(window.location.hash.split("?")[1]).get(
    "jenis",
  );
  const [kind, setKind] = useState(
    preset === "KEHILANGAN" ? "KEHILANGAN" : "PENEMUAN",
  );
  const lost = kind === "KEHILANGAN";
  const total = lost ? 3 : 4;
  const photoRequired = false;
  const [category, setCategory] = useState("ELEKTRONIK");
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (photoRequired && !photo) {
      setError(new Error("Pilih foto barang sebelum menerbitkan laporan"));
      return;
    }
    setBusy(true);
    setError(null);
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const body = new FormData();
    body.append(
      "laporan",
      new Blob([JSON.stringify(fields)], { type: "application/json" }),
    );
    if (photo) body.append("foto", photo);
    try {
      const data = await api.request("/api/laporan", {
        method: "POST",
        body,
      });
      setFlash(
        kind === "PENEMUAN"
          ? "Laporan berhasil dibuat — lihat klaim masuk melalui Laporan saya"
          : "Laporan kehilangan terbit. Buka Laporan saya untuk melihat tanggapan",
      );
      navigate(`/laporan/${data.id}`);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="report-editor">
      <PageTitle
        eyebrow="FORMULIR LAPORAN / FOUNDLY UPNVJ"
        title="Buat Laporan Barang Kampus"
      >
        Laporkan kehilangan barang pribadi atau bantu sesama dengan mencatat
        barang yang ditemukan di lingkungan kampus.
      </PageTitle>
      <form
        className="report-form"
        onSubmit={submit}
        aria-label="Form laporan barang"
      >
        <Notice error={error} />
        <fieldset className="intent-selector">
          <legend>Jenis laporan</legend>
          <div className="intent-options">
            {[
              [
                "PENEMUAN",
                "Saya Menemukan Barang",
                "Catat penemuan, periksa klaim, dan kembalikan kepada pemiliknya",
              ],
              [
                "KEHILANGAN",
                "Saya Kehilangan Barang",
                "Catat kehilangan untuk membantu pencarian barang Anda.",
              ],
            ].map(([value, title, text]) => (
              <label key={value} className={kind === value ? "selected" : ""}>
                <input
                  type="radio"
                  name="jenis"
                  value={value}
                  checked={kind === value}
                  onChange={() => {
                    setKind(value);
                    setPhoto(null);
                  }}
                />
                <span>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <FormSection
          number="1"
          total={total}
          title="Kategori & Identitas Utama"
          text="Pilih kategori yang paling sesuai dengan barang."
        >
          <fieldset className="category-selector">
            <legend>Kategori barang</legend>
            {reportCategories.map(({ value, label, formLabel, example }) => (
              <label
                key={value}
                className={category === value ? "selected" : ""}
              >
                <input
                  type="radio"
                  name="kategori"
                  value={value}
                  checked={category === value}
                  onChange={() => setCategory(value)}
                />
                <ItemIcon category={value} />
                <strong>{formLabel || label}</strong>
                <small>{example}</small>
              </label>
            ))}
          </fieldset>
          <Field label="Nama barang">
            <input
              name="namaBarang"
              required
              maxLength="120"
              placeholder="Contoh: Headphone Sony hitam"
            />
          </Field>
        </FormSection>
        <FormSection
          number="2"
          total={total}
          title="Lokasi, Waktu & Deskripsi Publik"
          text="Bagian ini tampil di katalog. Hindari ciri rahasia dan data identitas."
        >
          <div className="form-grid">
            <Field label="Kampus">
              <input
                name="kampus"
                required
                maxLength="120"
                placeholder="Pondok Labu atau Limo"
              />
            </Field>
            <Field label="Area / gedung">
              <input
                name="area"
                required
                maxLength="120"
                placeholder="Contoh: Perpustakaan"
              />
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Detail lokasi">
              <input
                name="detailLokasi"
                required
                maxLength="500"
                placeholder="Contoh: meja dekat pintu kelas"
              />
            </Field>
            <Field label="Waktu kejadian (WIB)">
              <input
                name="waktuKejadian"
                type="datetime-local"
                required
                max={jakartaNowInput()}
              />
            </Field>
          </div>
          <Field
            label={lost ? "Deskripsi barang (publik)" : "Deskripsi publik"}
            help={
              lost
                ? "Tulis merek, warna, ukuran, dan tanda khusus yang membantu orang mengenali barangmu. Isi nomor kontak di bagian berikutnya"
                : "Jelaskan warna, bentuk, dan kondisi umum. Jangan tulis nomor identitas atau ciri tersembunyi."
            }
          >
            <textarea
              name="deskripsiPublik"
              required
              maxLength="2000"
              rows="4"
              placeholder={
                lost
                  ? "Contoh: botol minum hitam 750 ml dengan stiker putih di tutup"
                  : "Ceritakan kondisi dan lokasi kejadian tanpa membuka ciri rahasia…"
              }
            />
          </Field>
          <PhotoPicker
            value={photo}
            onChange={setPhoto}
            disabled={busy}
            required={photoRequired}
            privatePhoto={!lost}
            help={
              !lost
                ? "JPEG atau PNG maksimal 10 MB. Foto privat, hanya pengaju yang klaimnya diterima yang dapat melihat foto ini"
                : undefined
            }
          />
        </FormSection>
        {!lost && (
          <FormSection
            number="3"
            title="Ciri barang untuk pemeriksaan"
            text="Ciri ini berguna untuk membandingkan jawaban pengaju"
            privateSection
          >
            <Field
              label="Ciri privat"
              help="Misalnya tanda di bagian dalam, isi barang, atau sebagian nomor seri"
            >
              <textarea name="ciriPrivat" required maxLength="2000" rows="5" />
            </Field>
          </FormSection>
        )}
        <FormSection
          number={total}
          total={total}
          title="Kontak Pribadi"
          text={
            kind === "PENEMUAN"
              ? "Kontak Anda hanya dibuka kepada pengaju yang klaimnya Anda terima"
              : "Hanya penemu yang tanggapannya kamu terima yang bisa melihat kontak ini"
          }
        >
          {kind === "PENEMUAN" && (
            <div className="subtle-box">
              <h3>Periksa cirinya sebelum menerima klaim</h3>
              <p>
                Buka Laporan saya untuk melihat klaim masuk, hubungi calon
                pemilik, lalu tandai selesai setelah barang benar-benar
                dikembalikan
              </p>
              <label className="check-label">
                <input type="checkbox" required />
                Saya akan memeriksa bukti sebelum mengembalikan barang
              </label>
            </div>
          )}
          <ContactFields
            help={
              lost
                ? "Hanya penemu yang tanggapannya Anda terima yang bisa melihat kontak ini"
                : "Hanya pengaju yang klaimnya Anda terima yang bisa melihat kontak ini"
            }
          />
          <label className="check-label">
            <input type="checkbox" required />
            {lost
              ? "Saya memastikan informasi laporan benar"
              : "Saya memastikan informasi laporan benar dan deskripsi publik tidak membuka ciri rahasia."}
          </label>
          <div className="form-actions">
            <a className="text-link" href="#/laporan">
              Kembali ke katalog
            </a>
            <button disabled={busy}>
              {busy ? "Menyimpan…" : "Terbitkan laporan"}
            </button>
          </div>
        </FormSection>
      </form>
    </div>
  );
}

export function ReportDetailPage({ id, respond = false }) {
  const state = useLoad(`/api/laporan/${id}`);
  return (
    <div className="report-detail">
      <a className="back-link" href="#/laporan">
        <Icon name="back" /> Kembali ke daftar barang
      </a>
      <LoadState state={state}>
        {(item) => <ReportDetail item={item} respond={respond} />}
      </LoadState>
    </div>
  );
}

function ReportDetail({ item, respond }) {
  const { user, loading } = useAuth();
  const own = useCollection(user ? "/api/akun/laporan" : null);
  const isOwner = own.data?.some((report) => report.id === item.id);
  const [shared, setShared] = useState("");
  const related = useLoad(
    `/api/laporan?size=4&kategori=${item.kategori}&kampus=${encodeURIComponent(item.kampus)}`,
  );
  const otherReports = (related.data?.data || [])
    .filter((report) => report.id !== item.id)
    .slice(0, 3);
  const found = item.jenis === "PENEMUAN";
  const canRespond = !found && item.status === "AKTIF" && !isOwner;
  const responsePath = `/laporan/${item.id}?tanggapi=1`;
  const form = useRef(null);
  useEffect(() => {
    if (respond && !loading && !own.loading && form.current)
      form.current.focus();
  }, [respond, loading, own.loading]);
  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared("Tautan laporan disalin");
    } catch {
      setShared(`Salin tautan ini ${window.location.href}`);
    }
  }
  return (
    <>
      <article className="detail-card" aria-labelledby="detail-name">
        <header className="detail-heading">
          <h1 id="detail-name">{item.namaBarang}</h1>
          <div className="detail-meta">
            <span>{labels[item.kategori]}</span>
            <Badge status={item.status} />
          </div>
        </header>
        <div className="detail-layout">
          <div className="detail-visual">
            <ItemVisual item={item} />
          </div>
          <div className="detail-copy">
            <dl className="detail-facts">
              <div>
                <dt>{found ? "Waktu ditemukan" : "Waktu hilang"}</dt>
                <dd>{dateText(item.waktuKejadian)}</dd>
              </div>
              <div>
                <dt>Lokasi</dt>
                <dd>
                  {item.detailLokasi}
                  <br />
                  <span className="detail-campus">
                    {item.area}, {item.kampus}
                  </span>
                </dd>
              </div>
            </dl>
            <section className="detail-description">
              <h2>Tentang barang</h2>
              <p className="preserve-text">
                {[item.deskripsiPublik, item.detailBarangPublik]
                  .filter(Boolean)
                  .join("\n\n")}
              </p>
            </section>
          </div>
        </div>
        <footer className="detail-footer">
          <div className="detail-actions">
            {isOwner ? (
              <a className="button" href={`#/laporan/${item.id}/kelola`}>
                {found ? "Kelola laporan" : "Kelola tanggapan"}
              </a>
            ) : found && item.status === "TERSEDIA" ? (
              <a className="button" href={`#/laporan/${item.id}/klaim`}>
                Ini barang saya
              </a>
            ) : canRespond && !respond ? (
              <a className="button" href={`#${responsePath}`}>
                Saya menemukan barang ini
              </a>
            ) : null}
            <button className="secondary" type="button" onClick={share}>
              Bagikan
            </button>
          </div>
          <Notice success={shared} />
        </footer>
        {respond && canRespond && !loading && !own.loading && (
          <section
            className="loss-response-panel"
            ref={form}
            tabIndex={-1}
            aria-labelledby="response-heading"
          >
            {user ? (
              <ResponseForm report={item} />
            ) : (
              <>
                <h2 id="response-heading">Saya menemukan barang ini</h2>
                <a
                  className="button"
                  href={`#/masuk?next=${encodeURIComponent(responsePath)}`}
                >
                  Masuk untuk kirim foto
                </a>
              </>
            )}
          </section>
        )}
      </article>
      {otherReports.length > 0 && (
        <section className="related-section">
          <div className="section-heading">
            <h2>Barang serupa</h2>
            <a
              className="text-link"
              href={`#/laporan?kategori=${item.kategori}&kampus=${encodeURIComponent(item.kampus)}`}
            >
              Lihat semua
            </a>
          </div>
          <div className="report-grid">
            {otherReports.map((report) => (
              <ReportCard key={report.id} item={report} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function ClaimPage({ id }) {
  const state = useLoad(`/api/laporan/${id}`);
  return (
    <div className="claim-page">
      <a className="back-link" href={`#/laporan/${id}`}>
        <Icon name="back" /> Kembali ke barang
      </a>
      <h1 className="claim-title">Ini barang saya</h1>
      <LoadState state={state}>
        {(item) =>
          item.jenis === "PENEMUAN" && item.status === "TERSEDIA" ? (
            <ClaimForm item={item} />
          ) : (
            <section className="panel">
              <h2>Barang ini belum bisa diminta kembali</h2>
            </section>
          )
        }
      </LoadState>
    </div>
  );
}

function ClaimForm({ item }) {
  const { setFlash } = useAuth();
  const { data: ownReports } = useCollection("/api/akun/laporan");
  const activeLossReports = (ownReports ?? []).filter(
    (report) => report.jenis === "KEHILANGAN" && report.status === "AKTIF",
  );
  const [evidence, setEvidence] = useState([""]);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (!photo) {
      setError(new Error("Pilih foto bukti barang sebelum mengirim klaim"));
      return;
    }
    setBusy(true);
    setError(null);
    const fields = new FormData(event.currentTarget);
    const supporting = fields.get("laporanKehilanganId");
    const body = new FormData();
    body.append(
      "klaim",
      new Blob(
        [
          JSON.stringify({
            laporanTemuanId: item.id,
            laporanKehilanganId: supporting ? Number(supporting) : null,
            bukti: evidence,
            nomorWhatsapp: fields.get("nomorWhatsapp"),
            instagram: fields.get("instagram"),
          }),
        ],
        { type: "application/json" },
      ),
    );
    body.append("foto", photo);
    try {
      await api.request("/api/klaim", {
        method: "POST",
        body,
      });
      setFlash("Permintaan dikirim ke penemu");
      navigate("/klaim-saya");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="claim-layout">
      <form
        className="panel claim-form"
        onSubmit={submit}
        aria-label="Form permintaan barang"
      >
        <h2>Ciri barang</h2>
        <p>
          Jelaskan ciri barang secara detail dan lampirkan foto barang milikmu
          agar penemu bisa mencocokkannya.
        </p>
        <Notice error={error} />
        {evidence.map((text, index) => (
          <div className="evidence-row" key={index}>
            <Field
              label={`Bukti kepemilikan ${index + 1}`}
              help={
                index === 0
                  ? "Tulis ciri yang cuma kamu tahu, misalnya goresan, isi tas, atau bagian nomor seri. Minimal 10 karakter"
                  : undefined
              }
            >
              <textarea
                value={text}
                rows="4"
                required
                minLength="10"
                maxLength="2000"
                disabled={busy}
                onChange={(event) =>
                  setEvidence((values) =>
                    values.map((value, i) =>
                      i === index ? event.target.value : value,
                    ),
                  )
                }
              />
            </Field>
            {evidence.length > 1 && (
              <button
                className="text-button"
                type="button"
                disabled={busy}
                onClick={() =>
                  setEvidence((values) => values.filter((_, i) => i !== index))
                }
              >
                Hapus bukti {index + 1}
              </button>
            )}
          </div>
        ))}
        <div className="form-actions">
          <button
            type="button"
            className="secondary"
            disabled={evidence.length >= 5 || busy}
            onClick={() => setEvidence((values) => [...values, ""])}
          >
            Tambah bukti
          </button>
          <span className="muted">{evidence.length} dari 5 bukti</span>
        </div>
        <PhotoPicker
          value={photo}
          onChange={setPhoto}
          disabled={busy}
          required
          privatePhoto
          help="JPEG atau PNG maksimal 10 MB. Foto bukti privat untuk pemeriksaan oleh penemu terkait dan petugas"
        />
        {activeLossReports.length > 0 && (
          <Field
            label="Tautkan laporan kehilangan (opsional)"
            help="Kalau kamu pernah melaporkan barang ini hilang, pilih laporanmu di sini"
          >
            <select name="laporanKehilanganId" disabled={busy}>
              <option value="">Lewati pilihan ini</option>
              {activeLossReports.map((report) => (
                <option key={report.id} value={report.id}>
                  {report.namaBarang} (#{report.id})
                </option>
              ))}
            </select>
          </Field>
        )}
        <label className="check-label">
          <input type="checkbox" required disabled={busy} />
          Saya yakin barang ini milik saya
        </label>
        <h2>Kontak kamu</h2>
        <p className="muted">
          Ciri barang dan kontak kamu hanya dilihat penemu
        </p>
        <ContactFields disabled={busy} />
        <div className="form-actions">
          <button disabled={busy}>
            {busy ? "Mengirim" : "Kirim ke penemu"}
          </button>
        </div>
      </form>
      <aside className="claim-summary">
        <ItemVisual item={item} />
        <h2>{item.namaBarang}</h2>
        <dl>
          <dt>Lokasi kejadian</dt>
          <dd>
            {item.area}
            <br />
            Kampus {item.kampus}
          </dd>
        </dl>
      </aside>
    </div>
  );
}

export function ContactFields({
  disabled = false,
  help = "Wajib diisi agar penemu bisa menghubungi Anda, contoh 081234567890",
}) {
  return (
    <div className="form-grid">
      <Field label="Nomor WhatsApp" help={help}>
        <input
          name="nomorWhatsapp"
          type="tel"
          autoComplete="tel"
          required
          maxLength="40"
          disabled={disabled}
          placeholder="081234567890"
        />
      </Field>
      <Field
        label="Instagram (opsional)"
        help="Isi username saja, tanpa tautan"
      >
        <input
          name="instagram"
          maxLength="31"
          disabled={disabled}
          placeholder="username_kamu"
        />
      </Field>
    </div>
  );
}
