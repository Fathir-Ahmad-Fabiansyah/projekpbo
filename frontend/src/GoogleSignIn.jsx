import React, { useEffect, useRef, useState } from "react";
import { api } from "./api/index.js";
import { Notice } from "./ui.jsx";

let library;
function loadGoogle() {
  if (window.google?.accounts?.id)
    return Promise.resolve(window.google.accounts.id);
  if (library) return library;
  library = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client?hl=id";
    script.async = true;
    script.referrerPolicy = "strict-origin-when-cross-origin";
    const timer = window.setTimeout(() => fail(), 15000);
    function fail() {
      clearTimeout(timer);
      script.remove();
      library = undefined;
      reject(
        new Error(
          "Google belum dapat dimuat. Coba lagi atau gunakan email dan password.",
        ),
      );
    }
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timer);
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else fail();
    };
    document.head.appendChild(script);
  });
  return library;
}

/** Token hanya dipakai di callback dan dikirim melalui POST + CSRF; tidak disimpan. */
export function GoogleSignIn({ link = false, register = false, onSuccess }) {
  const target = useRef(null);
  const success = useRef(onSuccess);
  success.current = onSuccess;
  const [enabled, setEnabled] = useState(false);
  const [linked, setLinked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let resizeObserver;
    const controller = new AbortController();
    setLoading(true);
    async function setup() {
      try {
        const config = await api.request("/api/auth/google/config", {
          signal: controller.signal,
        });
        if (!active) return;
        setEnabled(config.enabled);
        setLinked(Boolean(config.linked));
        if (!config.enabled || (link && config.linked)) return;
        const google = await loadGoogle();
        if (!active || !target.current) return;
        google.initialize({
          client_id: config.clientId,
          nonce: config.nonce,
          auto_select: false,
          ux_mode: "popup",
          callback: async ({ credential }) => {
            if (!active || inFlight || !credential) return;
            inFlight = true;
            setBusy(true);
            setError(null);
            try {
              const account = await api.request(
                `/api/auth/google/${link ? "link" : "login"}`,
                {
                  method: "POST",
                  body: { credential },
                  signal: controller.signal,
                },
              );
              if (active) {
                if (link) setLinked(true);
                await success.current(account);
              }
            } catch (failure) {
              if (active && failure.name !== "AbortError") {
                setError(failure);
                // Nonce yang sudah dipakai tidak dicoba ulang dengan token lama.
                setVersion((previous) => previous + 1);
              }
            } finally {
              inFlight = false;
              if (active) setBusy(false);
            }
          },
        });
        let previousWidth;
        function renderButton() {
          if (!active || !target.current) return;
          const width = Math.min(
            385,
            Math.max(200, target.current.clientWidth),
          );
          if (width === previousWidth) return;
          previousWidth = width;
          target.current.replaceChildren();
          google.renderButton(target.current, {
            type: "standard",
            theme: "outline",
            size: "large",
            text: link
              ? "continue_with"
              : register
                ? "signup_with"
                : "signin_with",
            shape: "rectangular",
            width,
            locale: "id",
          });
        }
        renderButton();
        resizeObserver = new ResizeObserver(renderButton);
        resizeObserver.observe(target.current);
      } catch (failure) {
        if (active && failure.name !== "AbortError") setError(failure);
      } finally {
        if (active) setLoading(false);
      }
    }
    setup();
    return () => {
      active = false;
      resizeObserver?.disconnect();
      controller.abort();
    };
  }, [link, register, version]);

  if (!enabled && !loading && !error) return null;
  return (
    <section
      className="google-signin"
      aria-label={
        link
          ? "Hubungkan akun Google"
          : register
            ? "Daftar dengan Google"
            : "Masuk dengan Google"
      }
      aria-busy={busy}
    >
      {link && (
        <h3>{linked ? "Google sudah terhubung" : "Hubungkan Google"}</h3>
      )}
      {link && !linked && (
        <p className="field-note">
          Pilih Google dengan email yang sama. Password Foundly Anda tetap dapat
          dipakai.
        </p>
      )}
      <Notice error={error} />
      {loading && (
        <p className="field-note" role="status">
          Menyiapkan pilihan login…
        </p>
      )}
      <div
        ref={target}
        className="google-button"
        hidden={link && linked}
        inert={busy ? true : undefined}
      />
      {busy && <p role="status">Memeriksa akun Google…</p>}
      {error && (
        <button
          className="text-button"
          type="button"
          disabled={loading || busy}
          onClick={() => {
            setError(null);
            setVersion((previous) => previous + 1);
          }}
        >
          Coba muat ulang Google
        </button>
      )}
      {!link && enabled && (
        <>
          <p className="field-note google-account-hint">
            Sudah punya akun dengan email yang sama? Masuk dengan password dulu,
            lalu hubungkan Google lewat pengaturan akun
          </p>
          <p className="google-divider">
            atau {register ? "daftar" : "masuk"} dengan email
          </p>
        </>
      )}
    </section>
  );
}
