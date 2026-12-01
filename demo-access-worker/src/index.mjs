const SITE_ORIGIN_DEFAULT = "https://playeyesr-studio.github.io";

const DEMOS = {
  "mismatch-sniper": {
    codeSecret: "MISMATCH_ACCESS_CODE",
    urlSecret: "MISMATCH_ITCH_URL",
    path: "/mismatch-sniper",
  },
  "peculiar-turtle-rooms": {
    codeSecret: "TURTLE_ACCESS_CODE",
    urlSecret: "TURTLE_ITCH_URL",
    path: "/peculiar-turtle-room",
  },
};

function json(body, status, origin, extraHeaders = {}) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    ...extraHeaders,
  });
  if (origin) {
    headers.set("access-control-allow-origin", origin);
    headers.set("vary", "Origin");
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function digest(value) {
  const bytes = new TextEncoder().encode(value);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

async function constantTimeMatch(received, expected) {
  const [left, right] = await Promise.all([digest(received), digest(expected)]);
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left[i] ^ right[i];
  return difference === 0;
}

function validItchTarget(value, expectedPath) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      url.hostname === "playeyesr.itch.io" &&
      url.pathname === expectedPath &&
      Boolean(url.searchParams.get("secret"));
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const allowedOrigin = env.SITE_ORIGIN || SITE_ORIGIN_DEFAULT;
    const url = new URL(request.url);
    const game = url.pathname.match(/^\/access\/([a-z-]+)$/)?.[1];
    const demo = game ? DEMOS[game] : undefined;

    if (request.method === "OPTIONS") {
      if (origin !== allowedOrigin) return json({ error: "Origin not allowed." }, 403);
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": allowedOrigin,
          "access-control-allow-methods": "POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "600",
          "vary": "Origin",
        },
      });
    }

    if (request.method !== "POST" || !demo) {
      return json({ error: "Endpoint not found." }, 404, origin === allowedOrigin ? allowedOrigin : null);
    }
    if (origin !== allowedOrigin) return json({ error: "Origin not allowed." }, 403);

    const ip = request.headers.get("CF-Connecting-IP") || "unknown-client";
    if (env.ACCESS_RATE_LIMITER) {
      const limit = await env.ACCESS_RATE_LIMITER.limit({ key: `${game}:${ip}` });
      if (!limit.success) {
        return json({ error: "Too many attempts. Wait a minute, then try again." }, 429, allowedOrigin);
      }
    }

    if (Number(request.headers.get("Content-Length") || 0) > 1024) {
      return json({ error: "Request is too large." }, 413, allowedOrigin);
    }

    let body;
    try {
      const text = await request.text();
      if (text.length > 1024) return json({ error: "Request is too large." }, 413, allowedOrigin);
      body = JSON.parse(text);
    } catch {
      return json({ error: "Enter an access code to continue." }, 400, allowedOrigin);
    }

    if (!body || typeof body !== "object" || typeof body.code !== "string" || body.code.length < 1 || body.code.length > 128) {
      return json({ error: "Enter an access code to continue." }, 400, allowedOrigin);
    }

    const expectedCode = env[demo.codeSecret];
    const target = env[demo.urlSecret];
    if (!expectedCode || expectedCode.length < 16 || !target || !validItchTarget(target, demo.path)) {
      return json({ error: "This demo is not configured yet. Please contact the studio." }, 503, allowedOrigin);
    }

    if (!(await constantTimeMatch(body.code, expectedCode))) {
      return json({ error: "That code is invalid or expired. Contact the studio for a fresh invite." }, 401, allowedOrigin);
    }

    // The destination is intentionally returned only after server-side validation.
    // Authorized visitors can still share the itch.io secret URL after receiving it.
    return json({ redirect: target }, 200, allowedOrigin);
  },
};
