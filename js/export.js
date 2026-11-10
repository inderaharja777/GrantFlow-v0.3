"use strict";

/* =====================================
   GRANTFLOW EXPORT SYSTEM
   PDF + EXCEL
===================================== */

(function initGrantFlowExport() {
  const notify = (message, type = "success") => {
    if (typeof window.showToast === "function") {
      window.showToast(
        message,
        type,
        type === "error" ? "Export Gagal" : "GrantFlow Export",
      );
    } else {
      console.log(message);
    }
  };

  // Mengambil data yang digunakan dashboard

  function getExportRows(scope) {
    if (typeof window.grantflowGetExportData !== "function") {
      throw new Error("Data dashboard belum siap. Coba refresh halaman.");
    }

    return window.grantflowGetExportData(scope);
  }

  function total(rows) {
    return rows.reduce(
      (sum, item) => {
        for (const key of [
          "applicants",
          "admin",
          "selected",
          "accepted",
          "quota",
        ]) {
          sum[key] += Number(item[key]) || 0;
        }

        return sum;
      },
      {
        applicants: 0,
        admin: 0,
        selected: 0,
        accepted: 0,
        quota: 0,
      },
    );
  }

  const formatNumber = (value) => Number(value).toLocaleString("id-ID");

  const rate = (a, b) => (b > 0 ? ((100 * a) / b).toFixed(1) + "%" : "0%");

  function fileName(extension) {
    const date = new Date().toISOString().slice(0, 10);
    return `GrantFlow_Report_${date}.${extension}`;
  }

  // ===================================
  // TOMBOL EXPORT
  // ===================================

  const header = document.querySelector(".head");

  if (!header) return;

  const exportButton = document.createElement("button");
  exportButton.type = "button";
  exportButton.className = "gf-export-btn";
  exportButton.textContent = "↓ Export Report";
  header.appendChild(exportButton);

  /* Mengatur tombol Export berdasarkan halaman */

  window.grantflowSyncExportButton = function (page) {
    if (page === "ai") {
      // Benar-benar keluarkan tombol dari HTML
      exportButton.remove();
    } else {
      // Pasang kembali saat membuka halaman lain
      if (!exportButton.isConnected) {
        header.appendChild(exportButton);
      }
    }
  };

  // ===================================
  // POPUP EXPORT
  // ===================================

  const dialog = document.createElement("dialog");
  dialog.className = "gf-export-dialog";

  dialog.innerHTML = `
    <div class="gf-export-inner">

      <div class="gf-export-header">
        <div>
          <h2>Export Report</h2>
          <p>Unduh laporan analisis beasiswa GrantFlow.</p>
        </div>
        <button type="button"
          class="gf-export-close"
          aria-label="Tutup"
          id="gfExportClose">×</button>
      </div>

      <form id="gfExportForm">

        <label class="gf-export-label">
          Pilih Format
        </label>

        <div class="gf-export-options">

          <label class="gf-export-choice">
            <input type="radio"
                   name="format"
                   value="pdf"
                   checked>
            <span>
              <strong>📄 PDF Report</strong>
              <small>Laporan visual dan tabel siap cetak.</small>
            </span>
          </label>

          <label class="gf-export-choice">
            <input type="radio"
                   name="format"
                   value="xlsx">
            <span>
              <strong>📊 Excel</strong>
              <small>Spreadsheet terformat dan editable.</small>
            </span>
          </label>

        </div>

        <label class="gf-export-label"
               for="gfExportScope">
          Cakupan Data
        </label>

        <select class="gf-export-scope"
                id="gfExportScope">
          <option value="all">Semua Program Beasiswa</option>
          <option value="filtered">Sesuai Filter Dashboard</option>
        </select>

        <div class="gf-export-info">
          Laporan mencakup ringkasan statistik,
          perbandingan program, data seleksi,
          tingkat penerimaan, dan penggunaan kuota.
          Semua data merupakan simulasi.
        </div>

        <button class="gf-export-submit"
                type="submit">
          Download Report
        </button>

      </form>
    </div>
  `;

  document.body.appendChild(dialog);

  exportButton.addEventListener("click", () => {
    dialog.showModal();
  });

  dialog
    .querySelector("#gfExportClose")
    .addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // ===================================
  // PDF REPORT
  // ===================================

  function exportPDF(rows) {
    if (!window.jspdf) {
      throw new Error("Library PDF belum dimuat.");
    }

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF("p", "mm", "a4");
    const t = total(rows);

    // Header biru
    pdf.setFillColor(23, 92, 211);
    pdf.rect(0, 0, 210, 47, "F");

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(23);
    pdf.text("GrantFlow", 15, 22);

    pdf.setFontSize(11);
    pdf.setFont("helvetica", "normal");
    pdf.text("Scholarship Analytics Report", 15, 32);

    pdf.setFontSize(9);
    pdf.text("SIMULATION DATA", 153, 22);

    // Judul ringkasan
    pdf.setTextColor(11, 31, 74);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);
    pdf.text("Executive Summary", 15, 60);

    const metrics = [
      ["Total Pendaftar", formatNumber(t.applicants)],
      ["Lolos Administrasi", formatNumber(t.admin)],
      ["Penerima", formatNumber(t.accepted)],
      ["Total Kuota", formatNumber(t.quota)],
    ];

    metrics.forEach((metric, index) => {
      const x = 15 + index * 46;

      pdf.setFillColor(239, 246, 255);
      pdf.roundedRect(x, 67, 42, 25, 3, 3, "F");

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7);
      pdf.setTextColor(95, 113, 140);
      pdf.text(metric[0], x + 3, 75);

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(14);
      pdf.setTextColor(23, 92, 211);
      pdf.text(metric[1], x + 3, 86);
    });

    // Grafik sederhana perbandingan penerima
    pdf.setTextColor(11, 31, 74);
    pdf.setFontSize(12);
    pdf.text("Perbandingan Penerima Beasiswa", 15, 105);

    const max = Math.max(1, ...rows.map((r) => r.accepted));

    rows.slice(0, 5).forEach((r, i) => {
      const y = 114 + i * 9;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(65, 86, 120);
      pdf.text(r.name.slice(0, 25), 15, y + 3);

      pdf.setFillColor(235, 242, 255);
      pdf.roundedRect(75, y, 98, 4, 2, 2, "F");

      pdf.setFillColor(23, 92, 211);
      pdf.roundedRect(75, y, (98 * r.accepted) / max, 4, 1, 1, "F");

      pdf.text(String(r.accepted), 178, y + 3);
    });

    // Tabel laporan
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(11, 31, 74);
    pdf.text("Detail Program Beasiswa", 15, 168);

    const body = rows.map((r) => [
      r.name,
      formatNumber(r.applicants),
      formatNumber(r.admin),
      formatNumber(r.selected),
      formatNumber(r.accepted),
      formatNumber(r.quota),
      rate(r.accepted, r.applicants),
    ]);

    if (typeof pdf.autoTable !== "function") {
      throw new Error("Library PDF AutoTable belum dimuat.");
    }

    pdf.autoTable({
      startY: 174,
      head: [
        ["Program", "Daftar", "Adm.", "Seleksi", "Terima", "Kuota", "Rate"],
      ],
      body,
      theme: "grid",
      styles: {
        fontSize: 7.5,
        cellPadding: 2.5,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: [23, 92, 211],
        textColor: [255, 255, 255],
      },
      alternateRowStyles: {
        fillColor: [243, 248, 255],
      },
      margin: { left: 15, right: 15, bottom: 20 },
    });

    // Footer untuk semua halaman
    const pages = pdf.internal.getNumberOfPages();

    for (let i = 1; i <= pages; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.setTextColor(125, 140, 160);

      pdf.text("GrantFlow | Data Simulasi", 15, 287);

      pdf.text(`Page ${i} of ${pages}`, 178, 287);
    }

    pdf.save(fileName("pdf"));
  }

  // ===================================
  // EXCEL REPORT
  // ===================================

  async function exportExcel(rows) {
    if (!window.ExcelJS) {
      throw new Error("Library Excel belum dimuat.");
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "GrantFlow";
    workbook.title = "Scholarship Analytics Report";

    const t = total(rows);

    const summary = workbook.addWorksheet("Ringkasan");
    const details = workbook.addWorksheet("Data Beasiswa");

    summary.columns = [{ width: 34 }, { width: 22 }];

    summary.mergeCells("A1:B1");
    summary.getCell("A1").value = "GRANTFLOW | SCHOLARSHIP ANALYTICS";

    summary.getCell("A3").value = "Total Pendaftar";
    summary.getCell("B3").value = t.applicants;

    summary.getCell("A4").value = "Lolos Administrasi";
    summary.getCell("B4").value = t.admin;

    summary.getCell("A5").value = "Lolos Seleksi";
    summary.getCell("B5").value = t.selected;

    summary.getCell("A6").value = "Penerima Beasiswa";
    summary.getCell("B6").value = t.accepted;

    summary.getCell("A7").value = "Total Kuota";
    summary.getCell("B7").value = t.quota;

    summary.getCell("A8").value = "Tingkat Penerimaan";
    summary.getCell("B8").value = t.applicants ? t.accepted / t.applicants : 0;

    summary.getCell("B8").numFmt = "0.0%";

    summary.getCell("A10").value = "Catatan: Seluruh data merupakan simulasi.";

    summary.getCell("A1").font = {
      bold: true,
      size: 15,
      color: { argb: "FFFFFFFF" },
    };

    summary.getCell("A1").fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF175CD3" },
    };

    summary.getRow(1).height = 32;

    for (let i = 3; i <= 8; i++) {
      summary.getCell(`A${i}`).font = {
        bold: true,
        color: { argb: "FF0B1F4A" },
      };
      summary.getCell(`B${i}`).numFmt = i === 8 ? "0.0%" : "#,##0";
    }

    // Sheet data lengkap
    details.columns = [
      { header: "Program", key: "name", width: 28 },
      { header: "Pendaftar", key: "applicants", width: 16 },
      { header: "Lolos Administrasi", key: "admin", width: 22 },
      { header: "Lolos Seleksi", key: "selected", width: 19 },
      { header: "Penerima", key: "accepted", width: 16 },
      { header: "Kuota", key: "quota", width: 14 },
      { header: "Tingkat Penerimaan", key: "rate", width: 22 },
    ];

    rows.forEach((r) => {
      details.addRow({
        name: r.name,
        applicants: r.applicants,
        admin: r.admin,
        selected: r.selected,
        accepted: r.accepted,
        quota: r.quota,
        rate: r.applicants ? r.accepted / r.applicants : 0,
      });
    });

    details.getRow(1).height = 27;

    details.getRow(1).eachCell((cell) => {
      cell.font = {
        bold: true,
        color: { argb: "FFFFFFFF" },
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF175CD3" },
      };

      cell.alignment = {
        vertical: "middle",
      };
    });

    for (let i = 2; i <= details.rowCount; i++) {
      details.getRow(i).eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: i % 2 === 0 ? "FFF1F7FF" : "FFFFFFFF",
          },
        };
      });

      for (let c = 2; c <= 6; c++) {
        details.getCell(i, c).numFmt = "#,##0";
      }

      details.getCell(i, 7).numFmt = "0.0%";
    }

    details.autoFilter = {
      from: "A1",
      to: "G1",
    };

    details.views = [
      {
        state: "frozen",
        ySplit: 1,
      },
    ];

    const buffer = await workbook.xlsx.writeBuffer();

    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName("xlsx");

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ===================================
  // SUBMIT DOWNLOAD
  // ===================================

  const form = dialog.querySelector("#gfExportForm");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = form.querySelector('[type="submit"]');
    const format = new FormData(form).get("format");
    const scope = dialog.querySelector("#gfExportScope").value;

    button.disabled = true;
    button.textContent = "Menyiapkan Laporan...";

    try {
      const rows = getExportRows(scope);

      if (!rows.length) {
        throw new Error("Belum ada data untuk diekspor.");
      }

      if (format === "pdf") {
        exportPDF(rows);
      } else if (format === "xlsx") {
        await exportExcel(rows);
      } else {
        throw new Error("Format tidak dikenal.");
      }

      dialog.close();
      notify("Laporan berhasil dibuat.", "success");
    } catch (error) {
      console.error("Export error:", error);
      notify(error.message || "Gagal membuat laporan.", "error");
    } finally {
      button.disabled = false;
      button.textContent = "Download Report";
    }
  });
})();
