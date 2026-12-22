
async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "POST" &&
        url.pathname === "/api/signup") {
      const { full_name, email, password } =
        await request.json();

      if (!full_name || !email ||
          !password || password.length < 12) {
        return Response.json({
          error: "Enter all details. Password must be at least 12 characters."
        }, { status: 400 });
      }

      const password_hash = await hashPassword(password);

      try {
        await env.DB.prepare(
          "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)"
        ).bind(full_name, email.toLowerCase(), password_hash).run();

        return Response.json({
          success: true,
          message: "Registration successful"
        });
      } catch {
        return Response.json({
          error: "Email already registered or invalid details"
        }, { status: 400 });
      }
    }

    if (url.pathname === "/api/health") {
      return Response.json({
        success: true,
        database: Boolean(env.DB)
      });
    }

    return env.ASSETS.fetch(request);
  }
};

