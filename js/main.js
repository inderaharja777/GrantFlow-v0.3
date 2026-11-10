"use strict";
const seed = [
  {
    id: 1,
    name: "KIP Kuliah",
    applicants: 650,
    admin: 520,
    selected: 340,
    accepted: 200,
    quota: 220,
  },
  {
    id: 2,
    name: "Prestasi Akademik",
    applicants: 300,
    admin: 270,
    selected: 190,
    accepted: 100,
    quota: 100,
  },
  {
    id: 3,
    name: "Bantuan Pendidikan",
    applicants: 200,
    admin: 160,
    selected: 100,
    accepted: 70,
    quota: 80,
  },
  {
    id: 4,
    name: "Kepemimpinan",
    applicants: 100,
    admin: 85,
    selected: 55,
    accepted: 30,
    quota: 35,
  },
];
const KEY = "grantflow_v02_demo";
const el = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const fmt = (n) => new Intl.NumberFormat("id-ID").format(n);
const pct = (a, b) => (b > 0 ? ((100 * a) / b).toFixed(1) : "0,0");
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function load() {
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (
      Array.isArray(x) &&
      x.every((v) => typeof v.id === "number" && typeof v.name === "string")
    )
      return x;
  } catch (e) {}
  return structuredClone(seed);
}

let data = [],
  page = "overview",
  filter = "all",
  editing = null,
  toastTimer;

/* =====================================
   GRANTFLOW - EXPORT DATA BRIDGE
===================================== */

window.grantflowGetExportData = function (scope = "all") {
  if (scope === "filtered") {
    return picked().map((item) => ({ ...item }));
  }

  return data.map((item) => ({ ...item }));
};

/* =====================================
   GRANTFLOW - SUPABASE DATABASE
===================================== */

async function fetchScholarships() {
  try {
    const db = window.grantflowDB;

    if (!db) {
      throw new Error("Supabase belum terhubung.");
    }

    const { data: result, error } = await db
      .from("scholarships")
      .select("*")
      .order("id", { ascending: true });

    if (error) throw error;

    data = result || [];

    console.log("GrantFlow: Supabase data loaded", data);

    render();
  } catch (error) {
    console.error("Supabase Fetch Error:", error);

    if (typeof window.showToast === "function") {
      window.showToast(
        "Gagal mengambil data Supabase.",
        "error",
        "Database Error",
      );
    }
  }
}

/* =====================================
   GRANTFLOW - CREATE SCHOLARSHIP
===================================== */

async function createScholarship(record) {
  try {
    const db = window.grantflowDB;

    if (!db) {
      throw new Error("Supabase belum terhubung.");
    }

    const { data: inserted, error } = await db
      .from("scholarships")
      .insert({
        name: record.name,
        applicants: record.applicants,
        admin: record.admin,
        selected: record.selected,
        accepted: record.accepted,
        quota: record.quota,
      })
      .select()
      .single();

    if (error) throw error;

    await fetchScholarships();

    window.showToast?.(
      "Program berhasil ditambahkan ke Supabase.",
      "success",
      "Berhasil",
    );

    return inserted;
  } catch (error) {
    console.error("Create Scholarship Error:", error);

    window.showToast?.(
      error.message || "Gagal menambahkan program.",
      "error",
      "Database Error",
    );

    return null;
  }
}

/* =====================================
   GRANTFLOW - UPDATE SCHOLARSHIP
===================================== */

async function updateScholarship(id, record) {
  try {
    const db = window.grantflowDB;

    if (!db) {
      throw new Error("Supabase belum terhubung.");
    }

    const { data: updated, error } = await db
      .from("scholarships")
      .update({
        name: record.name,
        applicants: record.applicants,
        admin: record.admin,
        selected: record.selected,
        accepted: record.accepted,
        quota: record.quota,
      })
      .eq("id", id)
      .select("id")
      .single();

    if (error) throw error;

    if (!updated) {
      throw new Error("Data tidak ditemukan atau tidak dapat diedit.");
    }

    editing = null;

    // Ambil ulang data terbaru dari Supabase
    await fetchScholarships();

    window.showToast?.(
      "Perubahan berhasil disimpan ke Supabase.",
      "success",
      "Update Berhasil",
    );

    return true;
  } catch (error) {
    console.error("Update Scholarship Error:", error);

    window.showToast?.(
      error.message || "Gagal memperbarui program.",
      "error",
      "Database Error",
    );

    return false;
  }
}

/* =====================================
   GRANTFLOW - DELETE SCHOLARSHIP
===================================== */

async function deleteScholarship(id) {
  try {
    const db = window.grantflowDB;

    if (!db) {
      throw new Error("Supabase belum terhubung.");
    }

    const { data: deleted, error } = await db
      .from("scholarships")
      .delete()
      .eq("id", id)
      .select("id")
      .single();

    if (error) throw error;

    if (!deleted) {
      throw new Error("Program tidak ditemukan atau tidak boleh dihapus.");
    }

    if (editing === id) editing = null;

    // Muat ulang data dashboard dari Supabase
    await fetchScholarships();

    window.showToast?.(
      "Program berhasil dihapus dari Supabase.",
      "success",
      "Hapus Berhasil",
    );

    return true;
  } catch (error) {
    console.error("Delete Scholarship Error:", error);

    window.showToast?.(
      error.message || "Gagal menghapus program.",
      "error",
      "Database Error",
    );

    return false;
  }
}

