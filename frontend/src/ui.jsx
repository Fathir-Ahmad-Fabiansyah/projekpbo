import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api/index.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function Avatar({ user }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  const photo = user.fotoProfil;
  return photo &&
    photo !== failedPhoto &&
    /^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(photo) ? (
    <img
      className="avatar-photo"
      src={photo}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailedPhoto(photo)}
    />
  ) : (
    <span>{user.nama.slice(0, 1).toUpperCase()}</span>
  );
}
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState("");
  const [error, setError] = useState(null);
  useEffect(() => {
    let active = true;
    api
      .request("/api/auth/me")
      .then((data) => {
        if (active) setUser(data);
      })
      .catch((e) => {
        if (active && e.status !== 401) setError(e);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const expired = () => {
      setUser(null);
      setFlash("Sesi berakhir. Silakan masuk kembali untuk melanjutkan.");
    };
    window.addEventListener("foundly:session-expired", expired);
    return () => {
      active = false;
      window.removeEventListener("foundly:session-expired", expired);
    };
  }, []);
  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, flash, setFlash, error, setError }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useRoute() {
  const read = () => window.location.hash.slice(1) || "/";
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const change = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  return route;
}
export const navigate = (path) => {
  window.location.hash = path;
};

export function useLoad(path, version = 0) {
  const [state, setState] = useState({
    data: null,
    error: null,
    loading: true,
  });
  useEffect(() => {
    const update = (result) => setState({ ...result, path, version });
    if (!path) {
      update({ data: null, error: null, loading: false });
      return;
    }
    const controller = new AbortController();
    update({ data: null, error: null, loading: true });
    api
      .request(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted)
          update({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          update({ data: null, error, loading: false });
      });
    return () => controller.abort();
  }, [path, version]);
  // Jangan menampilkan hasil endpoint sebelumnya saat filter/tab berubah.
  return state.path === path && state.version === version
    ? state
    : { data: null, error: null, loading: !!path };
}

export function Notice({ error, success }) {
  if (error)
    return (
      <div className="notice error" role="alert">
        <strong>{error.message}</strong>
        {error.errors?.length > 0 && (
          <ul>
            {error.errors.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    );
  if (success)
    return (
      <div className="notice success" role="status">
        {success}
      </div>
    );
  return null;
}
export const Loading = () => (
  <div className="empty" role="status">
    <span className="spinner" /> Memuat data…
  </div>
);
export function Empty({ title = "Belum ada data", children }) {
  return (
    <div className="empty">
      <Icon name="search" />
      <h3>{title}</h3>
      <p>{children || "Data akan tampil di sini ketika tersedia."}</p>
    </div>
  );
}
export function LoadState({ state, children, emptyTitle }) {
  if (state.loading) return <Loading />;
  if (state.error) return <Notice error={state.error} />;
  if (
    !state.data ||
    (Array.isArray(state.data)
      ? state.data.length === 0
      : state.data.data?.length === 0)
  )
    return <Empty title={emptyTitle} />;
  return children(state.data);
}
export function Pagination({ data, onPage }) {
  if (!data || data.totalElements <= data.size) return null;
  const pages = Math.ceil(data.totalElements / data.size);
  return (
    <nav className="pagination" aria-label="Paginasi">
      <button
        className="secondary"
        disabled={data.page === 0}
        onClick={() => onPage(data.page - 1)}
      >
        Sebelumnya
      </button>
      <span>
        Halaman {data.page + 1} dari {pages}
      </span>
      <button
        className="secondary"
        disabled={data.page + 1 >= pages}
        onClick={() => onPage(data.page + 1)}
      >
        Berikutnya
      </button>
    </nav>
  );
}
export const reportCategories = [
  {
    value: "KARTU_IDENTITAS",
    label: "Kartu identitas",
    icon: "card",
    example: "KTM, KTP, SIM",
  },
  {
    value: "ELEKTRONIK",
    label: "Elektronik",
    formLabel: "Barang elektronik",
    icon: "laptop",
    example: "Ponsel, earphone, laptop",
  },
  {
    value: "TAS_DOMPET",
    label: "Tas & dompet",
    icon: "bag",
    example: "Ransel, tote bag, dompet",
  },
  {
    value: "KUNCI",
    label: "Kunci",
    icon: "key",
    example: "Kunci motor, rumah, loker",
  },
  {
    value: "PAKAIAN_AKSESORI",
    label: "Pakaian & aksesori",
    icon: "shirt",
    example: "Jaket, topi, kacamata",
  },
  {
    value: "BUKU_ALAT_TULIS",
    label: "Buku & alat tulis",
    icon: "activity",
    example: "Buku, pulpen, kotak pensil",
  },
  {
    value: "BOTOL_MINUM",
    label: "Botol minum",
    icon: "bottle",
    example: "Tumbler, termos, botol",
  },
  {
    value: "UMUM",
    label: "Barang umum",
    icon: "grid",
    example: "Payung dan barang lainnya",
  },
];

const categoryByCode = Object.fromEntries(
  reportCategories.map((category) => [category.value, category]),
);

export const labels = {
  KEHILANGAN: "Kehilangan",
  PENEMUAN: "Penemuan",
  ...Object.fromEntries(
    reportCategories.map(({ value, label }) => [value, label]),
  ),
  AKTIF: "Masih dicari",
  MENUNGGU_PENITIPAN: "Menunggu penitipan",
  TERSEDIA: "Tersedia",
  MENUNGGU_PENYERAHAN: "Menunggu penyerahan",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
  DIAJUKAN: "Diajukan",
  DALAM_PEMERIKSAAN: "Dalam pemeriksaan",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
  PENGGUNA: "Anggota komunitas",
  PETUGAS: "Petugas",
};
export function Badge({ status, label }) {
  return (
    <span className={`badge ${status?.toLowerCase()}`}>
      {label || labels[status] || status}
    </span>
  );
}
export function dateText(value) {
  if (!value) return "Belum tercatat";
  // Waktu API adalah jam dinding Asia/Jakarta; offset eksplisit mencegah perubahan zona browser.
  return (
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(`${value}+07:00`)) + " WIB"
  );
}
export function jakartaNowInput() {
  return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 16);
}
export function ConfirmDialog({
  title,
  children,
  busy,
  error,
  onCancel,
  onSubmit,
  submitLabel,
  cancelLabel = "Batal",
}) {
  const dialog = React.useRef(null);
  const cancelButton = React.useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    element.showModal();
    cancelButton.current.focus();
    return () => {
      element.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);
  return (
    <dialog
      className="confirmation-dialog"
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <h2>{title}</h2>
        {children}
        <Notice error={error} />
        <div className="form-actions">
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={onCancel}
            ref={cancelButton}
          >
            {cancelLabel}
          </button>
          <button disabled={busy}>{busy ? "Menyimpan…" : submitLabel}</button>
        </div>
      </form>
    </dialog>
  );
}

export function Field({ label, help, children, className = "" }) {
  const fieldId = React.useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={fieldId}>{label}</label>
      {React.cloneElement(children, {
        id: fieldId,
        "aria-describedby": help ? `${fieldId}-help` : undefined,
      })}
      {help && <small id={`${fieldId}-help`}>{help}</small>}
    </div>
  );
}
export function PageTitle({ eyebrow, title, children, action }) {
  return (
    <div className="page-title">
      <div>
        <p className="eyebrow">{eyebrow || "FOUNDLY"}</p>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  );
}
export function RequireUser({ children, petugas = false }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user)
    return (
      <Empty title="Masuk untuk melanjutkan">
        <a
          className="button"
          href={`#/masuk?next=${encodeURIComponent(window.location.hash.slice(1))}`}
        >
          Masuk ke Foundly
        </a>
      </Empty>
    );
  if (petugas && user.peran !== "PETUGAS")
    return (
      <Empty title="Area khusus petugas">
        Akun Anda tidak memiliki akses ke area ini.
      </Empty>
    );
  return children;
}

