import React, { useEffect, useRef, useState } from "react";
import { api } from "./api/index.js";
import {
  AuthProvider,
  useAuth,
  useRoute,
  useLoad,
  Notice,
  Icon,
  RequireUser,
  Avatar,
  navigate,
} from "./ui.jsx";
import {
  AuthPage,
  ReportsPage,
  NewReportPage,
  ReportDetailPage,
  ClaimPage,
} from "./pages/Reports.jsx";
import { HistoryPage } from "./pages/Workflow.jsx";
import { UserHistoryPage } from "./pages/History.jsx";
import { ActivityPage, MyReportsPage, StaffPage } from "./pages/Dashboard.jsx";
import { HomePage } from "./pages/Home.jsx";
import { ManageReportPage } from "./pages/ManageReport.jsx";
import { AcceptancePopup, SentResponses } from "./pages/LossResponses.jsx";

function Shell() {
  const fullRoute = useRoute();
  const route = fullRoute.split("?")[0];
  const { user, setUser, loading, flash, setFlash, error, setError } =
    useAuth();
  const [notificationVersion, setNotificationVersion] = useState(0);
  const [claimVersion, setClaimVersion] = useState(0);
  const notification = useLoad(
    user ? "/api/tanggapan-kehilangan/notifikasi" : null,
    `${user?.id}:${fullRoute}:${notificationVersion}`,
  );
  const acceptedCount = notification.data?.diterima ?? 0;
  const unread = notification.data?.baru;
  const claimNotification = useLoad(
    user ? "/api/klaim/notifikasi" : null,
    `${user?.id}:${fullRoute}:${notificationVersion}`,
  );
  const unreadClaims = claimNotification.data?.baru;
  useEffect(() => {
    if (!user || unread?.length || unreadClaims?.length) return;
    const refreshOnReturn = () => {
      if (!document.hidden) setNotificationVersion((value) => value + 1);
    };
    document.addEventListener("visibilitychange", refreshOnReturn);
    const interval = window.setInterval(refreshOnReturn, 20000);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshOnReturn);
    };
  }, [user, unread?.length, unreadClaims?.length]);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const authScreen = !user && ["/masuk", "/daftar"].includes(route);
  useEffect(() => {
    setMenuOpen(false);
  }, [fullRoute]);
  useEffect(() => {
    const close = (event) => {
      if (event.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        menuToggle.current?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);
  useEffect(() => {
    const names = {
      "/": "Beranda",
      "/laporan": "Cari barang",
      "/temuan": "Barang temuan",
      "/kehilangan": "Barang hilang",
      "/tanggapan-saya": "Tanggapan saya",
      "/laporan/baru": "Buat laporan",
      "/masuk": "Masuk",
      "/daftar": "Daftar",
      "/petugas": "Portal petugas",
      "/klaim-saya": "Klaim saya",
      "/laporan-saya": "Laporan saya",
      "/riwayat": "Riwayat klaim",
      "/riwayat/laporan": "Riwayat laporan",
      "/petugas/penyerahan": "Penyerahan barang",
    };
    document.title = `${names[route] || "Laporan barang"} | Foundly UPNVJ`;
  }, [route]);
  async function logout() {
    setLoggingOut(true);
    setError(null);
    try {
      await api.request("/api/auth/logout", { method: "POST" });
      setUser(null);
      setFlash("Anda sudah keluar dari Foundly.");
      navigate("/");
    } catch (e) {
      setError(e);
    } finally {
      setLoggingOut(false);
    }
  }
  const nav = [
    ["/", "Beranda"],
    ["/laporan", "Cari barang"],
    ...(user
      ? [
          ["/laporan-saya", "Laporan saya"],
          ["/klaim-saya", "Klaim saya"],
          ["/riwayat", "Riwayat"],
          ["/tanggapan-saya", "Tanggapan saya"],
        ]
      : []),
    ...(user?.peran === "PETUGAS" ? [["/petugas", "Petugas"]] : []),
  ];
  let page;
  if (route === "/") page = <HomePage />;
  else if (["/masuk", "/daftar"].includes(route))
    page = <AuthPage key={route} register={route === "/daftar"} />;
  else if (["/laporan", "/temuan", "/kehilangan"].includes(route))
    page = (
      <ReportsPage
        key={fullRoute}
        board={
          route === "/temuan"
            ? "PENEMUAN"
            : route === "/kehilangan"
              ? "KEHILANGAN"
              : ""
        }
      />
    );
  else if (route === "/laporan/baru")
    page = (
      <RequireUser>
        <NewReportPage key={fullRoute} />
      </RequireUser>
    );
  else if (/^\/laporan\/\d+\/klaim$/.test(route))
    page = (
      <RequireUser>
        <ClaimPage key={route} id={route.split("/")[2]} />
      </RequireUser>
    );
  else if (/^\/laporan\/\d+\/kelola$/.test(route))
    page = (
      <RequireUser>
        <ManageReportPage key={route} id={route.split("/")[2]} />
      </RequireUser>
    );
  else if (route === "/tanggapan-saya")
    page = (
      <RequireUser>
        <SentResponses />
      </RequireUser>
    );
  else if (/^\/laporan\/\d+(?:\/tanggapi)?$/.test(route))
    page = (
      <ReportDetailPage
        key={route.split("/")[2]}
        id={route.split("/")[2]}
        respond={
          route.endsWith("/tanggapi") ||
          new URLSearchParams(fullRoute.split("?")[1]).get("tanggapi") === "1"
        }
      />
    );
  else if (["/klaim-saya", "/aktivitas"].includes(route))
    page = (
      <RequireUser>
        <ActivityPage refreshVersion={claimVersion} />
      </RequireUser>
    );
  else if (route === "/laporan-saya")
    page = (
      <RequireUser>
        <MyReportsPage />
      </RequireUser>
    );
  else if (route === "/petugas")
    page = (
      <RequireUser petugas>
        <StaffPage />
      </RequireUser>
    );
  else if (["/riwayat", "/riwayat/laporan"].includes(route))
    page = (
      <RequireUser>
        <UserHistoryPage key={route} reports={route === "/riwayat/laporan"} />
      </RequireUser>
    );
  else if (route === "/petugas/penyerahan")
    page = (
      <RequireUser petugas>
        <HistoryPage />
      </RequireUser>
    );
  else
    page = (
      <section className="empty">
        <h1>Halaman tidak ditemukan</h1>
        <a className="button" href="#/">
          Kembali ke beranda
        </a>
      </section>
    );
  return (
    <>
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main").focus();
        }}
      >
        Lewati ke konten
      </a>
      {!authScreen && (
        <header className="site-header">
          <div className="header-inner">
            <a className="brand" href="#/" aria-label="Foundly, beranda">
              <img
                className="brand-mark"
                src="/foundly-mark.svg"
                alt=""
                width="28"
                height="40"
              />
              <strong>oundly</strong>
            </a>
            <button
              className="menu-toggle secondary"
              ref={menuToggle}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="main-navigation"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? "Tutup menu" : "Menu"}
            </button>
            <nav
              id="main-navigation"
              className={menuOpen ? "main-nav open" : "main-nav"}
              aria-label="Menu utama"
            >
              {nav.map(([path, label]) => (
                <a
                  key={path}
                  href={`#${path}`}
                  aria-current={
                    route === path ||
                    (path === "/riwayat" && route === "/riwayat/laporan") ||
                    (path === "/petugas" && route === "/petugas/penyerahan") ||
                    (path === "/laporan" &&
                      (["/temuan", "/kehilangan"].includes(route) ||
                        /^\/laporan\/\d+/.test(route)))
                      ? "page"
                      : undefined
                  }
                >
                  {label}
                  {path === "/tanggapan-saya" && acceptedCount > 0 && (
                    <span
                      className="nav-count"
                      aria-label={`${acceptedCount} tanggapan diterima`}
                      title="Tanggapan diterima"
                    >
                      {acceptedCount}
                    </span>
                  )}
                </a>
              ))}
            </nav>
            <div className="header-account">
              {loading ? (
                <span className="session-loading" role="status">
                  Memeriksa sesi…
                </span>
              ) : user ? (
                <>
                  <a
                    className="avatar"
                    href="#/laporan-saya"
                    aria-label={`Akun ${user.nama}`}
                    title={user.nama}
                  >
                    <Avatar user={user} />
                  </a>
                  <button
                    className="icon-button"
                    aria-label="Keluar"
                    title="Keluar"
                    disabled={loggingOut}
                    onClick={logout}
                  >
                    <Icon name="logout" />
                  </button>
                </>
              ) : (
                <a className="button login-link" href="#/masuk">
                  Login
                </a>
              )}
            </div>
          </div>
        </header>
      )}
      <main
        className={`main-content ${route === "/" ? "home-content" : ""} ${["/masuk", "/daftar"].includes(route) ? "auth-content" : ""}`}
        id="main"
        tabIndex="-1"
      >
        {flash && (
          <div className="flash">
            <Notice success={flash} />
            <button
              className="dismiss"
              aria-label="Tutup pemberitahuan"
              onClick={() => setFlash("")}
            >
              ×
            </button>
          </div>
        )}
        {error && (
          <div className="flash">
            <Notice error={error} />
            <button
              className="dismiss"
              aria-label="Tutup kesalahan"
              onClick={() => setError(null)}
            >
              ×
            </button>
          </div>
        )}
        {page}
      </main>
      {user && unread?.length > 0 && (
        <AcceptancePopup
          entries={unread}
          onRead={() => setNotificationVersion((value) => value + 1)}
        />
      )}
      {user && !unread?.length && unreadClaims?.length > 0 && (
        <AcceptancePopup
          entries={unreadClaims}
          claim
          onRead={() => {
            setNotificationVersion((value) => value + 1);
            setClaimVersion((value) => value + 1);
          }}
        />
      )}
      {!authScreen && (
        <footer className="site-footer">
          <div className="footer-inner">
            <div className="footer-about">
              <a className="brand" href="#/" aria-label="Beranda Foundly">
                <img
                  className="brand-mark"
                  src="/foundly-mark.svg"
                  alt=""
                  width="28"
                  height="40"
                />
                <strong>oundly</strong>
              </a>
              <p>
                Tempat barang hilang dan temuan
                <br />
                di lingkungan UPN “Veteran” Jakarta
              </p>
            </div>
            <nav aria-label="Navigasi footer">
              <a href="#/laporan">Cari barang</a>
              <a href="#/laporan/baru">Buat laporan</a>
              {user && <a href="#/riwayat">Riwayat</a>}
            </nav>
            <div className="footer-campus">
              <p>Pondok Labu &amp; Limo</p>
              <small>Dari warga kampus, untuk warga kampus</small>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 Foundly / UPN “Veteran” Jakarta</span>
          </div>
        </footer>
      )}
    </>
  );
}
export function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