/* =====================================
   GRANTFLOW - DELETE CONFIRMATION
===================================== */

function confirmDeleteScholarship(program) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "gf-delete-dialog";

    dialog.innerHTML = `
      <div class="gf-delete-content">
        <div class="gf-delete-icon">✕</div>

        <h2>Hapus Program Beasiswa?</h2>

        <p>
          Apakah Anda yakin ingin menghapus program
          <strong id="gfDeleteName"></strong>?
        </p>

        <div class="gf-delete-warning">
          Data akan dihapus dari Supabase dan tidak
          lagi ditampilkan pada dashboard.
          Tindakan ini tidak dapat dibatalkan
          melalui aplikasi.
        </div>

        <div class="gf-delete-actions">
          <button
            type="button"
            class="gf-delete-cancel">
            Batal
          </button>

          <button
            type="button"
            class="gf-delete-confirm">
            Hapus Program
          </button>
        </div>
      </div>
    `;

    // Menghindari HTML injection dari nama program
    dialog.querySelector("#gfDeleteName").textContent = program.name;

    document.body.appendChild(dialog);

    let settled = false;
    let busy = false;

    function finish(result) {
      if (settled) return;
      settled = true;

      dialog.close();
      dialog.remove();

      resolve(result);
    }

    dialog
      .querySelector(".gf-delete-cancel")
      .addEventListener("click", () => finish(false));

    dialog
      .querySelector(".gf-delete-confirm")
      .addEventListener("click", () => finish(true));

    dialog.addEventListener("cancel", (event) => {
      if (busy) {
        event.preventDefault();
        return;
      }

      event.preventDefault();
      finish(false);
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) finish(false);
    });

    dialog.showModal();
  });
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    toast("Penyimpanan browser tidak tersedia.", "error");
    return false;
  }
}
function toast(text, type = "ok") {
  const t = el("toast");
  t.textContent = text;
  t.style.background = type === "error" ? "#aa3d53" : "#173b79";
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2700);
}
const picked = () =>
  filter === "all" ? data : data.filter((d) => String(d.id) === filter);
function total(rows) {
  return rows.reduce(
    (a, d) => {
      for (const k of ["applicants", "admin", "selected", "accepted", "quota"])
        a[k] += Number(d[k]) || 0;
      return a;
    },
    { applicants: 0, admin: 0, selected: 0, accepted: 0, quota: 0 },
  );
}
function icon(id) {
  return `<svg fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><use href="#ico-${id}"/></svg>`;
}
function counter(
  label,
  value,
  foot,
  iconName,
  suffix = "",
  decimals = 0,
  index = 0,
) {
  return `<article class="card stagger" style="--delay:${index * 65}ms"><div class="kpi-icon">${icon(iconName)}</div><div class="kpi-label">${label}</div><span class="kpi-value count-up" data-count="${value}" data-suffix="${suffix}" data-decimals="${decimals}">0${suffix}</span><div class="kpi-foot">${foot}</div></article>`;
}
function bar(label, value, max, description = "") {
  let target = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return `<div class="bar-row" data-tooltip="${esc(label)}: ${fmt(value)}${description ? " · " + esc(description) : ""}" tabindex="0" aria-label="${esc(label)}: ${fmt(value)}"><span class="bar-label" title="${esc(label)}">${esc(label)}</span><div class="track"><div class="bar" data-width="${target.toFixed(3)}"></div></div><span class="bar-number">${fmt(value)}</span></div>`;
}
function noData(message = "Belum ada data.") {
  return `<p class="empty">${message}</p>`;
}

/* =====================================
   GRANTFLOW - DONUT CHART
===================================== */

function scholarshipDonut(rows) {
  const totalApplicants = rows.reduce((sum, item) => sum + item.applicants, 0);

  if (totalApplicants === 0) {
    return '<p class="empty">Belum ada data pendaftar.</p>';
  }

  const colors = ["#175CD3", "#328BFF", "#65C7FF", "#A1C4EF"];

  let currentPercent = 0;

  const segments = rows.map((item, index) => {
    const percentage = (item.applicants / totalApplicants) * 100;

    const start = currentPercent;
    currentPercent += percentage;

    return {
      name: item.name,
      value: item.applicants,
      percentage,
      start,
      end: currentPercent,
      color: colors[index % colors.length],
    };
  });

  const gradient = segments
    .map((segment) => {
      return `${segment.color} ${segment.start}% ${segment.end}%`;
    })
    .join(", ");

  return `
    <div class="donut-layout">

      <div class="donut-chart"
           role="img"
           aria-label="Distribusi jumlah pendaftar"
           style="--donut-gradient:
             conic-gradient(${gradient})">

        <div class="donut-center">
          <strong class="count-up"
                  data-count="${totalApplicants}">
            0
          </strong>
          <span>Total Pendaftar</span>
        </div>
      </div>

      <div class="donut-legend">
        ${segments
          .map(
            (segment) => `
          <div class="legend-item"
     tabindex="0"
     data-tooltip="${esc(segment.name)}: ${fmt(segment.value)} pendaftar (${segment.percentage.toFixed(1)}%)">

            <span class="legend-dot"
                  style="background:${segment.color}">
            </span>

            <span class="legend-name">
              ${esc(segment.name)}
            </span>

            <strong>
              ${segment.percentage.toFixed(1)}%
            </strong>

          </div>
        `,
          )
          .join("")}
      </div>

    </div>
  `;
}

