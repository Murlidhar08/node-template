import net from "node:net";
import { ValidationError } from "../errors";

function isRestrictedIpv4(ip: string): boolean {
  const parts = ip.split(".");
  if (parts.length !== 4) return true;
  const octets = parts.map((p) => Number(p));
  if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;

  const [a, b] = octets;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true;
  return false;
}

function expandIpv6ToHextets(rawIp: string): number[] | null {
  let ip = rawIp.split("%")[0].toLowerCase();
  const lastColon = ip.lastIndexOf(":");
  if (lastColon !== -1 && ip.slice(lastColon + 1).includes(".")) {
    const ipv4Octets = ip
      .slice(lastColon + 1)
      .split(".")
      .map((n) => Number(n));
    if (ipv4Octets.length !== 4 || ipv4Octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return null;
    }
    const hi = ((ipv4Octets[0] << 8) | ipv4Octets[1]).toString(16);
    const lo = ((ipv4Octets[2] << 8) | ipv4Octets[3]).toString(16);
    ip = `${ip.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const sides = ip.split("::");
  if (sides.length > 2) return null;

  const parseSide = (segment: string) =>
    segment === "" ? [] : segment.split(":").map((hex) => parseInt(hex, 16));

  const left = parseSide(sides[0]);
  const right = sides.length === 2 ? parseSide(sides[1]) : [];

  if ([...left, ...right].some((n) => Number.isNaN(n) || n < 0 || n > 0xffff)) return null;
  if (sides.length === 1) return left.length === 8 ? left : null;

  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...Array<number>(missing).fill(0), ...right];
}

function isRestrictedIpv6(rawIp: string): boolean {
  const hextets = expandIpv6ToHextets(rawIp);
  if (!hextets) return true;
  const [h0, h1, h2, h3, h4, h5, h6, h7] = hextets;
  const firstSevenZero = !h0 && !h1 && !h2 && !h3 && !h4 && !h5 && !h6;
  if (firstSevenZero && (h7 === 0 || h7 === 1)) return true;
  const firstFiveZero = !h0 && !h1 && !h2 && !h3 && !h4;
  if (firstFiveZero && (h5 === 0xffff || h5 === 0)) {
    const embeddedIpv4 = `${(h6 >> 8) & 0xff}.${h6 & 0xff}.${(h7 >> 8) & 0xff}.${h7 & 0xff}`;
    return isRestrictedIpv4(embeddedIpv4);
  }
  if ((h0 & 0xfe00) === 0xfc00) return true;
  if ((h0 & 0xffc0) === 0xfe80) return true;
  if ((h0 & 0xffc0) === 0xfec0) return true;
  if ((h0 & 0xff00) === 0xff00) return true;
  return false;
}

function isNonCanonicalNumericIp(host: string): boolean {
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) return true;
  const parts = host.split(".");
  if (parts.length > 0 && parts.length <= 4 && parts.every((p) => /^(?:0x[0-9a-f]+|0[0-7]*|\d+)$/i.test(p))) {
    const hasObfuscatedOctet = parts.some((p) => /^0x/i.test(p) || (p.length > 1 && p.startsWith("0")));
    if (parts.length < 4 || hasObfuscatedOctet) return true;
  }
  return false;
}

export function validateSmtpPort(port?: number | string | null): void {
  if (port === undefined || port === null || port === "") return;
  const parsed = Number(port);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new ValidationError("SMTP port must be an integer between 1 and 65535");
  }
}

export function validateSmtpHost(host?: string | null, port?: number | string | null): void {
  validateSmtpPort(port);
  if (!host) return;
  const trimmed = host.trim();
  if (!trimmed) return;

  if (/[\s\r\n\0/?#@]/.test(trimmed)) {
    throw new ValidationError("SMTP host contains invalid characters");
  }

  if (process.env.NODE_ENV !== "production") return;

  const unwrapped =
    trimmed.startsWith("[") && trimmed.endsWith("]") ? trimmed.slice(1, -1) : trimmed;
  const normalized = unwrapped.toLowerCase().replace(/\.+$/, "");

  if (
    !normalized ||
    normalized === "localhost" ||
    normalized === "localhost.localdomain" ||
    normalized === "ip6-localhost" ||
    normalized === "ip6-loopback" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized.endsWith(".internal") ||
    isNonCanonicalNumericIp(normalized) ||
    (net.isIPv4(normalized) && isRestrictedIpv4(normalized)) ||
    (net.isIPv6(normalized.split("%")[0]) && isRestrictedIpv6(normalized))
  ) {
    throw new ValidationError(
      "Configuring internal or private network hosts as SMTP servers is restricted in production"
    );
  }
}
