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
    const url = new URL(request.url);
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (url.pathname === "/strava/connect" && request.method === "GET") {
      const state = crypto.randomUUID();
      await env.BIDS.prepare("INSERT INTO strava_oauth_states (state, expires_at) VALUES (?, ?)").bind(state, Math.floor(Date.now() / 1000) + 600).run();
      const auth = new URL("https://www.strava.com/oauth/authorize");
      auth.search = new URLSearchParams({
        client_id: env.STRAVA_CLIENT_ID,
        response_type: "code",
        redirect_uri: env.STRAVA_REDIRECT_URI,
        approval_prompt: "auto",
        scope: "read,activity:read,profile:read_all",
        state
      });
      return Response.redirect(auth.toString(), 302);
    }
    if (url.pathname === "/strava/callback" && request.method === "GET") {
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      const error = url.searchParams.get("error");
      if (error || !code || !state) return new Response("Strava authorization was not completed.", { status: 400 });
      const pending = await env.BIDS.prepare("SELECT state FROM strava_oauth_states WHERE state = ? AND expires_at > ?").bind(state, Math.floor(Date.now() / 1000)).first();
      if (!pending) return new Response("Invalid or expired Strava authorization state.", { status: 400 });
      await env.BIDS.prepare("DELETE FROM strava_oauth_states WHERE state = ?").bind(state).run();
      const tokenRes = await fetch("https://www.strava.com/api/v3/oauth/token", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET, code, grant_type: "authorization_code" })
      });
      if (!tokenRes.ok) return new Response("Could not complete Strava authorization.", { status: 502 });
      const token = await tokenRes.json();
      if (String(token.athlete?.id) !== "115876636") return new Response("The connected Strava account does not match the Team CZN athlete profile.", { status: 403 });
      await env.BIDS.prepare("INSERT OR REPLACE INTO strava_tokens (athlete_id, access_token, refresh_token, expires_at, scope, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(String(token.athlete.id), token.access_token, token.refresh_token, token.expires_at, token.scope || "", new Date().toISOString()).run();
      return Response.redirect(env.SITE_URL + "/athlete.html?strava=connected", 302);
    }
    if (url.pathname === "/strava/dashboard" && request.method === "GET") {
      let row = await env.BIDS.prepare("SELECT * FROM strava_tokens WHERE athlete_id = ?").bind("115876636").first();
      if (!row) return Response.json({ connected: false }, { headers });
      if (Number(row.expires_at) < Math.floor(Date.now() / 1000) + 60) {
        const refreshRes = await fetch("https://www.strava.com/api/v3/oauth/token", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET, grant_type: "refresh_token", refresh_token: row.refresh_token })
        });
        if (!refreshRes.ok) return Response.json({ connected: false, error: "reauthorize" }, { headers });
        const fresh = await refreshRes.json();
        await env.BIDS.prepare("UPDATE strava_tokens SET access_token = ?, refresh_token = ?, expires_at = ?, scope = ?, updated_at = ? WHERE athlete_id = ?")
          .bind(fresh.access_token, fresh.refresh_token, fresh.expires_at, fresh.scope || row.scope, new Date().toISOString(), "115876636").run();
        row = { ...row, access_token: fresh.access_token, refresh_token: fresh.refresh_token, expires_at: fresh.expires_at };
      }
      const apiHeaders = { Authorization: "Bearer " + row.access_token };
      const [athleteRes, statsRes, activitiesRes] = await Promise.all([
        fetch("https://www.strava.com/api/v3/athlete", { headers: apiHeaders }),
        fetch("https://www.strava.com/api/v3/athletes/115876636/stats", { headers: apiHeaders }),
        fetch("https://www.strava.com/api/v3/athlete/activities?per_page=30&page=1", { headers: apiHeaders })
      ]);
      if (![athleteRes, statsRes, activitiesRes].every(x => x.ok)) return Response.json({ connected: false, error: "Strava data could not be loaded" }, { status: 502, headers });
      const [athlete, stats, activities] = await Promise.all([athleteRes.json(), statsRes.json(), activitiesRes.json()]);
      const cleanActivities = activities.map(a => ({
        id: a.id, name: a.name, sport_type: a.sport_type, distance_m: a.distance,
        moving_time_s: a.moving_time, elevation_m: a.total_elevation_gain,
        start_date: a.start_date, achievement_count: a.achievement_count || 0,
        kudos_count: a.kudos_count || 0, map: a.map?.summary_polyline || null
      }));
      return Response.json({ connected: true, athlete: { firstname: athlete.firstname, lastname: athlete.lastname, profile: athlete.profile, city: athlete.city, state: athlete.state, country: athlete.country }, stats, activities: cleanActivities, synced_at: new Date().toISOString(), source: "Strava API" }, { headers });
    }
    if (url.pathname.startsWith("/strava/") && request.method !== "GET") return Response.json({ error: "Method not allowed" }, { status: 405, headers });
    if (url.pathname.startsWith("/strava/") && !["/strava/connect","/strava/callback","/strava/dashboard"].includes(url.pathname)) return Response.json({ error: "Not found" }, { status: 404, headers });
    if (url.pathname === "/strava/connect" || url.pathname === "/strava/callback" || url.pathname === "/strava/dashboard") return Response.json({ error: "Method not allowed" }, { status: 405, headers });
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers });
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