function overview() {
  const rows = picked();
  const t = total(rows);
  const max = Math.max(1, ...rows.map((d) => d.applicants));

  return `
    <!-- HERO -->
    <section class="hero page-enter">
      <div>
        <div class="hero-tag">Welcome to GrantFlow ✦</div>
        <h2>Scholarship insights, made simple.</h2>
        <p>
          Pantau performa program beasiswa, analisis proses
          seleksi, dan temukan insight penting dalam satu dashboard.
        </p>
      </div>
    </section>

    <!-- KPI CARDS -->
    <div class="card-grid">

      ${counter(
        "Total Pendaftar",
        t.applicants,
        "Jumlah pendaftaran tercatat",
        "users",
        "",
        0,
        0,
      )}

      ${counter(
        "Lolos Administrasi",
        t.admin,
        pct(t.admin, t.applicants) + "% dari pendaftar",
        "check",
        "",
        0,
        1,
      )}

      ${counter(
        "Penerima Beasiswa",
        t.accepted,
        pct(t.accepted, t.applicants) + "% tingkat penerimaan",
        "cap",
        "",
        0,
        2,
      )}

      ${counter(
        "Keterisian Kuota",
        t.quota ? (100 * t.accepted) / t.quota : 0,
        fmt(t.accepted) + " dari " + fmt(t.quota) + " kuota",
        "chart",
        "%",
        1,
        3,
      )}

    </div>

    <!-- ANALYTICS CHARTS -->
    <div class="panel-grid">

      <section class="card stagger" style="--delay:250ms">
        <h3 class="panel-title">
          Distribusi Pendaftar
        </h3>
        <p class="panel-sub">
          Persentase pendaftar berdasarkan program beasiswa.
        </p>

        ${scholarshipDonut(rows)}
      </section>

      <section class="card stagger" style="--delay:300ms">
        <h3 class="panel-title">
          Pendaftar per Program
        </h3>
        <p class="panel-sub">
          Perbandingan jumlah pendaftar setiap beasiswa.
        </p>

        ${
          rows.length
            ? rows.map((d) => bar(d.name, d.applicants, max)).join("")
            : noData()
        }
      </section>

    </div>

    <!-- INSIGHTS -->
    <section class="card stagger"
      style="--delay:350ms; margin-top:20px">

      <h3 class="panel-title">Quick Insights ✦</h3>
      <p class="panel-sub">
        Ringkasan otomatis berdasarkan statistik beasiswa.
      </p>

      <div class="grantflow-insights">

        <div class="insight">
          <strong>↗ Tingkat Penerimaan</strong>
          <p>
            ${pct(t.accepted, t.applicants)}% peserta diterima,
            yaitu ${fmt(t.accepted)} dari
            ${fmt(t.applicants)} pendaftar.
          </p>
        </div>

        <div class="insight">
          <strong>◈ Ketersediaan Kuota</strong>
          <p>
            ${fmt(Math.max(0, t.quota - t.accepted))}
            kuota belum terisi dari total
            ${fmt(t.quota)} kuota tersedia.
          </p>
        </div>

      </div>

      <div class="actions">
        <button class="btn btn-primary" data-go="funnel">
          Lihat Selection Funnel →
        </button>
      </div>

    </section>
  `;
}

/* =========================================
   GRANTFLOW - SCHOLARSHIP ANALYSIS
========================================= */

