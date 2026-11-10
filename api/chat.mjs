/* GRANTFLOW - SECURE N8N API */

export async function POST(request) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return Response.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 },
      );
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    const webhookSecret = process.env.N8N_WEBHOOK_SECRET;

    if (!supabaseUrl || !supabaseKey || !webhookUrl || !webhookSecret) {
      return Response.json(
        { error: "Konfigurasi server belum lengkap." },
        { status: 503 },
      );
    }

    // Verifikasi token login ke Supabase
    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabaseKey,
        authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!authResponse.ok) {
      return Response.json(
        { error: "Sesi login tidak valid." },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => null);
    const message = body?.message;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 500
    ) {
      return Response.json(
        { error: "Pertanyaan harus berisi 1–500 karakter." },
        { status: 400 },
      );
    }

    // Teruskan pertanyaan ke n8n
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-GrantFlow-Key": webhookSecret,
      },
      body: JSON.stringify({
        message: message.trim(),
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!response.ok) {
      throw new Error(`n8n status ${response.status}`);
    }

    const result = await response.json();

    if (result.success !== true || typeof result.reply !== "string") {
      throw new Error("Format balasan n8n tidak sesuai.");
    }

    return Response.json({
      success: true,
      reply: result.reply,
    });
  } catch (error) {
    console.error("GrantFlow API:", error.message);

    return Response.json(
      { error: "AI Assistant sedang tidak tersedia." },
      { status: 502 },
    );
  }
}
