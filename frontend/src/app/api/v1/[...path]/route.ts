import { NextRequest, NextResponse } from "next/server";

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
  "content-encoding",
]);

function getBackendUrl(): string {
  const raw =
    process.env.BACKEND_URL?.trim().replace(/\/$/, "") ||
    "http://127.0.0.1:8000";
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  const { path } = await context.params;
  const search = request.nextUrl.search || "";
  const targetUrl = `${getBackendUrl()}/api/v1/${path.join("/")}${search}`;

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });

  const method = request.method.toUpperCase();
  const hasBody = !["GET", "HEAD"].includes(method);
  const body = hasBody ? await request.arrayBuffer() : undefined;
  const maxAttempts = hasBody ? 1 : 3;

  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const upstream = await fetch(targetUrl, {
        method: request.method,
        headers: forwardHeaders,
        body: body && body.byteLength > 0 ? body : undefined,
        redirect: "manual",
      });

      if (
        !hasBody &&
        attempt < maxAttempts &&
        (upstream.status === 502 || upstream.status === 503 || upstream.status === 504)
      ) {
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
        continue;
      }

      const responseHeaders = new Headers();
      upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (!HOP_BY_HOP_HEADERS.has(lower) && lower !== "set-cookie") {
          responseHeaders.set(key, value);
        }
      });

      const setCookies = upstream.headers.getSetCookie?.() ?? [];
      for (const cookie of setCookies) {
        responseHeaders.append("set-cookie", cookie);
      }

      return new NextResponse(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders,
      });
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
        continue;
      }
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : "Failed to reach backend service";
  return NextResponse.json(
    { detail: `Backend proxy error: ${message}` },
    { status: 502 }
  );
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
export const HEAD = proxyRequest;