function scholarship() {
  const rows = picked();
  const t = total(rows);

  // Menghitung persentase penerimaan dan kuota
  const programs = rows.map((d) => ({
    ...d,
    acceptanceRate: d.applicants > 0 ? (d.accepted / d.applicants) * 100 : 0,
    quotaRate: d.quota > 0 ? (d.accepted / d.quota) * 100 : 0,
  }));

  // Program dengan tingkat penerimaan tertinggi
  const bestAcceptance = [...programs]
    .filter((d) => d.applicants > 0)
    .sort((a, b) => b.acceptanceRate - a.acceptanceRate)[0];

  // Program dengan keterisian kuota tertinggi
  const bestQuota = [...programs]
    .filter((d) => d.quota > 0)
    .sort((a, b) => b.quotaRate - a.quotaRate)[0];

  return `
    <!-- SUMMARY CARDS -->
    <div class="card-grid">

      ${counter(
        "Total Program",
        rows.length,
        "Program beasiswa yang ditampilkan",
        "cap",
        "",
        0,
        0,
      )}

      ${counter(
        "Total Pendaftar",
        t.applicants,
        "Seluruh program terpilih",
        "users",
        "",
        0,
        1,
      )}

      ${counter(
        "Total Penerima",
        t.accepted,
        "Peserta yang dinyatakan diterima",
        "check",
        "",
        0,
        2,
      )}

      ${counter(
        "Total Kuota",
        t.quota,
        "Kapasitas seluruh program",
        "chart",
        "",
        0,
        3,
      )}

    </div>

    <!-- COMPARISON CHARTS -->
    <div class="panel-grid">

      <section class="card stagger"
        style="--delay:200ms">

        <h3 class="panel-title">
          Tingkat Penerimaan
        </h3>

        <p class="panel-sub">
          Persentase penerima dibandingkan jumlah pendaftar.
        </p>

        ${
          programs.length
            ? programs
                .map(
                  (d) => `
              <div class="comparison-item"
                tabindex="0"
                data-tooltip="${esc(d.name)}:
                  ${fmt(d.accepted)} dari
                  ${fmt(d.applicants)} pendaftar diterima">

                <div class="comparison-top">
                  <span>${esc(d.name)}</span>
                  <strong>
                    ${d.acceptanceRate.toFixed(1)}%
                  </strong>
                </div>

                <div class="comparison-track">
                  <div class="comparison-fill"
                    data-width="${d.acceptanceRate.toFixed(3)}">
                  </div>
                </div>

              </div>
            `,
                )
                .join("")
            : noData()
        }

      </section>

      <section class="card stagger"
        style="--delay:270ms">

        <h3 class="panel-title">
          Keterisian Kuota
        </h3>

        <p class="panel-sub">
          Persentase kuota yang telah terisi per program.
        </p>

        ${
          programs.length
            ? programs
                .map(
                  (d) => `
              <div class="comparison-item"
                tabindex="0"
                data-tooltip="${esc(d.name)}:
                  ${fmt(d.accepted)} dari
                  ${fmt(d.quota)} kuota terisi">

                <div class="comparison-top">
                  <span>${esc(d.name)}</span>
                  <strong>
                    ${d.quotaRate.toFixed(1)}%
                  </strong>
                </div>

                <div class="comparison-track">
                  <div class="comparison-fill turquoise"
                    data-width="${d.quotaRate.toFixed(3)}">
                  </div>
                </div>

              </div>
            `,
                )
                .join("")
            : noData()
        }

      </section>

    </div>

    <!-- ANALYTICAL INSIGHTS -->
    <section class="card stagger"
      style="--delay:340ms; margin-bottom:18px">

      <h3 class="panel-title">
        Scholarship Insights ✦
      </h3>

      <p class="panel-sub">
        Temuan otomatis berdasarkan statistik yang tersedia.
      </p>

      <div class="scholarship-insights">

        <div class="insight">
          <strong>↗ Tingkat Penerimaan Tertinggi</strong>
          <p>
            ${
              bestAcceptance
                ? `${esc(bestAcceptance.name)} memiliki tingkat
                 penerimaan ${bestAcceptance.acceptanceRate.toFixed(1)}%.`
                : "Belum ada data penerimaan."
            }
          </p>
        </div>

        <div class="insight">
          <strong>◈ Keterisian Kuota Tertinggi</strong>
          <p>
            ${
              bestQuota
                ? `${esc(bestQuota.name)} telah menggunakan
                 ${bestQuota.quotaRate.toFixed(1)}% kuotanya.`
                : "Belum ada data kuota."
            }
          </p>
        </div>

      </div>
    </section>

    <!-- DETAIL TABLE -->
    <section class="card stagger"
      style="--delay:410ms">

      <h3 class="panel-title">
        Detail Program Beasiswa
      </h3>

      <p class="panel-sub">
        Statistik lengkap berdasarkan filter yang aktif.
      </p>

      <div class="table-scroll">
        <table class="data-table">

          <thead>
            <tr>
              <th>Program</th>
              <th>Pendaftar</th>
              <th>Lolos Adm.</th>
              <th>Lolos Seleksi</th>
              <th>Penerima</th>
              <th>Kuota</th>
              <th>Penerimaan</th>
            </tr>
          </thead>

          <tbody>
            ${
              programs
                .map(
                  (d) => `
              <tr>
                <td><strong>${esc(d.name)}</strong></td>
                <td>${fmt(d.applicants)}</td>
                <td>${fmt(d.admin)}</td>
                <td>${fmt(d.selected)}</td>
                <td>${fmt(d.accepted)}</td>
                <td>${fmt(d.quota)}</td>
                <td>
                  <span class="badge">
                    ${d.acceptanceRate.toFixed(1)}%
                  </span>
                </td>
              </tr>
            `,
                )
                .join("") ||
              `
              <tr>
                <td colspan="7">Belum ada data beasiswa.</td>
              </tr>
            `
            }
          </tbody>

        </table>
      </div>
    </section>
  `;
}

