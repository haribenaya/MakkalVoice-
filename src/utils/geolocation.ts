export type BrowserLocationSource = "gps_high" | "gps_network" | "ip_approx";

export interface BrowserLocationAttemptResult {
  ok: boolean;
  lat: number;
  lng: number;
  source?: BrowserLocationSource;
  permissionDenied?: boolean;
  diagnosticReason?: "permission_denied" | "position_unavailable" | "timeout" | "unsupported";
  approxCity?: string;
  approxRegion?: string;
  approxPostal?: string;
}

function requestPosition(options: PositionOptions): Promise<{
  ok: true;
  lat: number;
  lng: number;
} | {
  ok: false;
  code: number;
}> {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          ok: true,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }),
      (err) =>
        resolve({
          ok: false,
          code: err.code,
        }),
      options,
    );
  });
}

async function detectApproxIndianIpLocation(): Promise<{
  lat: number;
  lng: number;
  city: string;
  region: string;
  postal: string;
} | null> {
  // Primary free HTTPS geolocation lookup (client IP -> Indian city/state only)
  const tryEndpoint = async (
    url: string,
    parse: (data: Record<string, unknown>) => {
      lat: number;
      lng: number;
      city: string;
      region: string;
      postal: string;
    } | null,
  ) => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const json = (await res.json()) as Record<string, unknown>;
      return parse(json);
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  };

  const fromIpWho = await tryEndpoint("https://ipwho.is/", (data) => {
    if (data.success !== true || data.country_code !== "IN") return null;
    const lat = Number(data.latitude);
    const lng = Number(data.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return {
      lat,
      lng,
      city: typeof data.city === "string" ? data.city.trim() : "",
      region: typeof data.region === "string" ? data.region.trim() : "",
      postal: typeof data.postal === "string" ? data.postal.replace(/\D/g, "").slice(0, 6) : "",
    };
  });
  if (fromIpWho) return fromIpWho;

  return tryEndpoint("https://ipapi.co/json/", (data) => {
    if (data.country_code !== "IN") return null;
    const lat = Number(data.latitude);
    const lng = Number(data.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return {
      lat,
      lng,
      city: typeof data.city === "string" ? data.city.trim() : "",
      region: typeof data.region === "string" ? data.region.trim() : "",
      postal: typeof data.postal === "string" ? data.postal.replace(/\D/g, "").slice(0, 6) : "",
    };
  });
}

/**
 * Multi-tier browser location detection:
 * 1. High-accuracy GPS
 * 2. Low-accuracy Wi-Fi / OS network location (rescues Windows/desktop timeouts)
 * 3. Client-side approximate Indian city/state lookup when browser/OS/iframe blocks GPS
 */
export async function detectBrowserLocationWithFallback(): Promise<BrowserLocationAttemptResult> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    const approx = await detectApproxIndianIpLocation();
    if (approx) {
      return {
        ok: true,
        lat: approx.lat,
        lng: approx.lng,
        source: "ip_approx",
        diagnosticReason: "unsupported",
        approxCity: approx.city,
        approxRegion: approx.region,
        approxPostal: approx.postal,
      };
    }
    return {
      ok: false,
      lat: 0,
      lng: 0,
      diagnosticReason: "unsupported",
    };
  }

  // Tier 1: Exact GPS
  const highAttempt = await requestPosition({
    enableHighAccuracy: true,
    timeout: 8500,
    maximumAge: 60_000,
  });

  if (highAttempt.ok) {
    return {
      ok: true,
      lat: highAttempt.lat,
      lng: highAttempt.lng,
      source: "gps_high",
    };
  }

  let permissionDenied = highAttempt.code === 1;

  // Tier 2: Standard Wi-Fi / browser location if GPS timed out or hardware was unavailable
  if (!permissionDenied) {
    const networkAttempt = await requestPosition({
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 300_000,
    });
    if (networkAttempt.ok) {
      return {
        ok: true,
        lat: networkAttempt.lat,
        lng: networkAttempt.lng,
        source: "gps_network",
      };
    }
    permissionDenied = networkAttempt.code === 1;
  }

  // Tier 3: Approximate Indian network lookup when browser/OS/iframe blocks geolocation
  const approx = await detectApproxIndianIpLocation();
  if (approx) {
    return {
      ok: true,
      lat: approx.lat,
      lng: approx.lng,
      source: "ip_approx",
      permissionDenied,
      diagnosticReason: permissionDenied ? "permission_denied" : "position_unavailable",
      approxCity: approx.city,
      approxRegion: approx.region,
      approxPostal: approx.postal,
    };
  }

  return {
    ok: false,
    lat: 0,
    lng: 0,
    permissionDenied,
    diagnosticReason: permissionDenied
      ? "permission_denied"
      : highAttempt.code === 3
        ? "timeout"
        : "position_unavailable",
  };
}