const iconPaths = {
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  back: <path d="M20 12H4m6-6-6 6 6 6" />,
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  pin: (
    <>
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  bag: (
    <>
      <rect x="4" y="7" width="16" height="14" rx="3" />
      <path d="M8 8V6a4 4 0 0 1 8 0v2M9 13h6" />
    </>
  ),
  key: (
    <>
      <circle cx="16" cy="8" r="4.5" />
      <path d="m13 11-9 9m2-2 2 2m1-5 2 2" />
    </>
  ),
  shirt: <path d="m8 4-6 4 3 5 3-2v9h8v-9l3 2 3-5-6-4a4 4 0 0 1-8 0Z" />,
  bottle: (
    <path d="M9 3h6v4l3 4v7a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-7l3-4Zm0 4h6M6 13h12" />
  ),
  laptop: (
    <>
      <rect x="5" y="4" width="14" height="12" rx="2" />
      <path d="M5 16 2 20h20l-3-4M10 20h4" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8" cy="11" r="2" />
      <path d="M5 16c0-3 6-3 6 0M14 9h4M14 13h4" />
    </>
  ),
  activity: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 2h6v4H9zM8 11h8M8 15h5" />
    </>
  ),
  logout: (
    <>
      <path d="M9 4H4v16h5M9 12h12M17 8l4 4-4 4" />
    </>
  ),
};
export function Icon({ name, ...props }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {iconPaths[name] || iconPaths.bag}
    </svg>
  );
}
export function ItemIcon({ category }) {
  return (
    <span className={`item-icon ${category?.toLowerCase()}`}>
      <Icon name={categoryByCode[category]?.icon || "bag"} />
    </span>
  );
}

