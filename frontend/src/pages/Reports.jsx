import React, { useState } from "react";
import { api } from "../api/index.js";
import { GoogleSignIn } from "../GoogleSignIn.jsx";
import { PhotoPicker, ReportPhoto } from "../ReportPhoto.jsx";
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

export function ReportsPage({ foundOnly = false }) {
  const initial = new URLSearchParams(window.location.hash.split("?")[1]);
  const initialFilters = {
    kataKunci: initial.get("kataKunci") || "",
    kategori: initial.get("kategori") || "",
    kampus: initial.get("kampus") || "",
    area: initial.get("area") || "",
  };
  const [draft, setDraft] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [kind, setKind] = useState(
    foundOnly ? "PENEMUAN" : initial.get("jenis") || "",
  );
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
    setKind(foundOnly ? "PENEMUAN" : "");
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
            foundOnly ? "Barang temuan di kampus" : "Cari barangmu di sini"
          }
        >
          Lihat barang yang ditemukan atau bantu cari barang milik warga kampus
        </PageTitle>
        <a className="protocol-note" href="#/alur">
          <Icon name="shield" />
          <span>
            <small>VERIFIKASI KEPEMILIKAN</small>
            <strong>Bukti diperiksa penemu</strong>
          </span>
        </a>
      </div>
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
          {!foundOnly && (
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
              {["ELEKTRONIK", "KARTU_IDENTITAS", "UMUM"].map((value) => (
                <option key={value} value={value}>
                  {labels[value]}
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
        <a href="#/alur">Pelajari alur klaim</a>
      </section>
    </>
  );
}

export function ReportCard({ item }) {
  return (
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
      <ReportPhoto item={item} className="card-photo" />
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
}

function FormSection({
  number,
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
        <small>LANGKAH {number} DARI 4</small>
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
  const [category, setCategory] = useState("ELEKTRONIK");
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    let body = Object.fromEntries(new FormData(event.currentTarget));
    if (photo && kind === "PENEMUAN") {
      const multipart = new FormData();
      multipart.append(
        "laporan",
        new Blob([JSON.stringify(body)], { type: "application/json" }),
      );
      multipart.append("foto", photo);
      body = multipart;
    }
    try {
      const data = await api.request("/api/laporan", { method: "POST", body });
      setFlash(
        kind === "PENEMUAN"
          ? "Laporan berhasil dibuat — lihat klaim masuk melalui Laporan saya"
          : "Laporan kehilangan berhasil dibuat. Anda dapat mencari temuan yang cocok.",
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
          title="Kategori & Identitas Utama"
          text="Pilih kategori yang paling sesuai dengan barang."
        >
          <fieldset className="category-selector">
            <legend>Kategori barang</legend>
            {[
              [
                "ELEKTRONIK",
                "Barang elektronik",
                "Perangkat, headphone, laptop",
              ],
              [
                "KARTU_IDENTITAS",
                "Kartu identitas",
                "KTM, KTP, dan kartu identitas",
              ],
              ["UMUM", "Barang umum", "Dompet, kunci, buku, dan lainnya"],
            ].map(([value, name, text]) => (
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
                <strong>{name}</strong>
                <small>{text}</small>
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
            label="Deskripsi publik"
            help="Jelaskan warna, bentuk, dan kondisi umum. Jangan tulis nomor identitas atau ciri tersembunyi."
          >
            <textarea
              name="deskripsiPublik"
              required
              maxLength="2000"
              rows="4"
              placeholder="Ceritakan kondisi dan lokasi kejadian tanpa membuka ciri rahasia…"
            />
          </Field>
          {kind === "PENEMUAN" && (
            <PhotoPicker value={photo} onChange={setPhoto} disabled={busy} />
          )}
        </FormSection>
        <FormSection
          number="3"
          title="Ciri Khusus & Kunci Rahasia"
          text="Disimpan secara privat untuk verifikasi; tidak tampil di katalog."
          privateSection
        >
          <p className="privacy-note">
            <Icon name="shield" />
            Informasi ini tidak ditampilkan di katalog publik.
          </p>
          <Field
            label="Ciri privat"
            help="Contoh: tanda di bagian dalam, isi kompartemen, atau sebagian nomor seri."
          >
            <textarea name="ciriPrivat" required maxLength="2000" rows="5" />
          </Field>
        </FormSection>
        <FormSection
          number="4"
          title={
            kind === "PENEMUAN" ? "Periksa Klaim Pemilik" : "Kontak Pribadi"
          }
          text={
            kind === "PENEMUAN"
              ? "Pemilik mengirim ciri spesifik dan kontak yang hanya dapat Anda lihat"
              : "Kontak tidak tampil di katalog publik — saat mengklaim temuan, kontak klaim hanya dibuka kepada penemunya"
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
          {kind === "KEHILANGAN" && <ContactFields />}
          <label className="check-label">
            <input type="checkbox" required />
            Saya memastikan informasi laporan benar dan deskripsi publik tidak
            membuka ciri rahasia.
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

export function ReportDetailPage({ id }) {
  const state = useLoad(`/api/laporan/${id}`);
  return (
    <>
      <a className="back-link" href="#/laporan">
        Beranda / Cari Barang / Detail #{id}
      </a>
      <LoadState state={state}>
        {(item) => <ReportDetail item={item} />}
      </LoadState>
    </>
  );
}

function ReportDetail({ item }) {
  const { user } = useAuth();
  const own = useCollection(user ? "/api/akun/laporan" : null);
  const isOwner = own.data?.some((report) => report.id === item.id);
  const [shared, setShared] = useState("");
  const related = useLoad(
    `/api/laporan?size=3&kategori=${item.kategori}&kampus=${encodeURIComponent(item.kampus)}`,
  );
  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared("Tautan laporan disalin.");
    } catch {
      setShared(`Salin tautan ini: ${window.location.href}`);
    }
  }
  return (
    <>
      <div className="detail-layout">
        <aside className="detail-aside">
          <section className="panel detail-visual">
            <ItemVisual item={item} />
            <p className="field-note">
              Gunakan deskripsi publik dan panduan bukti untuk memeriksa
              kecocokan.
            </p>
          </section>
          <section className="panel">
            <h2>Status barang</h2>
            <Badge status={item.status} />
            <p>
              {item.jenis === "KEHILANGAN"
                ? "Laporan kehilangan bukan catatan penitipan barang."
                : "Ajukan ciri spesifik barang — penemu akan memeriksa klaim dan menghubungi pemilik"}
            </p>
            <a className="text-link" href="#/alur">
              Baca cara klaim barang
            </a>
          </section>
        </aside>
        <section className="detail-copy">
          <p className="eyebrow">
            {labels[item.kategori]} · LAPORAN #{item.id}
          </p>
          <h1>{item.namaBarang}</h1>
          <dl className="detail-facts">
            <div>
              <dt>WAKTU KEJADIAN</dt>
              <dd>{dateText(item.waktuKejadian)}</dd>
            </div>
            <div>
              <dt>TITIK KEJADIAN</dt>
              <dd>{item.area}</dd>
            </div>
            <div>
              <dt>KAMPUS</dt>
              <dd>{item.kampus}</dd>
            </div>
          </dl>
          <section className="panel">
            <h2>
              Catatan {item.jenis === "PENEMUAN" ? "Penemuan" : "Kehilangan"}{" "}
              Publik
            </h2>
            <p className="preserve-text">{item.deskripsiPublik}</p>
            <p className="muted">Lokasi: {item.detailLokasi}</p>
          </section>
          <aside className="privacy-note">
            <Icon name="shield" />
            <div>
              <h2>Protokol Keamanan Ciri Tertutup</h2>
              <p>
                Ciri khusus tidak dipublikasikan agar pemeriksaan kepemilikan
                tetap dapat membedakan pengaju yang mengetahui barangnya.
              </p>
            </div>
          </aside>
          <section className="panel">
            <h2>Panduan Bukti Kepemilikan</h2>
            <p>{item.panduanBuktiKlaim}</p>
            <p className="muted">
              Panduan membantu menyiapkan bukti. Kepemilikan tetap diputuskan
              setelah penemu memeriksa ciri spesifik barang
            </p>
          </section>
          <section className="panel detail-actions">
            {isOwner ? (
              <a className="button" href={`#/laporan/${item.id}/kelola`}>
                {item.jenis === "PENEMUAN"
                  ? "Lihat klaim masuk"
                  : "Kelola laporan"}
              </a>
            ) : item.jenis === "PENEMUAN" && item.status === "TERSEDIA" ? (
              <a className="button" href={`#/laporan/${item.id}/klaim`}>
                Ajukan Klaim Kepemilikan <span aria-hidden="true">→</span>
              </a>
            ) : item.jenis === "KEHILANGAN" ? (
              <a className="button" href="#/laporan/baru?jenis=PENEMUAN">
                Saya Menemukan Barang Serupa
              </a>
            ) : (
              <p className="subtle-box">
                {item.status === "MENUNGGU_PENITIPAN"
                  ? "Klaim menunggu penerimaan barang oleh petugas."
                  : "Klaim baru tidak dibuka pada status ini."}
              </p>
            )}
            <button className="secondary" onClick={share}>
              Bagikan
            </button>
            <Notice success={shared} />
            <small>
              Tidak perlu memiliki laporan kehilangan sebelumnya untuk
              mengajukan klaim.
            </small>
          </section>
        </section>
      </div>
      <section className="related-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">LANJUTKAN PENCARIAN</p>
            <h2>Laporan Sejenis di Kampus</h2>
          </div>
          <a
            className="text-link"
            href={`#/laporan?kategori=${item.kategori}&kampus=${encodeURIComponent(item.kampus)}`}
          >
            Lihat seluruh laporan sejenis
          </a>
        </div>
        <LoadState state={related} emptyTitle="Belum ada laporan sejenis">
          {(data) => (
            <div className="report-grid">
              {data.data
                .filter((report) => report.id !== item.id)
                .map((report) => (
                  <ReportCard key={report.id} item={report} />
                ))}
              {data.data.every((report) => report.id === item.id) && (
                <p className="muted">
                  Belum ada laporan lain pada kategori dan kampus ini.
                </p>
              )}
            </div>
          )}
        </LoadState>
      </section>
    </>
  );
}

export function ClaimPage({ id }) {
  const state = useLoad(`/api/laporan/${id}`);
  return (
    <>
      <PageTitle
        eyebrow="BERANDA / CARI BARANG / AJUKAN KLAIM"
        title="Buktikan bahwa ini milik Anda"
      >
        Sebutkan ciri spesifik dan kontak Anda — penemu memeriksa klaim sebelum
        mengembalikan barang
      </PageTitle>
      <LoadState state={state}>
        {(item) =>
          item.jenis === "PENEMUAN" && item.status === "TERSEDIA" ? (
            <ClaimForm item={item} />
          ) : (
            <section className="panel">
              <h2>Klaim belum dapat diajukan</h2>
              <p>
                Pengajuan hanya dibuka untuk barang temuan yang masih tersedia
              </p>
              <a href={`#/laporan/${id}`} className="button secondary">
                Kembali ke detail
              </a>
            </section>
          )
        }
      </LoadState>
    </>
  );
}

function ClaimForm({ item }) {
  const { setFlash } = useAuth();
  const own = useCollection("/api/akun/laporan");
  const [evidence, setEvidence] = useState([""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const fields = new FormData(event.currentTarget);
    const supporting = fields.get("laporanKehilanganId");
    try {
      await api.request("/api/klaim", {
        method: "POST",
        body: {
          laporanTemuanId: item.id,
          laporanKehilanganId: supporting ? Number(supporting) : null,
          bukti: evidence,
          nomorWhatsapp: fields.get("nomorWhatsapp"),
          instagram: fields.get("instagram"),
        },
      });
      setFlash(
        "Klaim terkirim — penemu akan memeriksa ciri barang dan menghubungi Anda",
      );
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
        aria-label="Form klaim kepemilikan"
      >
        <h2>01 Bukti kepemilikan</h2>
        <p className="muted">
          Sertakan 1–5 bukti teks dengan ciri yang hanya diketahui pemilik,
          seperti tanda tersembunyi, isi barang, atau sebagian nomor seri
        </p>
        <Notice error={error} />
        <div className="field">
          <span>Nomor laporan terkait</span>
          <p className="readonly-field">
            #{item.id} · {item.namaBarang}
          </p>
        </div>
        <Field label="Laporan kehilangan pendukung (opsional)">
          <select name="laporanKehilanganId">
            <option value="">Tanpa laporan pendukung</option>
            {(own.data || [])
              .filter(
                (report) =>
                  report.jenis === "KEHILANGAN" && report.status === "AKTIF",
              )
              .map((report) => (
                <option key={report.id} value={report.id}>
                  #{report.id} · {report.namaBarang}
                </option>
              ))}
          </select>
        </Field>
        <Notice error={own.error} />
        {evidence.map((text, index) => (
          <div className="evidence-row" key={index}>
            <Field
              label={`Bukti kepemilikan ${index + 1}`}
              help={
                index === 0
                  ? "Jelaskan ciri yang hanya diketahui pemilik: nomor seri, tanda unik, atau isi barang — minimal 10 karakter"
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
          <span className="muted">{evidence.length}/5 bukti</span>
        </div>
        <label className="check-label">
          <input type="checkbox" required disabled={busy} />
          Saya menyatakan bukti ini benar dan merupakan milik saya.
        </label>
        <h2>02 Kontak pemilik</h2>
        <p className="privacy-note">
          <Icon name="shield" /> Kontak hanya dapat dilihat penemu laporan ini,
          tidak tampil di beranda
        </p>
        <ContactFields disabled={busy} />
        <div className="form-actions">
          <button disabled={busy}>{busy ? "Mengirim…" : "Ajukan klaim"}</button>
          <a className="button secondary" href={`#/laporan/${item.id}`}>
            Kembali ke Detail
          </a>
        </div>
      </form>
      <aside className="claim-summary">
        <ItemVisual item={item} />
        <Badge status={item.status} />
        <h2>{item.namaBarang}</h2>
        <p>
          #{item.id} · {labels[item.kategori]}
        </p>
        <dl>
          <dt>Lokasi kejadian</dt>
          <dd>
            {item.area}
            <br />
            Kampus {item.kampus}
          </dd>
        </dl>
        <p className="muted">
          Ciri dan kontak Anda tidak tampil di katalog publik — konfirmasikan
          penyerahan dengan penemu setelah klaim diterima
        </p>
      </aside>
    </div>
  );
}

function ContactFields({ disabled = false }) {
  return (
    <div className="form-grid">
      <Field
        label="Nomor WhatsApp"
        help="Wajib diisi agar penemu bisa menghubungi Anda, contoh 081234567890"
      >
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
