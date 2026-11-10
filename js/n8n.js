/* =====================================
   GRANTFLOW - SECURE AI CONNECTION
===================================== */

window.grantflowAskN8n = async function (message) {
  const db = window.grantflowDB;

  if (!db) {
    throw new Error("Supabase belum terhubung.");
  }

  // Ambil sesi login pengguna
  const { data, error } = await db.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error("Silakan login kembali.");
  }

  // Hubungi API GrantFlow sendiri
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session.access_token}`,
    },
    body: JSON.stringify({
      message: message,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "AI Assistant gagal merespons.");
  }

  if (result.success !== true || typeof result.reply !== "string") {
    throw new Error("Format jawaban AI tidak sesuai.");
  }

  return result.reply;
};
