"use strict";

/* =========================================
   GRANTFLOW - SUPABASE AUTH GUARD
   Session Check + Logout + Dashboard Loader
========================================= */

(async function initDashboard() {
  const db = window.grantflowDB;

  const redirectToLogin = () => {
    window.location.replace("auth.html?mode=login");
  };

  // =====================================
  // 1. PERIKSA KONEKSI SUPABASE
  // =====================================

  if (!db) {
    console.error("Supabase client tidak ditemukan.");
    redirectToLogin();
    return;
  }

  try {
    // =====================================
    // 2. PERIKSA USER YANG LOGIN
    // =====================================

    const { data, error } = await db.auth.getUser();

    if (error || !data.user) {
      console.warn("User belum login.");
      redirectToLogin();
      return;
    }

    const user = data.user;

    console.log("GrantFlow user authenticated.");

    // =====================================
    // 3. TAMPILKAN INISIAL USER
    // =====================================

    const avatar = document.querySelector(".avatar");

    const fullName =
      user.user_metadata?.full_name || user.email?.split("@")[0] || "Admin";

    if (avatar) {
      const initials = fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join("")
        .toUpperCase();

      avatar.textContent = initials || "GF";
      avatar.title = fullName;
    }

    // =====================================
    // 4. AKTIFKAN TOMBOL LOGOUT
    // =====================================

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        logoutBtn.disabled = true;
        logoutBtn.textContent = "Keluar...";

        try {
          const { error: logoutError } = await db.auth.signOut({
            scope: "local",
          });

          if (logoutError) throw logoutError;

          if (typeof window.showToast === "function") {
            window.showToast(
              "Sampai jumpa lagi di GrantFlow!",
              "success",
              "Logout Berhasil",
            );
          }

          setTimeout(() => {
            window.location.replace("index.html");
          }, 1000);
        } catch (error) {
          console.error("Logout error:", error);

          if (typeof window.showToast === "function") {
            window.showToast(
              "Gagal keluar. Silakan coba kembali.",
              "error",
              "Logout Gagal",
            );
          }

          logoutBtn.disabled = false;
          logoutBtn.textContent = "Keluar";
        }
      });
    }

    // =====================================
    // 5. LOAD DASHBOARD SETELAH LOGIN
    // =====================================

    const dashboardScript = document.createElement("script");

    dashboardScript.src = "js/main.js";

    dashboardScript.onload = () => {
      document.body.classList.remove("auth-pending");
      console.log("GrantFlow Dashboard Ready");
    };

    dashboardScript.onerror = () => {
      console.error("Gagal memuat main.js");
      document.body.classList.remove("auth-pending");

      if (typeof window.showToast === "function") {
        window.showToast(
          "File dashboard gagal dimuat.",
          "error",
          "Terjadi Kesalahan",
        );
      }
    };

    document.body.appendChild(dashboardScript);
  } catch (error) {
    console.error("Auth check error:", error);

    redirectToLogin();
  }
})();
