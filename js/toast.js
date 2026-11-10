/* GRANTFLOW TOAST NOTIFICATION */

window.showToast = function (message, type = "success", title = "") {
  let container = document.getElementById("toastContainer");

  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }

  const titles = {
    success: "Berhasil!",
    error: "Terjadi Kesalahan",
    info: "Informasi",
  };

  const icons = {
    success: "✓",
    error: "!",
    info: "i",
  };

  if (!titles[type]) type = "info";

  const toast = document.createElement("div");
  toast.className = `gf-toast ${type}`;

  const icon = document.createElement("span");
  icon.className = "toast-icon";
  icon.textContent = icons[type];

  const content = document.createElement("div");
  content.className = "toast-content";

  const heading = document.createElement("strong");
  heading.textContent = title || titles[type];

  const description = document.createElement("p");
  description.textContent = message;

  const close = document.createElement("button");
  close.type = "button";
  close.className = "toast-close";
  close.textContent = "×";
  close.setAttribute("aria-label", "Tutup notifikasi");

  const progress = document.createElement("div");
  progress.className = "toast-progress";

  content.append(heading, description);
  toast.append(icon, content, close, progress);
  container.appendChild(toast);

  const removeToast = () => {
    if (toast.classList.contains("hiding")) return;
    toast.classList.add("hiding");
    setTimeout(() => toast.remove(), 250);
  };

  const timer = setTimeout(removeToast, 3500);

  close.addEventListener("click", () => {
    clearTimeout(timer);
    removeToast();
  });

  return toast;
};
