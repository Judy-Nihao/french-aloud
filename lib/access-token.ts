import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/** Run before parsing bodies, reading caches, or contacting providers. */
export const authorizeAccess = (request: Request): Response | null => {
  const expected = process.env.APP_ACCESS_TOKEN?.trim();
  if (!expected) {
    return Response.json(
      { error: "Service access is not configured. Contact the site owner." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  const match = /^Bearer ([^\s]+)$/i.exec(
    request.headers.get("Authorization") ?? "",
  );
  // Hash both values to a fixed size before constant-time comparison.
  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (!match || !timingSafeEqual(digest(match[1]), digest(expected))) {
    return Response.json(
      { error: "Access token rejected. Open Settings to check or update it." },
      {
        status: 401,
        headers: { "Cache-Control": "no-store", "WWW-Authenticate": "Bearer" },
      },
    );
  }
  return null;
};