function funnel() {
  const t = total(picked());

  const steps = [
    { label: "Pendaftar", value: t.applicants },
    { label: "Lolos Administrasi", value: t.admin },
    { label: "Lolos Seleksi", value: t.selected },
    { label: "Penerima Beasiswa", value: t.accepted },
  ];

  const drops = steps.slice(1).map((step, i) => ({
    from: steps[i].label,
    to: step.label,
    loss: steps[i].value - step.value,
  }));

  const biggestDrop = [...drops].sort((a, b) => b.loss - a.loss)[0];

  const funnelVisual = steps
    .map((step, i) => {
      const overallRate =
        t.applicants > 0 ? (step.value / t.applicants) * 100 : 0;

      // Lebar bertingkat supaya seluruh tahap tetap terbaca
      const width = 100 - i * 13;

      const dropInfo =
        i < steps.length - 1
          ? `
        <div class="gf-funnel-transition">
          <span class="gf-funnel-arrow">↓</span>
          <span>
            ${fmt(Math.max(0, step.value - steps[i + 1].value))}
            peserta berkurang
          </span>
        </div>
      `
          : "";

      return `
      <div class="gf-funnel-stage-wrap">
        <div class="gf-funnel-stage gf-funnel-stage-${i + 1}"
             style="--stage-width:${width}%">

          <div class="gf-funnel-stage-label">
            ${step.label}
          </div>

          <div class="gf-funnel-stage-number">
            ${fmt(step.value)}
          </div>

          <div class="gf-funnel-stage-percent">
            ${overallRate.toFixed(1)}% dari pendaftar
          </div>
        </div>

        ${dropInfo}
      </div>
    `;
    })
    .join("");

  return `
    <div class="card-grid">
      ${steps
        .map((step, i) =>
          counter(
            step.label,
            step.value,
            i === 0
              ? "Basis seluruh peserta"
              : pct(step.value, steps[i - 1].value) + "% dari tahap sebelumnya",
            ["users", "check", "chart", "cap"][i],
            "",
            0,
            i,
          ),
        )
        .join("")}
    </div>

    <div class="panel-grid">

      <section class="card stagger gf-funnel-panel"
               style="--delay:200ms">

        <h3 class="panel-title">
          Selection Funnel
        </h3>

        <p class="panel-sub">
          Perjalanan peserta dari pendaftaran
          hingga penerimaan beasiswa.
        </p>

        <div class="gf-funnel-visual"
             role="group"
             aria-label="Tahapan seleksi beasiswa">

          ${funnelVisual}

        </div>

        <p class="gf-funnel-note">
          Persentase dihitung terhadap total pendaftar.
          Jumlah peserta mengikuti data Supabase
          dan filter program yang aktif.
        </p>

      </section>

      <section class="card stagger"
               style="--delay:280ms">

        <h3 class="panel-title">
          Funnel Insights
        </h3>

        <p class="panel-sub">
          Identifikasi tahap dengan penurunan terbesar.
        </p>

        <div class="insight">
          <strong>Penurunan Peserta Terbesar</strong>
          <p>
            ${
              t.applicants && biggestDrop
                ? `${biggestDrop.from} → ${biggestDrop.to}:
                 ${fmt(biggestDrop.loss)}
                 peserta tidak melanjutkan.`
                : "Belum ada data untuk dianalisis."
            }
          </p>
        </div>

        <div class="insight">
          <strong>Overall Acceptance</strong>
          <p>
            ${pct(t.accepted, t.applicants)}%
            dari total pendaftar akhirnya
            menerima beasiswa.
          </p>
        </div>

      </section>

    </div>
  `;
}

