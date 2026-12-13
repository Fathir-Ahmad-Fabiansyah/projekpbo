const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
  found:
    '<rect x="5" y="8" width="14" height="13" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2m-7 6 3 3 5-5"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5 16c0-3 6-3 6 0m3-6h4m-4 4h4"/>',
  phone:
    '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 5h4m-3 14h2"/>',
  bag: '<rect x="4" y="7" width="16" height="15" rx="2"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
  shield:
    '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
};
const icon = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.bag}</svg>`;
const google =
  '<svg class="google-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.5-.1-2.9-.4-4.3H24v8.1h11a9.5 9.5 0 0 1-4.1 6.2v5.2h6.7c3.9-3.6 6-8.9 6-15.2Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.2c-1.8 1.2-4.1 2-6.8 2-5.3 0-9.8-3.6-11.4-8.4H5.7v5.3A20.4 20.4 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.6 27.5a12.2 12.2 0 0 1 0-7.1v-5.3H5.7a20.4 20.4 0 0 0 0 17.7l6.9-5.3Z"/><path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3l5.9-5.8A19.7 19.7 0 0 0 24 4 20.4 20.4 0 0 0 5.7 15.2l6.9 5.3c1.6-4.9 6.1-8.6 11.4-8.6Z"/></svg>';
const reports = [
  {
    id: 1,
    title: "Kartu mahasiswa",
    category: "Kartu identitas",
    code: "KARTU_IDENTITAS",
    icon: "card",
    kind: "PENEMUAN",
    campus: "Pondok Labu",
    area: "Perpustakaan",
    description:
      "Ditemukan di meja baca lantai 2 dan sudah dititipkan kepada petugas",
    date: "9 Des 2026",
    status: "Tersedia untuk diklaim",
  },
  {
    id: 2,
    title: "Earphone putih",
    category: "Elektronik",
    code: "ELEKTRONIK",
    icon: "phone",
    kind: "KEHILANGAN",
    campus: "Limo",
    area: "Area kantin",
    description:
      "Terakhir dipakai di sekitar kantin bersama kotak pengisi dayanya",
    date: "9 Des 2026",
    status: "Masih dicari",
  },
  {
    id: 3,
    title: "Totebag warna krem",
    category: "Barang umum",
    code: "UMUM",
    icon: "bag",
    kind: "PENEMUAN",
    campus: "Pondok Labu",
    area: "Ruang kelas",
    description:
      "Tertinggal di kursi belakang setelah kelas dan sudah dititipkan kepada petugas",
    date: "8 Des 2026",
    status: "Tersedia untuk diklaim",
  },
  {
    id: 4,
    title: "Botol minum hijau",
    category: "Barang umum",
    code: "UMUM",
    icon: "bag",
    kind: "KEHILANGAN",
    campus: "Limo",
    area: "Perpustakaan",
    description: "Terakhir terlihat di ruang baca sebelum jam makan siang",
    date: "8 Des 2026",
    status: "Masih dicari",
  },
  {
    id: 5,
    title: "Kartu akses",
    category: "Kartu identitas",
    code: "KARTU_IDENTITAS",
    icon: "card",
    kind: "PENEMUAN",
    campus: "Limo",
    area: "Area parkir",
    description:
      "Ditemukan di dekat area parkir dan sudah dititipkan kepada petugas",
    date: "7 Des 2026",
    status: "Tersedia untuk diklaim",
  },
  {
    id: 6,
    title: "Pengisi daya laptop",
    category: "Elektronik",
    code: "ELEKTRONIK",
    icon: "phone",
    kind: "PENEMUAN",
    campus: "Pondok Labu",
    area: "Ruang kelas",
    description:
      "Tertinggal di dekat stopkontak ruang kelas dan sudah dititipkan kepada petugas",
    date: "7 Des 2026",
    status: "Tersedia untuk diklaim",
  },
];
const main = document.querySelector("main");
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const categories =
  '<option value="">Semua kategori</option><option value="ELEKTRONIK">Elektronik</option><option value="KARTU_IDENTITAS">Kartu identitas</option><option value="UMUM">Barang umum</option>';
const campuses =
  '<option value="">Semua kampus</option><option>Pondok Labu</option><option>Limo</option>';
const badge = (r) =>
  `<span class="badge ${r.kind === "KEHILANGAN" ? "lost" : ""}">${r.kind === "PENEMUAN" ? "Ditemukan" : "Dicari pemilik"}</span>`;
const card = (r) =>
  `<a class="report-card" href="#/barang/${r.id}"><div class="card-top">${badge(r)}${icon(r.icon)}</div><p class="report-category">${r.category}</p><h3>${r.title}</h3><p class="report-description">${r.description}</p><div class="report-location">${icon("pin")}${r.campus} / ${r.area}</div><div class="card-bottom"><span>${r.date}</span><span>Lihat detail</span>${icon("arrow")}</div></a>`;
const tabs = (kind = "") =>
  `<div class="tabs" aria-label="Jenis laporan"><button type="button" data-kind="" aria-pressed="${kind === ""}">Semua laporan</button><button type="button" data-kind="PENEMUAN" aria-pressed="${kind === "PENEMUAN"}">Ditemukan</button><button type="button" data-kind="KEHILANGAN" aria-pressed="${kind === "KEHILANGAN"}">Dicari pemilik</button></div>`;
const steps = [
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
];
function searchBand(value = "", campus = "") {
  return `<div class="search-band"><form id="search-form" role="search"><div class="search-field"><label for="search">Barang apa yang kamu cari?</label><input id="search" name="q" value="${escape(value)}" placeholder="Misalnya kartu mahasiswa atau earphone" maxlength="120" /></div><div class="search-field"><label for="campus">Lokasi kampus</label><select id="campus" name="kampus">${campuses}</select></div><button class="button" type="submit">${icon("search")}Cari barang</button></form></div>`;
}
function home() {
  main.innerHTML = `<div class="wrap"><section class="hero" aria-labelledby="home-title"><div class="hero-copy"><p class="eyebrow">BARANG HILANG & TEMUAN DI UPNVJ</p><h1 id="home-title">Yang hilang,<br /><span>kita cari kembali</span></h1><p>Cari barangmu yang tertinggal atau bantu kembalikan barang yang kamu temukan di kampus</p></div><div class="intent-list"><a class="intent" href="#/barang"><span class="intent-icon">${icon("search")}</span><div><h2>Aku kehilangan barang</h2><p>Cek laporan temuan, siapa tahu barangmu sudah ditemukan</p></div><span class="arrow">${icon("arrow")}</span></a><a class="intent" href="#/lapor?jenis=PENEMUAN"><span class="intent-icon">${icon("found")}</span><div><h2>Aku menemukan barang</h2><p>Buat laporan dan titipkan barangnya kepada petugas</p></div><span class="arrow">${icon("arrow")}</span></a></div></section>${searchBand()}<div class="category-shortcuts"><span>Cari berdasarkan kategori</span><a href="#/barang?kategori=KARTU_IDENTITAS">${icon("card")}Kartu identitas</a><a href="#/barang?kategori=ELEKTRONIK">${icon("phone")}Elektronik</a><a href="#/barang?kategori=UMUM">${icon("bag")}Barang umum</a></div><section class="latest" aria-labelledby="latest-title"><div class="section-head"><div><h2 id="latest-title">Kabar barang di kampus</h2><p>Laporan kehilangan dan temuan, di satu tempat</p></div><a class="text-link" href="#/barang">Lihat semua laporan ${icon("arrow")}</a></div>${tabs()}<div class="report-grid" id="home-reports">${reports.slice(0, 3).map(card).join("")}</div><p class="sample-label">Data contoh untuk preview tampilan</p></section></div><section class="how-section"><div class="wrap how-inner"><div class="how-heading"><p class="eyebrow">CARA KERJA FOUNDLY</p><h2>Dari tertinggal<br />sampai kembali</h2><a class="text-link" href="#/panduan">Baca panduannya ${icon("arrow")}</a></div><div class="steps">${steps.map(([n, title, text]) => `<div><span class="step-number">${n}</span><h3>${title}</h3><p>${text}</p></div>`).join("")}</div></div></section><section class="wrap bottom-invite"><div><h2>Belum ketemu barangmu?</h2><p>Buat laporan kehilangan supaya warga kampus bisa ikut membantu</p></div><a class="button outline" href="#/lapor?jenis=KEHILANGAN">Laporkan kehilangan ${icon("arrow")}</a></section>`;
  bindSearch();
  bindTabs((kind) => {
    document.querySelector("#home-reports").innerHTML = reports
      .filter((r) => !kind || r.kind === kind)
      .slice(0, 3)
      .map(card)
      .join("");
  });
}
function bindSearch() {
  document.querySelector("#search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget))
      if (v.trim()) params.set(k, v.trim());
    location.hash = `/barang?${params}`;
  });
}
function bindTabs(callback) {
  document.querySelectorAll("[data-kind]").forEach((button) =>
    button.addEventListener("click", () => {
      document
        .querySelectorAll("[data-kind]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      callback(button.dataset.kind);
    }),
  );
}
function catalog(params) {
  main.innerHTML = `<div class="wrap catalog"><div class="page-intro"><p class="eyebrow">LAPORAN WARGA KAMPUS</p><h1>Cari barangmu di sini</h1><p>Lihat barang yang ditemukan atau bantu cari barang milik warga kampus</p></div>${searchBand(params.get("q") || "")}<div class="catalog-filters"><label for="category" class="eyebrow">FILTER</label><select id="category" aria-label="Kategori barang">${categories}</select><button class="text-link" id="reset-filters" style="background:none;border:0;padding:5px">Reset filter</button><p id="result-count" role="status"></p></div>${tabs(params.get("jenis") || "")}<div id="catalog-results" class="report-grid"></div><p class="sample-label">Seluruh laporan di preview ini adalah data contoh</p></div>`;
  const campus = document.querySelector("#campus");
  campus.value = params.get("kampus") || "";
  const category = document.querySelector("#category");
  category.value = params.get("kategori") || "";
  let kind = params.get("jenis") || "";
  function filter() {
    const query = document
      .querySelector("#search")
      .value.trim()
      .toLocaleLowerCase("id");
    const filtered = reports.filter(
      (r) =>
        (!kind || r.kind === kind) &&
        (!category.value || category.value === r.code) &&
        (!campus.value || campus.value === r.campus) &&
        `${r.title} ${r.description} ${r.area} ${r.category}`
          .toLocaleLowerCase("id")
          .includes(query),
    );
    document.querySelector("#catalog-results").innerHTML = filtered.length
      ? filtered.map(card).join("")
      : '<div class="empty"><h2>Belum ada barang yang sesuai</h2><p>Coba kata kunci lain atau perluas lokasi pencarian</p><a class="button outline" href="#/lapor?jenis=KEHILANGAN">Buat laporan kehilangan</a></div>';
    document.querySelector("#result-count").textContent =
      `${filtered.length} laporan contoh`;
  }
  document.querySelector("#search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    filter();
  });
  campus.addEventListener("change", filter);
  category.addEventListener("change", filter);
  bindTabs((value) => {
    kind = value;
    filter();
  });
  document.querySelector("#reset-filters").addEventListener("click", () => {
    category.value = "";
    campus.value = "";
    kind = "";
    document.querySelector("#search").value = "";
    document
      .querySelectorAll("[data-kind]")
      .forEach((b) => b.setAttribute("aria-pressed", String(!b.dataset.kind)));
    filter();
  });
  filter();
}
function auth(register, params) {
  const next = params.get("next");
  const suffix =
    next?.startsWith("/") && !next.startsWith("//")
      ? `?next=${encodeURIComponent(next)}`
      : "";
  main.innerHTML = `<div class="wrap auth-wrap"><aside class="auth-story"><p class="eyebrow">FOUNDLY / KOMUNITAS UPNVJ</p><h2>Bantu barangnya <span>kembali ke pemilik</span></h2><p>Satu akun untuk melaporkan barang, mengajukan klaim, dan mengikuti proses pengembaliannya</p><div class="auth-story-note">${icon("shield")}<p>Bukti kepemilikan hanya diperiksa oleh pihak yang berwenang dan tidak ditampilkan di daftar barang</p></div></aside><section class="auth-form" aria-labelledby="auth-title"><a class="back-link" href="#/">${icon("back")}Kembali ke beranda</a><h1 id="auth-title">${register ? "Buat akun Foundly" : "Selamat datang kembali"}</h1><p>${register ? "Mulai bantu dan temukan barang di kampus" : "Masuk untuk lanjut ke laporan dan klaimmu"}</p><button class="google-button" type="button" id="google-auth">${google}${register ? "Daftar dengan Google" : "Masuk dengan Google"}</button><p class="auth-hint">${register ? "Punya akun Foundly dengan email yang sama? Masuk dengan password lalu hubungkan Google lewat pengaturan akun" : "Akun password belum terhubung? Masuk dengan email dulu lalu hubungkan Google lewat pengaturan akun"}</p><div class="divider">atau ${register ? "daftar" : "masuk"} dengan email</div><form id="auth-form" aria-label="${register ? "Form pendaftaran" : "Form masuk"}">${register ? '<label class="field">Nama lengkap<input name="nama" placeholder="Nama lengkap kamu" autocomplete="name" maxlength="120" required /></label>' : ""}<label class="field">Email<input name="email" type="email" placeholder="nama@email.com" autocomplete="${register ? "email" : "username"}" maxlength="255" required /></label><label class="field">Password<span class="password-wrap"><input id="password" name="password" type="password" placeholder="${register ? "Buat password minimal 8 karakter" : "Masukkan password kamu"}" autocomplete="${register ? "new-password" : "current-password"}" ${register ? 'minlength="8"' : ""} maxlength="64" required /><button class="show-password" type="button" aria-label="Tampilkan password" aria-pressed="false">${icon("eye")}</button></span>${register ? "<small>Gunakan 8–64 karakter</small>" : ""}</label>${register ? '<label class="checkbox"><input type="checkbox" required /><span>Saya memahami bahwa bukti kepemilikan akan diperiksa oleh pihak yang berwenang</span></label>' : ""}<button class="button" type="submit">${register ? "Buat akun" : "Masuk ke Foundly"}${icon("arrow")}</button></form><p class="auth-switch">${register ? "Sudah punya akun?" : "Belum punya akun?"} <a href="#/${register ? "masuk" : "daftar"}${suffix}">${register ? "Masuk di sini" : "Daftar sekarang"}</a></p>${!register ? '<p class="auth-role">Petugas kampus? <a href="#/masuk?next=%2Fpetugas" id="staff-entry">Gunakan akun petugasmu</a></p>' : ""}</section></div>`;
  document
    .querySelector("#google-auth")
    .addEventListener("click", () =>
      showDialog(
        register ? "Daftar dengan Google" : "Masuk dengan Google",
        "Tombol ini hanya contoh desain dan belum menjalankan login Google / Pada aplikasi utama, kamu tetap masuk lewat tombol resmi Google",
      ),
    );
  document.querySelector("#auth-form").addEventListener("submit", (e) => {
    e.preventDefault();
    e.currentTarget.reset();
    showDialog(
      register ? "Tampilan pendaftaran" : "Tampilan masuk",
      "Form ini hanya simulasi tampilan / Tidak ada akun yang dibuat, data yang dikirim, atau password yang disimpan",
    );
  });
  document.querySelector(".show-password").addEventListener("click", (e) => {
    const password = document.querySelector("#password");
    const visible = password.type === "password";
    password.type = visible ? "text" : "password";
    e.currentTarget.setAttribute("aria-pressed", String(visible));
    e.currentTarget.setAttribute(
      "aria-label",
      visible ? "Sembunyikan password" : "Tampilkan password",
    );
  });
  if (next === "/petugas") {
    document.querySelector(".auth-form>p").textContent =
      "Masuk dengan akun petugas untuk memeriksa klaim dan mencatat penyerahan";
  }
}
function guide() {
  main.innerHTML = `<div class="wrap"><div class="page-intro"><p class="eyebrow">PANDUAN FOUNDLY</p><h1>Biar jelas, dari awal</h1><p>Barang hilang dan temuan di kampus punya alurnya masing-masing</p></div><div class="guide"><section class="guide-item"><span>01</span><div><h2>Kalau kamu kehilangan barang</h2><p>Cari di daftar barang temuan menggunakan kata kunci, kategori, dan lokasi kampus, lalu buat laporan kehilangan kalau barangmu belum ada</p></div></section><section class="guide-item"><span>02</span><div><h2>Kalau kamu menemukan barang</h2><p>Buat laporan temuan dengan ciri umum yang aman ditampilkan, lalu titipkan barang kepada petugas agar klaimnya bisa diperiksa dan disetujui</p></div></section><section class="guide-item"><span>03</span><div><h2>Kalau menemukan barang yang mungkin milikmu</h2><p>Buka detailnya lalu ajukan klaim dengan bukti kepemilikan agar bisa diperiksa petugas, meskipun kamu belum membuat laporan kehilangan</p></div></section><section class="guide-item"><span>04</span><div><h2>Setelah klaim disetujui</h2><p>Setelah mendapat persetujuan, ikuti proses penyerahan dengan petugas sampai penyerahan fisik dicatat dan laporannya ditutup</p></div></section><div class="guide-note">Simpan ciri khusus sebagai bukti privat dan hindari membagikan nomor identitas lengkap atau informasi sensitif di deskripsi publik</div></div></div>`;
}
function reportForm(params) {
  main.innerHTML = `<div class="wrap"><div class="page-intro"><p class="eyebrow">LAPORAN BARU</p><h1>Ceritakan barangnya</h1><p>Mulai dari jenis laporan, ciri umum, dan lokasi kejadiannya</p></div><div class="report-form-layout"><form class="report-form" id="report-form"><label class="field">Kamu ingin melaporkan apa?<select name="jenis" id="report-kind"><option value="KEHILANGAN">Barang yang hilang</option><option value="PENEMUAN">Barang yang ditemukan</option></select></label><label class="field">Nama barang<input name="judul" placeholder="Misalnya earphone putih" maxlength="120" required /></label><label class="field">Kategori<select name="kategori" aria-label="Kategori" required>${categories.replace("Semua kategori", "Pilih kategori")}</select></label><label class="field">Deskripsi untuk publik<textarea name="deskripsi" placeholder="Tulis ciri umum, warna, atau kondisi barang" rows="3" maxlength="1000" required></textarea><small>Hindari nomor identitas dan ciri rahasia yang bisa dipakai sebagai bukti</small></label><div class="form-grid"><label class="field">Kampus<select name="kampus" aria-label="Kampus" required>${campuses.replace("Semua kampus", "Pilih kampus")}</select></label><label class="field">Area atau gedung<input name="area" placeholder="Misalnya perpustakaan" maxlength="120" required /></label></div><div class="form-grid"><label class="field">Tanggal kejadian<input type="date" name="tanggal" required /></label><label class="field">Detail lokasi<input name="detail" placeholder="Misalnya meja baca lantai 2" maxlength="255" required /></label></div><button class="button" type="submit">Coba tampilan laporan ${icon("arrow")}</button><p class="auth-hint">Simulasi desain / Laporan ini tidak diterbitkan</p></form><aside class="form-aside"><h2>Informasi yang cukup,<br />tanpa membuka semuanya</h2><p>Tulis hal yang membantu orang mengenali barangnya dan simpan detail khusus untuk proses verifikasi kepemilikan</p><br /><p>Untuk laporan temuan, titipkan barang kepada petugas agar proses klaim bisa dilanjutkan</p><br /><a class="text-link" href="#/panduan">Baca cara kerja ${icon("arrow")}</a></aside></div></div>`;
  document.querySelector("#report-kind").value =
    params.get("jenis") === "PENEMUAN" ? "PENEMUAN" : "KEHILANGAN";
  document.querySelector("[name=tanggal]").max = new Date().toLocaleDateString(
    "en-CA",
  );
  document.querySelector("#report-form").addEventListener("submit", (e) => {
    e.preventDefault();
    showDialog(
      "Contoh alur laporan",
      "Tampilan form sudah bisa dicoba / Tidak ada laporan yang diterbitkan / Pada aplikasi utama, membuat laporan memerlukan akun Foundly",
    );
  });
}
function detail(id) {
  const r = reports.find((r) => r.id === Number(id));
  if (!r) return notFound();
  main.innerHTML = `<div class="wrap detail"><div class="page-intro"><a class="back-link" href="#/barang">${icon("back")}Kembali ke daftar barang</a><p class="eyebrow">LAPORAN CONTOH / FL-${String(r.id).padStart(3, "0")}</p></div><div class="detail-layout"><section>${badge(r)}<h1>${r.title}</h1><p class="detail-copy">${r.description}</p><dl><div><dt>Kategori</dt><dd>${r.category}</dd></div><div><dt>Kampus</dt><dd>${r.campus}</dd></div><div><dt>Area</dt><dd>${r.area}</dd></div><div><dt>Tanggal laporan</dt><dd>${r.date}</dd></div><div><dt>Status</dt><dd>${r.status}</dd></div></dl><p class="sample-label">Data contoh untuk review desain / Bukan laporan asli</p></section><aside class="claim-panel"><h2>${r.kind === "PENEMUAN" ? "Merasa ini barangmu?" : "Menemukan barang ini?"}</h2><p>${r.kind === "PENEMUAN" ? "Masuk dan ajukan klaim dengan bukti kepemilikan agar bisa diperiksa petugas sebelum barang diserahkan" : "Buat laporan temuan dengan ciri umum dan lokasi kamu menemukannya / Lalu titipkan barang kepada petugas"}</p><a class="button" href="${r.kind === "PENEMUAN" ? "#/masuk?next=%2Fklaim" : "#/lapor?jenis=PENEMUAN"}">${r.kind === "PENEMUAN" ? "Masuk untuk klaim" : "Laporkan temuan"}${icon("arrow")}</a></aside></div></div>`;
}
function showDialog(title, text) {
  document.querySelector("#dialog-title").textContent = title;
  document.querySelector("#dialog-text").textContent = text;
  document.querySelector("dialog").showModal();
}
function notFound() {
  main.innerHTML =
    '<div class="wrap page-intro empty"><h1>Halaman belum tersedia</h1><p>Kembali ke beranda untuk melanjutkan preview</p><a class="button" href="#/">Ke beranda</a></div>';
}
function route() {
  const [path, query] = (location.hash.slice(1) || "/").split("?");
  const params = new URLSearchParams(query);
  document.querySelector("nav").classList.remove("open");
  document.querySelector(".menu-button").setAttribute("aria-expanded", "false");
  document
    .querySelector(".menu-button")
    .setAttribute("aria-label", "Buka menu");
  document.querySelectorAll("[data-nav]").forEach((a) => {
    a.removeAttribute("aria-current");
    if (
      a.dataset.nav === path ||
      (a.dataset.nav === "/barang" && path.startsWith("/barang/"))
    )
      a.setAttribute("aria-current", "page");
  });
  if (path === "/") home();
  else if (path === "/barang") catalog(params);
  else if (path.startsWith("/barang/")) detail(path.split("/")[2]);
  else if (path === "/masuk" || path === "/daftar")
    auth(path === "/daftar", params);
  else if (path === "/panduan") guide();
  else if (path === "/lapor") reportForm(params);
  else notFound();
  const titles = {
    "/": "Beranda",
    "/barang": "Cari barang",
    "/masuk": "Masuk",
    "/daftar": "Daftar",
    "/panduan": "Cara kerja",
    "/lapor": "Buat laporan",
  };
  document.title = `${titles[path] || "Detail barang"} | Foundly — Preview`;
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
document.querySelector(".menu-button").addEventListener("click", (e) => {
  const open = document.querySelector("nav").classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", String(open));
  e.currentTarget.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    document.querySelector("nav").classList.contains("open")
  ) {
    document.querySelector("nav").classList.remove("open");
    document
      .querySelector(".menu-button")
      .setAttribute("aria-expanded", "false");
    document
      .querySelector(".menu-button")
      .setAttribute("aria-label", "Buka menu");
    document.querySelector(".menu-button").focus();
  }
});
document
  .querySelector(".dialog-close")
  .addEventListener("click", () => document.querySelector("dialog").close());
document
  .querySelector(".dialog-done")
  .addEventListener("click", () => document.querySelector("dialog").close());
document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});
window.addEventListener("hashchange", route);
route();
