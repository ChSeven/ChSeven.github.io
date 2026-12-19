export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
    const corsOrigin = allowed.includes(origin) ? origin : "";
    const headers = {
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers });
    if (!corsOrigin) return Response.json({ error: "Origin not allowed" }, { status: 403, headers });
    try {
      const data = await request.json();
      const fields = ["brand", "contact", "email", "category", "amount", "proposal"];
      for (const key of fields) {
        if (typeof data[key] !== "string" || !data[key].trim()) return Response.json({ error: "Missing " + key }, { status: 400, headers });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !/^\d+$/.test(data.amount) || Number(data.amount) < 1) {
        return Response.json({ error: "Invalid email or bid amount" }, { status: 400, headers });
      }
      for (const key of fields) if (data[key].length > (key === "proposal" ? 3000 : 300)) return Response.json({ error: "Field too long" }, { status: 400, headers });
      const id = crypto.randomUUID();
      await env.BIDS.prepare("INSERT INTO bids (id, brand, contact, email, category, amount_inr, proposal, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, data.brand.trim(), data.contact.trim(), data.email.trim(), data.category.trim(), Number(data.amount), data.proposal.trim(), new Date().toISOString()).run();
      const emailBody = {
        from: env.RESEND_FROM,
        to: [env.NOTIFY_EMAIL],
        subject: "New Team CZN sponsorship bid: " + data.brand.trim(),
        text: [
          "New sponsorship proposal received.",
          "Brand: " + data.brand, "Contact: " + data.contact, "Email: " + data.email,
          "Category: " + data.category, "Bid: INR " + data.amount, "Proposal: " + data.proposal,
          "Submission ID: " + id
        ].join("\n")
      };
      const mail = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify(emailBody)
      });
      if (!mail.ok) return Response.json({ error: "Saved, but notification email failed" }, { status: 502, headers });
      return Response.json({ ok: true, id }, { headers });
    } catch (error) {
      return Response.json({ error: "Unable to process proposal" }, { status: 500, headers });
    }
  }
};