function input(name, label, type = "number") {
  return `<div class="field"><label for="${name}">${label}</label><input name="${name}" id="${name}" type="${type}" ${type === "number" ? 'min="0" step="1"' : ""} required></div>`;
}
function manage() {
  return `<section class="card page-enter" style="margin-bottom:18px"><div class="section-top"><div><h3 class="panel-title">${editing === null ? "Tambah Program Beasiswa" : "Edit Program Beasiswa"}</h3><p class="panel-sub">Isi jumlah peserta per tahap. Data disimpan di browser ini.</p></div></div><form id="dataForm"><div class="form-grid">${input("name", "Nama Program", "text")}${input("applicants", "Total Pendaftar")}${input("admin", "Lolos Administrasi")}${input("selected", "Lolos Seleksi")}${input("accepted", "Penerima Beasiswa")}${input("quota", "Kuota Penerima")}</div><div class="actions"><button class="btn btn-primary" type="submit">${editing === null ? "Simpan Program" : "Simpan Perubahan"}</button><button class="btn btn-ghost" id="cancelEdit" type="button">Batal / Bersihkan</button></div><p class="form-notice" id="formNotice" role="status"></p></form></section><section class="card stagger" style="--delay:120ms"><div class="section-top"><div><h3 class="panel-title">Data Beasiswa</h3><p class="panel-sub">Edit, hapus, atau unduh data simulasi.</p>
<div class="gf-search-area">
  <svg
    class="gf-search-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7"></circle>
    <path d="m20 20-4-4"></path>
  </svg>

  <input
    type="search"
    id="searchScholarship"
    placeholder="Cari program beasiswa..."
    autocomplete="off"
    aria-label="Cari program beasiswa"
  />
</div>
</div><div class="actions"><button class="btn" id="exportCsv">↓ Export CSV</button><button class="btn btn-ghost" id="resetDemo">Reset Demo</button></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Program</th><th>Pendaftar</th><th>Lolos Adm.</th><th>Lolos Seleksi</th><th>Penerima</th><th>Kuota</th><th>Aksi</th></tr></thead><tbody>${data.map((d) => `<tr><td><strong>${esc(d.name)}</strong></td><td>${fmt(d.applicants)}</td><td>${fmt(d.admin)}</td><td>${fmt(d.selected)}</td><td>${fmt(d.accepted)}</td><td>${fmt(d.quota)}</td><td><button class="btn btn-small" data-edit="${d.id}">Edit</button> <button class="btn btn-danger btn-small" data-delete="${d.id}">Hapus</button></td></tr>`).join("") || '<tr><td colspan="7">Belum ada program.</td></tr>'}</tbody></table></div></section>`;
}
function ai() {
  return `<section class="card page-enter" style="max-width:920px"><div class="section-top"><div><h3 class="panel-title">✦ GrantFlow Assistant</h3><p class="panel-sub">Asisten AI GrantFlow menggunakan Gemini dan data beasiswa dari Supabase.</p></div><span class="pill">Demo Chat</span></div><div class="chat-messages" id="chatMessages" role="log" aria-label="Percakapan"><div class="chat-bubble bot">Hai! Aku GrantFlow Assistant versi demo. Aku bisa menjelaskan total pendaftar, tingkat penerimaan, sisa kuota, dan program paling diminati berdasarkan filter yang aktif.</div></div><div class="suggestions"><button data-question="Berapa total pendaftar?">Total pendaftar</button><button data-question="Beasiswa mana yang paling diminati?">Paling diminati</button><button data-question="Berapa sisa kuota?">Sisa kuota</button><button data-question="Bagaimana tingkat penerimaan?">Tingkat penerimaan</button></div><form class="chat-form" id="chatForm"><input id="chatInput" aria-label="Pertanyaan" placeholder="Tanya tentang statistik beasiswa..." required maxlength="400"><button class="btn btn-primary" type="submit">Kirim →</button></form></section>`;
}
const titles = {
  overview: [
    "Dashboard Overview",
    "Pantau perkembangan dan performa program beasiswa.",
  ],
  scholarships: ["Scholarships", "Perbandingan antarprogram beasiswa."],
  funnel: [
    "Selection Funnel",
    "Analisis tahapan seleksi dan pergerakan peserta.",
  ],
  manage: ["Manage Data", "Kelola statistik program beasiswa."],
  ai: ["AI Assistant", "Asisten analisis sederhana berdasarkan data."],
};
function updateFilter() {
  const s = el("programFilter");
  if (filter !== "all" && !data.some((d) => String(d.id) === filter))
    filter = "all";
  s.replaceChildren();
  const all = document.createElement("option");
  all.value = "all";
  all.textContent = "Semua Beasiswa";
  s.append(all);
  data.forEach((d) => {
    const o = document.createElement("option");
    o.value = d.id;
    o.textContent = d.name;
    s.append(o);
  });
  s.value = filter;
}

