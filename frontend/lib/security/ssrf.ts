import dns from "dns/promises";
import net from "net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "0.0.0.0",
  "127.0.0.1",
  "::1",
  "metadata.google.internal",
  "metadata",
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  const cleanIp = ip.replace(/^\[|\]$/g, "").toLowerCase();

  if (cleanIp.startsWith("::ffff:")) {
    return isPrivateOrReservedIp(cleanIp.slice(7));
  }

  if (net.isIPv4(cleanIp)) {
    const parts = cleanIp.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(cleanIp)) {
    if (cleanIp === "::" || cleanIp === "::1") return true;
    if (cleanIp.startsWith("fc") || cleanIp.startsWith("fd")) return true;
    if (cleanIp.startsWith("fe80")) return true;
    return false;
  }

  return true;
}

export async function assertSafePublicUrl(rawInput: string): Promise<URL> {
  const trimmed = (rawInput || "").trim();
  if (!trimmed) {
    throw new Error("Please enter a website URL (e.g., https://example.com).");
  }

  // Reject spaces or obvious non-URL gibberish early
  if (/\s/.test(trimmed)) {
    throw new Error("Invalid URL: spaces are not allowed.");
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Invalid URL format. Example: https://example.com");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  const hostname = parsed.hostname.toLowerCase();

  // Require a valid public domain with a TLD (at least 2 chars, e.g., .com, .io, .pk)
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    !hostname.includes(".") ||
    !/\.[a-z]{2,}$/i.test(hostname)
  ) {
    throw new Error(
      `Invalid domain "${hostname}". Please enter a valid public domain with a TLD (e.g., https://example.com).`
    );
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error("Private or internal IP addresses are blocked.");
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      throw new Error(`Domain "${hostname}" could not be found (DNS NXDOMAIN).`);
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        throw new Error(`Domain "${hostname}" resolves to a private network address.`);
      }
    }
  } catch (err: any) {
    if (
      err?.message?.includes("private") ||
      err?.message?.includes("could not be found")
    ) {
      throw err;
    }
    throw new Error(
      `Website "${hostname}" does not exist or could not be reached. Check the spelling and try again.`
    );
  }

  return parsed;
}

export async function safeFetch(
  inputUrl: string,
  init?: RequestInit,
  maxRedirects = 3
): Promise<Response> {
  let currentUrl = inputUrl;
  for (let i = 0; i <= maxRedirects; i++) {
    const safeUrl = await assertSafePublicUrl(currentUrl);
    const res = await fetch(safeUrl.toString(), {
      ...init,
      redirect: "manual",
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) return res;
      currentUrl = new URL(location, safeUrl.toString()).toString();
      continue;
    }
    return res;
  }
  throw new Error("Too many HTTP redirects.");
}