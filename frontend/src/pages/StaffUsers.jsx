import React, { useState } from "react";
import { useLoad, LoadState, Field, Pagination, dateText } from "../ui.jsx";

export function StaffUsers() {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("semua");
  const [google, setGoogle] = useState("semua");
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const params = new URLSearchParams({
    kataKunci: query,
    status,
    google,
    page: String(page),
    size: "10",
  });
  const state = useLoad(`/api/petugas/pengguna?${params}`, version);
  function reset() {
    setDraft("");
    setQuery("");
    setStatus("semua");
    setGoogle("semua");
    setPage(0);
  }
  return (
    <section className="panel staff-users" aria-labelledby="users-heading">
      <div className="users-heading">
        <div>
          <h2 id="users-heading">Pengguna terdaftar</h2>
          <p className="muted">
            Akun komunitas dan petugas yang terdaftar di Foundly.
          </p>
        </div>
        <button
          className="secondary"
          type="button"
          onClick={() => setVersion((value) => value + 1)}
        >
          Muat ulang daftar
        </button>
      </div>
      <form
        className="users-search"
        role="search"
        aria-label="Cari pengguna"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(draft.trim());
          setPage(0);
        }}
      >
        <Field label="Cari nama atau email">
          <input
            name="kataKunci"
            type="search"
            maxLength="255"
            placeholder="Nama atau email pengguna"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </Field>
        <button type="submit">Cari pengguna</button>
      </form>
      <div className="users-filters">
        <Field label="Status akun">
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(0);
            }}
          >
            <option value="semua">Semua status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </Field>
        <Field label="Terhubung Google">
          <select
            value={google}
            onChange={(event) => {
              setGoogle(event.target.value);
              setPage(0);
            }}
          >
            <option value="semua">Semua akun</option>
            <option value="terhubung">Terhubung</option>
            <option value="belum">Belum terhubung</option>
          </select>
        </Field>
        <button className="text-button" type="button" onClick={reset}>
          Reset pencarian
        </button>
      </div>
      {state.data && (
        <p className="users-count" role="status">
          {state.data.totalElements} pengguna dalam hasil pencarian
        </p>
      )}
      <LoadState state={state} emptyTitle="Belum ada pengguna yang cocok">
        {(data) => (
          <>
            <div className="table-scroll">
              <table className="report-table users-table">
                <caption className="sr-only">
                  Daftar pengguna Foundly, terbaru lebih dahulu
                </caption>
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Email</th>
                    <th>Peran</th>
                    <th>Terdaftar</th>
                    <th>Status</th>
                    <th>Google</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((user) => (
                    <tr key={user.id}>
                      <td data-label="Nama">
                        <strong>{user.nama}</strong>
                      </td>
                      <td data-label="Email" className="user-email">
                        {user.email}
                      </td>
                      <td data-label="Peran">
                        {user.peran === "PETUGAS" ? "Petugas" : "Pengguna"}
                      </td>
                      <td data-label="Terdaftar">
                        {dateText(user.terdaftarAt)}
                      </td>
                      <td data-label="Status">
                        <span
                          className={`user-status ${user.aktif ? "user-active" : "user-inactive"}`}
                        >
                          {user.aktif ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td data-label="Google">
                        {user.googleTerhubung ? "Terhubung" : "Belum terhubung"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination data={data} onPage={setPage} />
          </>
        )}
      </LoadState>
      {state.error && (
        <button
          className="secondary"
          type="button"
          onClick={() => setVersion((value) => value + 1)}
        >
          Coba lagi
        </button>
      )}
    </section>
  );
}
