import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  Pin,
} from "@vis.gl/react-google-maps";
import {
  Building2,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
} from "lucide-react";
import { getNearbyOfficesStrings } from "../data/nearbyOfficesTranslations";
import type {
  ComplaintFormState,
  GpsLocationResult,
  NearbyOfficeItem,
  NearbyOfficesResponse,
  PortalGuidance,
} from "../types";
import {
  fetchMapsApiKey,
  requestNearbyOffices,
  requestReverseGeocode,
  resolveEffectiveDistrict,
} from "../utils/api";

interface NearbyOfficesSectionProps {
  form: ComplaintFormState;
  userLanguage: string;
  suggestedAuthority?: string;
  portalGuidance: PortalGuidance;
  onGpsLocationResolved?: (result: GpsLocationResult) => void;
}

function isSafeHttpsUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function NearbyOfficesSection({
  form,
  userLanguage,
  suggestedAuthority,
  portalGuidance,
  onGpsLocationResolved,
}: NearbyOfficesSectionProps) {
  const ns = useMemo(() => getNearbyOfficesStrings(userLanguage), [userLanguage]);
  const [mapsApiKey, setMapsApiKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [data, setData] = useState<NearbyOfficesResponse | null>(null);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsStatusMessage, setGpsStatusMessage] = useState<string | null>(null);
  const [gpsErrorMessage, setGpsErrorMessage] = useState<string | null>(null);
  const [selectedOfficeId, setSelectedOfficeId] = useState<string | null>(null);

  const effectiveDistrict = resolveEffectiveDistrict(form);
  const hasGps = typeof form.gpsLat === "number" && typeof form.gpsLng === "number";

  useEffect(() => {
    let active = true;
    void fetchMapsApiKey().then((key) => {
      if (active && key) setMapsApiKey(key);
    });
    return () => {
      active = false;
    };
  }, []);

  const loadOffices = useCallback(async () => {
    if (!form.state && !effectiveDistrict && !form.town.trim() && !hasGps) {
      setData(null);
      return;
    }

    setLoading(true);
    setErrorText(null);
    try {
      const response = await requestNearbyOffices(form, {
        suggestedAuthority,
        primaryPortalId: portalGuidance.primary.id,
        portalName: portalGuidance.primary.name,
        portalHelpline: portalGuidance.primary.helpline,
      });
      setData(response);
      if (response.offices.length > 0) {
        setSelectedOfficeId(response.offices[0].id);
      }
    } catch {
      setErrorText(ns.error);
    } finally {
      setLoading(false);
    }
  }, [
    effectiveDistrict,
    form,
    hasGps,
    ns.error,
    portalGuidance.primary.helpline,
    portalGuidance.primary.id,
    portalGuidance.primary.name,
    suggestedAuthority,
  ]);

  useEffect(() => {
    void loadOffices();
  }, [
    loadOffices,
    form.category,
    form.state,
    effectiveDistrict,
    form.town,
    form.gpsLat,
    form.gpsLng,
    portalGuidance.primary.id,
  ]);

  const handleRequestGps = () => {
    if (detectingGps) return;
    setGpsErrorMessage(null);
    setGpsStatusMessage(null);

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGpsErrorMessage(ns.gpsPermissionDenied);
      return;
    }

    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const geo = await requestReverseGeocode(
            position.coords.latitude,
            position.coords.longitude,
          );
          onGpsLocationResolved?.(geo);
          setGpsStatusMessage(
            geo.formattedAddress
              ? `${ns.gpsUpdatedNote} (${geo.formattedAddress})`
              : ns.gpsUpdatedNote,
          );
        } catch {
          // Even if reverse geocode fails, still apply coordinates so distances calculate
          onGpsLocationResolved?.({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            state: form.state,
            district: effectiveDistrict,
            town: form.town,
            street: form.street,
            pincode: form.pincode,
            formattedAddress: "",
          });
          setGpsStatusMessage(ns.gpsUpdatedNote);
        } finally {
          setDetectingGps(false);
        }
      },
      () => {
        setDetectingGps(false);
        setGpsErrorMessage(ns.gpsPermissionDenied);
      },
      {
        enableHighAccuracy: true,
        timeout: 12_000,
        maximumAge: 30_000,
      },
    );
  };

  const officesWithCoords = useMemo(
    () =>
      (data?.offices ?? []).filter(
        (office): office is NearbyOfficeItem & { lat: number; lng: number } =>
          typeof office.lat === "number" && typeof office.lng === "number",
      ),
    [data?.offices],
  );

  const mapCenter = useMemo(() => {
    const selected = officesWithCoords.find((o) => o.id === selectedOfficeId);
    if (selected) return { lat: selected.lat, lng: selected.lng };
    if (officesWithCoords[0]) {
      return { lat: officesWithCoords[0].lat, lng: officesWithCoords[0].lng };
    }
    if (hasGps && typeof form.gpsLat === "number" && typeof form.gpsLng === "number") {
      return { lat: form.gpsLat, lng: form.gpsLng };
    }
    return null;
  }, [form.gpsLat, form.gpsLng, hasGps, officesWithCoords, selectedOfficeId]);

  const sourceBadge =
    data?.source === "places_new"
      ? ns.sourcePlacesBadge
      : data?.source === "gemini_maps"
        ? ns.sourceGeminiBadge
        : data?.source === "osm_nominatim"
          ? ns.sourceOsmBadge
          : ns.sourceSearchBadge;

  return (
    <section
      aria-labelledby="nearby-offices-heading"
      className="no-print bg-white border border-slate-200/90 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.05)] p-5 sm:p-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {ns.kicker}
          </p>
          <h2
            id="nearby-offices-heading"
            className="mt-1.5 font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-950"
          >
            {ns.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
            {ns.subtitle}
          </p>
          {data?.departmentLabel && (
            <p className="mt-2.5 text-xs sm:text-sm text-slate-800">
              <strong className="font-semibold text-slate-950">{ns.departmentLabel}:</strong>{" "}
              <span className="font-medium text-blue-800">{data.departmentLabel}</span>
              {data.locationLabel ? (
                <span className="text-slate-500"> · {data.locationLabel}</span>
              ) : null}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRequestGps}
            disabled={detectingGps || loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap min-h-[42px] disabled:opacity-50"
          >
            {detectingGps ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Crosshair className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{detectingGps ? ns.detectingGps : ns.useGpsBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => void loadOffices()}
            disabled={loading}
            aria-label={ns.retryBtn}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300/90 rounded-xl transition-colors min-h-[42px] disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {gpsStatusMessage && (
        <p
          role="status"
          className="mt-4 text-xs font-medium text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 leading-relaxed"
        >
          {gpsStatusMessage}
        </p>
      )}

      {gpsErrorMessage && (
        <p
          role="alert"
          className="mt-4 text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 leading-relaxed"
        >
          {gpsErrorMessage}
        </p>
      )}

      {loading ? (
        <div className="mt-6 py-10 flex items-center justify-center gap-2.5 text-sm text-slate-600 bg-slate-50/70 border border-slate-200/80 rounded-xl">
          <Loader2 className="w-4 h-4 animate-spin text-blue-700 shrink-0" aria-hidden="true" />
          <span>{ns.loading}</span>
        </div>
      ) : errorText ? (
        <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-amber-950">
          <span>{errorText}</span>
          <button
            type="button"
            onClick={() => void loadOffices()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            {ns.retryBtn}
          </button>
        </div>
      ) : !data || data.offices.length === 0 ? (
        <div className="mt-6 p-5 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-slate-600">
          {ns.emptyState}
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {mapsApiKey && mapCenter && officesWithCoords.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-slate-500">{ns.mapHint}</p>
              <div className="w-full h-64 rounded-xl overflow-hidden border border-slate-300/90 bg-slate-100">
                <APIProvider apiKey={mapsApiKey}>
                  <GoogleMap
                    defaultCenter={mapCenter}
                    center={mapCenter}
                    defaultZoom={13}
                    mapId="DEMO_MAP_ID"
                    gestureHandling="greedy"
                    disableDefaultUI={false}
                    streetViewControl={false}
                    mapTypeControl={false}
                    internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                    className="w-full h-full"
                  >
                    {hasGps &&
                      typeof form.gpsLat === "number" &&
                      typeof form.gpsLng === "number" && (
                        <AdvancedMarker
                          position={{ lat: form.gpsLat, lng: form.gpsLng }}
                          title="Your Location"
                        >
                          <Pin
                            background="#0f172a"
                            glyphColor="#ffffff"
                            borderColor="#334155"
                          />
                        </AdvancedMarker>
                      )}
                    {officesWithCoords.map((office) => (
                      <AdvancedMarker
                        key={office.id}
                        position={{ lat: office.lat, lng: office.lng }}
                        title={office.name}
                        onClick={() => setSelectedOfficeId(office.id)}
                      >
                        <Pin
                          background={
                            selectedOfficeId === office.id ? "#1d4ed8" : "#047857"
                          }
                          glyphColor="#ffffff"
                          borderColor={
                            selectedOfficeId === office.id ? "#1e3a8a" : "#064e3b"
                          }
                        />
                      </AdvancedMarker>
                    ))}
                  </GoogleMap>
                </APIProvider>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.offices.map((office) => {
              const isSelected = selectedOfficeId === office.id;
              return (
                <article
                  key={office.id}
                  onClick={() => setSelectedOfficeId(office.id)}
                  className={`p-4 sm:p-5 rounded-xl border flex flex-col justify-between gap-4 transition-colors ${
                    isSelected
                      ? "bg-blue-50/40 border-blue-300"
                      : "bg-slate-50/60 border-slate-200/90 hover:border-slate-300"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-base font-semibold text-slate-950 leading-snug">
                        {office.name}
                      </h3>
                      {typeof office.distanceKm === "number" && (
                        <span className="font-mono text-xs font-semibold tabular-nums text-blue-800 bg-blue-100/80 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                          {office.distanceKm} {ns.distanceSuffix}
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-1.5">
                      <MapPin
                        className="w-4 h-4 text-slate-400 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{office.address}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      {typeof office.openNow === "boolean" && (
                        <span
                          className={`font-semibold ${
                            office.openNow ? "text-emerald-700" : "text-amber-800"
                          }`}
                        >
                          {office.openNow ? ns.openNow : ns.closedNow}
                        </span>
                      )}

                      {office.phone && (
                        <a
                          href={`tel:${office.phone.replace(/[^+\d]/g, "")}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-slate-900 hover:text-blue-700"
                        >
                          <Phone className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                          <span>{office.phone}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
                    {isSafeHttpsUrl(office.mapsUri) && (
                      <a
                        href={office.mapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300/90 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <MapPin className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        <span>{ns.viewOnMap}</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" aria-hidden="true" />
                      </a>
                    )}

                    {isSafeHttpsUrl(office.directionsUri) && (
                      <a
                        href={office.directionsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{ns.getDirections}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>{sourceBadge}</span>
            {data?.source !== "osm_nominatim" ? <span>{ns.googleMapsAttribution}</span> : <span>OpenStreetMap</span>}
          </div>
        </div>
      )}
    </section>
  );
}