export function useCollection(path, version = 0) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  });
  useEffect(() => {
    const update = (result) => setState({ ...result, path, version });
    const controller = new AbortController();
    if (!path) {
      update({ data: null, loading: false, error: null });
      return;
    }
    update({ data: null, loading: true, error: null });
    async function load() {
      const items = [];
      let page = 0;
      let result;
      do {
        result = await api.request(
          `${path}${path.includes("?") ? "&" : "?"}size=100&page=${page}`,
          { signal: controller.signal },
        );
        items.push(...result.data);
        page += 1;
      } while (items.length < result.totalElements && result.data.length > 0);
      if (!controller.signal.aborted)
        update({ data: items, loading: false, error: null });
    }
    load().catch((error) => {
      if (!controller.signal.aborted)
        update({ data: null, loading: false, error });
    });
    return () => controller.abort();
  }, [path, version]);
  return state.path === path && state.version === version
    ? state
    : { data: null, error: null, loading: !!path };
}

export function ItemVisual({ item }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [item.fotoUrl]);
  if (item.jenis !== "PENEMUAN" && item.fotoUrl && !failed)
    return (
      <img
        className="item-visual report-photo"
        src={item.fotoUrl}
        alt={`Foto ${item.namaBarang}`}
        onError={() => setFailed(true)}
      />
    );
  return (
    <p className="item-photo-empty">
      {item.jenis === "PENEMUAN"
        ? "Foto privat · tersedia setelah klaim diterima"
        : "Belum ada foto"}
    </p>
  );
}

export function Metrics({ items }) {
  return (
    <dl className="metrics">
      {items.map(({ label, value, help }) => (
        <div key={label}>
          <dd>{value == null ? "…" : String(value).padStart(2, "0")}</dd>
          <dt>{label}</dt>
          {help && <small>{help}</small>}
        </div>
      ))}
    </dl>
  );
}

export function FilterTabs({ label, values, selected, onSelect }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {values.map(([value, text]) => (
        <button
          key={value}
          type="button"
          className={selected === value ? "selected" : ""}
          aria-pressed={selected === value}
          onClick={() => onSelect(value)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