function render() {
  updateFilter();

  // Atur tombol Export berdasarkan halaman aktif
  window.grantflowSyncExportButton?.(page);

  el("pageTitle").textContent = titles[page][0];

  el("pageDescription").textContent = titles[page][1];
  el("crumb").textContent = titles[page][0];

  document.querySelectorAll(".nav-btn").forEach((b) => {
    const isActive = b.dataset.page === page;

    b.classList.toggle("active", isActive);

    if (isActive) {
      b.setAttribute("aria-current", "page");
    } else {
      b.removeAttribute("aria-current");
    }

    b.disabled = false;
    b.removeAttribute("title");
  });

  el("pageContent").innerHTML = {
    overview,
    scholarships: scholarship,
    funnel,
    manage,
    ai,
  }[page]();
  if (page === "manage" && editing !== null) {
    const d = data.find((r) => r.id === editing);
    if (d)
      for (const k of [
        "name",
        "applicants",
        "admin",
        "selected",
        "accepted",
        "quota",
      ])
        el(k).value = d[k];
  }

  requestAnimationFrame(() => {
    animateCounters();
    animateBars();
    animateComparisonCharts();
  });
}
function navigate(to) {
  if (!titles[to]) return;
  page = to;
  editing = null;
  closeMenu();
  render();
  window.scrollTo({ top: 0, behavior: reduced() ? "instant" : "smooth" });
}
function animateCounters() {
  document.querySelectorAll(".count-up").forEach((node) => {
    const target = Number(node.dataset.count),
      dec = Number(node.dataset.decimals) || 0,
      suffix = node.dataset.suffix || "",
      f = new Intl.NumberFormat("id-ID", {
        minimumFractionDigits: dec,
        maximumFractionDigits: dec,
      });
    if (!Number.isFinite(target)) return;
    if (reduced()) {
      node.textContent = f.format(target) + suffix;
      return;
    }
    const duration = 1250,
      start = performance.now();
    function tick(t) {
      if (!node.isConnected) return;
      const p = Math.min(1, (t - start) / duration),
        e = 1 - Math.pow(1 - p, 4);
      node.textContent = f.format(target * e) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}
function animateBars() {
  document.querySelectorAll(".bar").forEach((node, i) => {
    if (reduced()) {
      node.style.width = node.dataset.width + "%";
      return;
    }
    setTimeout(
      () => {
        if (node.isConnected) node.style.width = node.dataset.width + "%";
      },
      80 + i * 75,
    );
  });
}

function animateComparisonCharts() {
  const bars = document.querySelectorAll(".comparison-fill");

  bars.forEach((bar, index) => {
    const target = Number(bar.dataset.width) || 0;
    const width = Math.max(0, Math.min(100, target));

    if (reduced()) {
      bar.style.width = width + "%";
      return;
    }

    bar.style.width = "0%";

    setTimeout(
      () => {
        if (bar.isConnected) {
          bar.style.width = width + "%";
        }
      },
      120 + index * 90,
    );
  });
}

const tooltip = el("tooltip");
function moveTip(e) {
  const x = Math.min(innerWidth - 240, e.clientX + 15),
    y = Math.max(8, Math.min(innerHeight - 60, e.clientY - 44));
  tooltip.style.left = Math.max(6, x) + "px";
  tooltip.style.top = y + "px";
}
function hideTip() {
  tooltip.classList.remove("visible");
}
document.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  const c = e.target.closest(".card");
  if (c) {
    const r = c.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    c.style.setProperty("--mx", x + "px");
    c.style.setProperty("--my", y + "px");
    c.style.setProperty("--lit", "1");
    if (!reduced() && matchMedia("(pointer:fine)").matches) {
      const ry = (x / r.width - 0.5) * 3,
        rx = (0.5 - y / r.height) * 3;
      c.style.setProperty("--rx", rx + "deg");
      c.style.setProperty("--ry", ry + "deg");
    }
  }
  const bar = e.target.closest("[data-tooltip]");
  if (bar) {
    tooltip.textContent = bar.dataset.tooltip;
    tooltip.classList.add("visible");
    moveTip(e);
  } else hideTip();
});
document.addEventListener("pointerout", (e) => {
  const c = e.target.closest(".card");
  if (c && !c.contains(e.relatedTarget)) {
    c.style.setProperty("--lit", "0");
    c.style.setProperty("--rx", "0deg");
    c.style.setProperty("--ry", "0deg");
  }
  const bar = e.target.closest("[data-tooltip]");
  if (bar && !bar.contains(e.relatedTarget)) hideTip();
});
document.addEventListener("focusin", (e) => {
  const b = e.target.closest("[data-tooltip]");
  if (b) {
    tooltip.textContent = b.dataset.tooltip;
    tooltip.classList.add("visible");
    const r = b.getBoundingClientRect();
    tooltip.style.left = Math.max(6, Math.min(innerWidth - 240, r.left)) + "px";
    tooltip.style.top = Math.max(6, r.top - 45) + "px";
  }
});
document.addEventListener("focusout", (e) => {
  if (e.target.closest("[data-tooltip]")) hideTip();
});
function closeMenu() {
  el("sidebar").classList.remove("open");
  el("overlay").classList.remove("show");
  el("menuToggle").setAttribute("aria-expanded", "false");
}
el("menuToggle").addEventListener("click", () => {
  const open = el("sidebar").classList.toggle("open");
  el("overlay").classList.toggle("show", open);
  el("menuToggle").setAttribute("aria-expanded", String(open));
});
el("overlay").addEventListener("click", closeMenu);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});

document.querySelectorAll(".nav-btn").forEach((b) => {
  b.addEventListener("click", () => {
    navigate(b.dataset.page);
  });
});

el("programFilter").addEventListener("change", (e) => {
  filter = e.target.value;
  render();
});
function answer(q) {
  const t = total(picked()),
    rows = picked(),
    s = q.toLowerCase();
  if (/paling|terbanyak|diminati|tertinggi/.test(s)) {
    if (!rows.length) return "Belum ada data program.";
    const a = [...rows].sort((a, b) => b.applicants - a.applicants)[0];
    return `${a.name} memiliki pendaftar terbanyak pada filter ini: ${fmt(a.applicants)} orang.`;
  }
  if (/kuota|kursi/.test(s))
    return `Total kuota ${fmt(t.quota)} kursi; sudah terisi ${fmt(t.accepted)} dan tersisa ${fmt(Math.max(0, t.quota - t.accepted))} kursi.`;
  if (/penerimaan|diterima|penerima|lulus/.test(s))
    return `${fmt(t.accepted)} dari ${fmt(t.applicants)} pendaftar menerima beasiswa, atau sekitar ${pct(t.accepted, t.applicants)}%.`;
  if (/daftar|pendaftar|total/.test(s))
    return `Total pendaftar pada filter sekarang adalah ${fmt(t.applicants)} orang di ${rows.length} program.`;
  return 'Saat ini aku masih asisten demo. Coba tanyakan "total pendaftar", "paling diminati", "sisa kuota", atau "tingkat penerimaan".';
}

