
"use strict";

/* ==========================================
   GRANTFLOW - SUPABASE AUTHENTICATION
   Login, Register & Toast Notifications
========================================== */

const db = window.grantflowDB;
const byId = (id) => document.getElementById(id);

// ==========================================
// HELPER: TOAST
// ==========================================

function notify(message, type = "info", title = "") {
  if (typeof window.showToast === "function") {
    window.showToast(message, type, title);
  } else {
    console.warn("Toast belum tersedia:", message);
  }
}

// ==========================================
// HELPER: SWITCH LOGIN / REGISTER
// ==========================================

function switchMode(mode) {
  const isLogin = mode !== "register";

  byId("loginPanel").hidden = !isLogin;
  byId("registerPanel").hidden = isLogin;

  byId("loginTab").classList.toggle("active", isLogin);
  byId("registerTab").classList.toggle("active", !isLogin);

  byId("loginTab").setAttribute(
    "aria-selected",
    String(isLogin)
  );

  byId("registerTab").setAttribute(
    "aria-selected",
    String(!isLogin)
  );

  const url = new URL(window.location.href);
  url.searchParams.set(
    "mode",
    isLogin ? "login" : "register"
  );

  window.history.replaceState(null, "", url);

  document.title =
    (isLogin ? "Masuk" : "Daftar") + " | GrantFlow";
}

// ==========================================
// NAVIGASI TAB
// ==========================================

byId("loginTab").addEventListener("click", () => {
  switchMode("login");
});

byId("registerTab").addEventListener("click", () => {
  switchMode("register");
});

document.querySelectorAll("[data-switch]").forEach((button) => {
  button.addEventListener("click", () => {
    switchMode(button.dataset.switch);
  });
});

// ==========================================
// LIHAT / SEMBUNYIKAN PASSWORD
// ==========================================

document.querySelectorAll("[data-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = byId(button.dataset.toggle);

    if (!input) return;

    const showPassword = input.type === "password";

    input.type = showPassword ? "text" : "password";
    button.textContent = showPassword ? "Tutup" : "Lihat";

    button.setAttribute(
      "aria-label",
      showPassword ? "Sembunyikan password" : "Lihat password"
    );
  });
});

// ==========================================
// VALIDASI REGISTER
// ==========================================

function validateRegister(name, password, confirmation) {
  if (name.length < 2) {
    notify(
      "Nama lengkap minimal 2 karakter.",
      "error",
      "Nama Tidak Valid"
    );
    return false;
  }

  if (password.length < 8) {
    notify(
      "Gunakan password minimal 8 karakter.",
      "error",
      "Password Terlalu Pendek"
    );
    return false;
  }

  if (password !== confirmation) {
    notify(
      "Password dan konfirmasi password harus sama.",
      "error",
      "Password Tidak Cocok"
    );
    return false;
  }

  return true;
}

// ==========================================
// REGISTER SUPABASE
// ==========================================

byId("registerForm").addEventListener(
  "submit",
  async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const formData = new FormData(form);

    const name = String(
      formData.get("name") || ""
    ).trim();

    const email = String(
      formData.get("email") || ""
    ).trim().toLowerCase();

    const password = String(
      formData.get("password") || ""
    );

    const confirmation = String(
      formData.get("confirm") || ""
    );

    if (!validateRegister(name, password, confirmation)) {
      return;
    }

    if (!db) {
      notify(
        "Koneksi Supabase belum tersedia.",
        "error",
        "Koneksi Gagal"
      );
      return;
    }

    button.disabled = true;

    try {
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name
          }
        }
      });

      if (error) throw error;

      if (!data.session) {
        notify(
          "Akun belum memiliki sesi aktif. Periksa pengaturan konfirmasi email di Supabase.",
          "info",
          "Periksa Akun"
        );
        return;
      }

      notify(
        "Akun berhasil dibuat. Silakan masuk ke GrantFlow.",
        "success",
        "Registrasi Berhasil!"
      );

      // Akhiri sesi registrasi agar alur
      // masuk melalui form Login tetap konsisten.
      const { error: signOutError } =
        await db.auth.signOut();

      if (signOutError) throw signOutError;

      form.reset();

      switchMode("login");

      byId("loginEmail").value = email;

    } catch (error) {
      notify(
        error.message || "Registrasi gagal. Coba lagi.",
        "error",
        "Registrasi Gagal"
      );

      console.error("Register error:", error);
    } finally {
      button.disabled = false;
    }
  }
);

// ==========================================
// LOGIN SUPABASE
// ==========================================

byId("loginForm").addEventListener(
  "submit",
  async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const formData = new FormData(form);

    const email = String(
      formData.get("email") || ""
    ).trim().toLowerCase();

    const password = String(
      formData.get("password") || ""
    );

    if (!email || !password) {
      notify(
        "Email dan password wajib diisi.",
        "error",
        "Data Belum Lengkap"
      );
      return;
    }

    if (!db) {
      notify(
        "Koneksi Supabase belum tersedia.",
        "error",
        "Koneksi Gagal"
      );
      return;
    }

    button.disabled = true;

    try {
      const { data, error } =
        await db.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      if (!data.session) {
        throw new Error(
          "Sesi login tidak ditemukan."
        );
      }

      notify(
        "Selamat datang kembali di GrantFlow!",
        "success",
        "Login Berhasil!"
      );

      setTimeout(() => {
        window.location.replace("dashboard.html");
      }, 1200);

    } catch (error) {
      notify(
        "Email atau password salah. Silakan coba lagi.",
        "error",
        "Login Gagal"
      );

      console.error("Login error:", error);

      button.disabled = false;
    }
  }
);

// ==========================================
// NONAKTIFKAN LOGIN DEMO LAMA
// ==========================================

const demoButton = byId("demoLogin");

if (demoButton) {
  demoButton.hidden = true;
}

// ==========================================
// INITIAL PAGE
// ==========================================

const initialMode =
  new URLSearchParams(window.location.search)
    .get("mode") === "register"
    ? "register"
    : "login";

switchMode(initialMode);

console.log("GrantFlow Auth Ready");