async function sendChat(q) {
  const messages = document.getElementById("chatMessages");
  if (!messages || !q.trim()) return;

  const addMessage = (text, sender) => {
    const div = document.createElement("div");
    div.className = "msg " + sender;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  };

  addMessage(q, "user");
  const bot = addMessage("Sedang menganalisis data...", "bot");

  try {
    const reply = await window.grantflowAskN8n(q);
    bot.textContent = reply;
  } catch (error) {
    console.error("GrantFlow AI:", error);
    bot.textContent = "Maaf, AI belum bisa menjawab. " + error.message;
  }

  messages.scrollTop = messages.scrollHeight;
}

function csvExport() {
  const cols = [
    "id",
    "name",
    "applicants",
    "admin",
    "selected",
    "accepted",
    "quota",
  ];
  const quote = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  const rows = [
    cols.join(","),
    ...data.map((d) => cols.map((c) => quote(d[c])).join(",")),
  ];
  const blob = new Blob(["\ufeff" + rows.join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
    url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "grantflow-data.csv";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("CSV berhasil diunduh.");
}

/* PENCARIAN PROGRAM BEASISWA */

el("pageContent").addEventListener("input", (e) => {
  if (e.target.id !== "searchScholarship") return;

  const keyword = e.target.value.toLowerCase();

  document.querySelectorAll(".data-table tbody tr").forEach((row) => {
    const name = row.cells[0]?.textContent.toLowerCase() || "";

    row.style.display = name.includes(keyword) ? "" : "none";
  });
});

el("pageContent").addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.go) {
    navigate(b.dataset.go);
    return;
  }
  if (b.dataset.edit) {
    editing = Number(b.dataset.edit);
    render();
    el("dataForm").scrollIntoView({
      behavior: reduced() ? "instant" : "smooth",
    });
    return;
  }

  if (b.dataset.delete) {
    const id = Number(b.dataset.delete);

    const program = data.find((item) => item.id === id);

    if (!program) {
      window.showToast?.("Program tidak ditemukan.", "error", "Gagal");
      return;
    }

    // Tampilkan popup konfirmasi
    const confirmed = await confirmDeleteScholarship(program);

    if (!confirmed) return;

    // Mencegah tombol diklik berulang saat proses
    b.disabled = true;

    try {
      const success = await deleteScholarship(id);

      if (!success) return;
    } finally {
      if (b.isConnected) b.disabled = false;
    }

    return;
  }

  if (b.id === "cancelEdit") {
    editing = null;
    render();
    return;
  }
  if (b.id === "exportCsv") {
    csvExport();
    return;
  }
  if (b.id === "resetDemo") {
    if (
      confirm(
        "Kembalikan semua data demo awal? Data yang Anda ubah akan ditimpa.",
      )
    ) {
      data = structuredClone(seed);
      editing = null;
      filter = "all";
      save();
      render();
      toast("Data demo dipulihkan.");
    }
    return;
  }
  if (b.dataset.question) {
    sendChat(b.dataset.question);
    return;
  }
});
el("pageContent").addEventListener("submit", async (e) => {
  if (e.target.id === "chatForm") {
    e.preventDefault();
    const i = el("chatInput"),
      q = i.value.trim();
    if (q) {
      sendChat(q);
      i.value = "";
      i.focus();
    }
    return;
  }
  if (e.target.id !== "dataForm") return;
  e.preventDefault();
  const f = new FormData(e.target),
    rec = {
      id: editing ?? Date.now(),
      name: String(f.get("name") || "").trim(),
    };
  for (const k of ["applicants", "admin", "selected", "accepted", "quota"])
    rec[k] = Number(f.get(k));
  const nums = ["applicants", "admin", "selected", "accepted", "quota"].map(
    (k) => rec[k],
  );
  const good =
    rec.name.length > 0 &&
    nums.every((n) => Number.isSafeInteger(n) && n >= 0) &&
    rec.applicants >= rec.admin &&
    rec.admin >= rec.selected &&
    rec.selected >= rec.accepted &&
    rec.quota >= rec.accepted;
  const note = el("formNotice");
  if (!good) {
    note.textContent =
      "Data harus bilangan bulat ≥ 0. Pendaftar ≥ Administrasi ≥ Seleksi ≥ Penerima dan Kuota ≥ Penerima.";
    note.classList.remove("ok");
    return;
  }
  if (
    data.some(
      (d) =>
        d.name.toLowerCase() === rec.name.toLowerCase() && d.id !== editing,
    )
  ) {
    note.textContent = "Nama program sudah digunakan.";
    note.classList.remove("ok");
    return;
  }

  if (editing === null) {
    // TAMBAH PROGRAM
    const result = await createScholarship(rec);

    if (!result) return;

    editing = null;
    render();
  } else {
    // EDIT PROGRAM
    const success = await updateScholarship(editing, rec);

    if (!success) return;
  }
});

fetchScholarships();
