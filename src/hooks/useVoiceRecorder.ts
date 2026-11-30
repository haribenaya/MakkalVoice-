import { useCallback, useEffect, useRef, useState } from "react";
import { LANGUAGE_LOCALE_MAP } from "../data/languages";
import {
  getLocalizedError,
  resolveLocalizedErrorMessage,
} from "../data/localizedErrors";
import { requestAudioTranscription } from "../utils/api";
import {
  getSpeechRecognitionConstructor,
  type SpeechRecognitionLike,
} from "../utils/speech";

export interface UseVoiceRecorderOptions {
  language: string;
  onTranscript: (text: string) => void;
  onError?: (message: string) => void;
  autoStopOnSilence?: boolean;
}

export interface UseVoiceRecorderResult {
  isSupported: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  audioLevel: number; // 0..100 live mic activity meter
  elapsedSeconds: number;
  liveTranscript: string;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  cancelRecording: () => void;
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // ignore
    }
  }
  return "";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read recorded audio."));
    reader.readAsDataURL(blob);
  });
}

function normalizeForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Removes accidental full-string or consecutive-sentence duplication returned
 * by speech transcription engines or fragmented audio containers.
 */
export function deduplicateSpokenText(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";

  // 1. Check if the entire transcript is the same phrase repeated twice back-to-back
  const words = cleaned.split(" ");
  if (words.length >= 4 && words.length % 2 === 0) {
    const half = words.length / 2;
    const firstHalf = words.slice(0, half).join(" ");
    const secondHalf = words.slice(half).join(" ");
    if (normalizeForCompare(firstHalf) === normalizeForCompare(secondHalf)) {
      return firstHalf;
    }
  }

  // 2. Deduplicate consecutive identical sentences / lines
  const segments = cleaned
    .split(/(?<=[.?!।])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length <= 1) return cleaned;

  const deduped: string[] = [];
  for (const seg of segments) {
    const norm = normalizeForCompare(seg);
    const prevNorm = deduped.length > 0 ? normalizeForCompare(deduped[deduped.length - 1]) : "";
    if (norm && norm === prevNorm) continue;
    deduped.push(seg);
  }
  return deduped.join(" ");
}

export function isVoiceRecorderSupported(): boolean {
  const hasMedia =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof MediaRecorder !== "undefined";
  return hasMedia || getSpeechRecognitionConstructor() !== null;
}

let cachedServerTranscriptionAvailable: boolean | null = null;

async function hasServerTranscriptionEngine(): Promise<boolean> {
  if (cachedServerTranscriptionAvailable !== null) {
    return cachedServerTranscriptionAvailable;
  }
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 1400);
  try {
    const res = await fetch("/api/health", { signal: controller.signal });
    if (!res.ok) return true;
    const data = (await res.json()) as {
      demoFallbackActive?: boolean;
      serverTranscriptionAvailable?: boolean;
    };
    const available =
      typeof data.serverTranscriptionAvailable === "boolean"
        ? data.serverTranscriptionAvailable
        : !data.demoFallbackActive;
    cachedServerTranscriptionAvailable = available;
    return available;
  } catch {
    return true;
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Dual-Engine Voice Recorder hook:
 * - When server Gemini/Whisper transcription is active: records via MediaRecorder with parallel Web Speech live preview.
 * - When running locally at $0 without API keys: uses exclusive Web SpeechRecognition with zero hardware mic lock contention.
 */
export function useVoiceRecorder({
  language,
  onTranscript,
  onError,
  autoStopOnSilence = false,
}: UseVoiceRecorderOptions): UseVoiceRecorderResult {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalBrowserTranscriptRef = useRef<string>("");
  const interimBrowserTranscriptRef = useRef<string>("");
  const speechStopFlushTimerRef = useRef<number | null>(null);
  const speechRestartTimerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);
  const isStartingRef = useRef(false);
  const isRecordingRef = useRef(false);
  const isTranscribingRef = useRef(false);
  const sessionIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const languageRef = useRef(language);
  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);
  const autoStopRef = useRef(autoStopOnSilence);
  languageRef.current = language;
  onTranscriptRef.current = onTranscript;
  onErrorRef.current = onError;
  autoStopRef.current = autoStopOnSilence;

  const stopParallelRecognition = useCallback((abortMode: boolean) => {
    if (speechRestartTimerRef.current !== null) {
      window.clearTimeout(speechRestartTimerRef.current);
      speechRestartTimerRef.current = null;
    }
    const rec = recognitionRef.current;
    if (!rec) return;
    recognitionRef.current = null;
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      if (abortMode) rec.abort();
      else rec.stop();
    } catch {
      // Ignore already stopped recognition
    }
  }, []);

  const cleanupAudioHardware = useCallback(() => {
    stopParallelRecognition(false);
    if (speechStopFlushTimerRef.current !== null) {
      window.clearTimeout(speechStopFlushTimerRef.current);
      speechStopFlushTimerRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    isStartingRef.current = false;
    isRecordingRef.current = false;
    setAudioLevel(0);
    setElapsedSeconds(0);
    setIsRecording(false);
  }, [stopParallelRecognition]);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    sessionIdRef.current += 1;
    stopParallelRecognition(true);
    if (speechStopFlushTimerRef.current !== null) {
      window.clearTimeout(speechStopFlushTimerRef.current);
      speechStopFlushTimerRef.current = null;
    }
    finalBrowserTranscriptRef.current = "";
    interimBrowserTranscriptRef.current = "";
    setLiveTranscript("");
    const rec = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    chunksRef.current = [];
    cleanupAudioHardware();
  }, [cleanupAudioHardware, stopParallelRecognition]);

  const stopRecording = useCallback(() => {
    cancelledRef.current = false;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        cleanupAudioHardware();
      }
      return;
    }

    // Speech-Recognition-only ($0 local fallback) path: give Chrome 200ms to deliver final word result after stop()
    if (!isRecordingRef.current && !recognitionRef.current) return;
    isRecordingRef.current = false;
    if (speechRestartTimerRef.current !== null) {
      window.clearTimeout(speechRestartTimerRef.current);
      speechRestartTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already stopped recognition
    }

    if (speechStopFlushTimerRef.current !== null) {
      window.clearTimeout(speechStopFlushTimerRef.current);
    }
    const activeSid = sessionIdRef.current;
    speechStopFlushTimerRef.current = window.setTimeout(() => {
      speechStopFlushTimerRef.current = null;
      if (cancelledRef.current || sessionIdRef.current !== activeSid) return;
      const browserText = deduplicateSpokenText(
        `${finalBrowserTranscriptRef.current} ${interimBrowserTranscriptRef.current}`,
      );
      cleanupAudioHardware();
      finalBrowserTranscriptRef.current = "";
      interimBrowserTranscriptRef.current = "";
      setLiveTranscript("");
      if (browserText) {
        onTranscriptRef.current(browserText);
      } else {
        onErrorRef.current?.(getLocalizedError("MIC_NO_SPEECH", languageRef.current));
      }
    }, 200);
  }, [cleanupAudioHardware]);

  useEffect(() => {
    return () => {
      cancelRecording();
    };
  }, [cancelRecording]);

  const startRecording = useCallback(async () => {
    // Synchronous guard prevents rapid double-taps or slow getUserMedia from starting two recorders
    if (isStartingRef.current || isRecordingRef.current || isTranscribingRef.current) {
      return;
    }
    if (!isVoiceRecorderSupported()) {
      onErrorRef.current?.(getLocalizedError("MIC_UNSUPPORTED", languageRef.current));
      return;
    }

    isStartingRef.current = true;
    cancelledRef.current = false;
    chunksRef.current = [];
    finalBrowserTranscriptRef.current = "";
    interimBrowserTranscriptRef.current = "";
    setLiveTranscript("");
    const currentSessionId = sessionIdRef.current + 1;
    sessionIdRef.current = currentSessionId;

    const SpeechRecCtor = getSpeechRecognitionConstructor();
    const serverCanTranscribe = await hasServerTranscriptionEngine();
    if (cancelledRef.current || sessionIdRef.current !== currentSessionId) {
      isStartingRef.current = false;
      return;
    }

    const startBrowserRecognition = (exclusiveBrowserMode: boolean) => {
      if (!SpeechRecCtor || cancelledRef.current || sessionIdRef.current !== currentSessionId) return;
      try {
        const sr = new SpeechRecCtor();
        sr.lang = LANGUAGE_LOCALE_MAP[languageRef.current] ?? "en-IN";
        sr.continuous = true;
        sr.interimResults = true;
        sr.onresult = (ev) => {
          if (sessionIdRef.current !== currentSessionId) return;
          let finals = "";
          let interims = "";
          for (let i = 0; i < ev.results.length; i += 1) {
            const phrase = ev.results[i]?.[0]?.transcript ?? "";
            if (!phrase) continue;
            if (ev.results[i].isFinal) {
              finals += `${phrase} `;
            } else {
              interims += `${phrase} `;
            }
          }
          // Accumulate across browser auto-restarts while keeping non-empty latest
          const trimmedFinals = finals.trim();
          const trimmedInterims = interims.trim();
          if (trimmedFinals) {
            finalBrowserTranscriptRef.current = trimmedFinals;
          }
          interimBrowserTranscriptRef.current = trimmedInterims;
          const preview = `${finalBrowserTranscriptRef.current} ${trimmedInterims}`
            .replace(/\s+/g, " ")
            .trim();
          setLiveTranscript(preview);
          if (exclusiveBrowserMode && preview) {
            setAudioLevel(78);
            window.setTimeout(() => {
              if (isRecordingRef.current && sessionIdRef.current === currentSessionId) {
                setAudioLevel(28);
              }
            }, 220);
          }
        };
        sr.onerror = (ev) => {
          const errCode = (ev as { error?: string })?.error;
          if (!exclusiveBrowserMode || sessionIdRef.current !== currentSessionId) return;
          if (errCode === "not-allowed" || errCode === "service-not-allowed") {
            cleanupAudioHardware();
            onErrorRef.current?.(getLocalizedError("MIC_PERMISSION_DENIED", languageRef.current));
          } else if (errCode === "audio-capture") {
            cleanupAudioHardware();
            onErrorRef.current?.(getLocalizedError("MIC_NOT_FOUND", languageRef.current));
          }
        };
        sr.onend = () => {
          if (
            isRecordingRef.current &&
            !cancelledRef.current &&
            sessionIdRef.current === currentSessionId &&
            recognitionRef.current === sr
          ) {
            // Preserve previous finalized chunk before starting fresh continuous segment
            const carried = deduplicateSpokenText(
              `${finalBrowserTranscriptRef.current} ${interimBrowserTranscriptRef.current}`,
            );
            speechRestartTimerRef.current = window.setTimeout(() => {
              if (
                isRecordingRef.current &&
                !cancelledRef.current &&
                sessionIdRef.current === currentSessionId
              ) {
                try {
                  const nextSr = new SpeechRecCtor();
                  nextSr.lang = LANGUAGE_LOCALE_MAP[languageRef.current] ?? "en-IN";
                  nextSr.continuous = true;
                  nextSr.interimResults = true;
                  nextSr.onresult = (ev2) => {
                    if (sessionIdRef.current !== currentSessionId) return;
                    let f = "";
                    let inter = "";
                    for (let i = 0; i < ev2.results.length; i += 1) {
                      const p = ev2.results[i]?.[0]?.transcript ?? "";
                      if (!p) continue;
                      if (ev2.results[i].isFinal) f += `${p} `;
                      else inter += `${p} `;
                    }
                    const combinedFinals = [carried, f.trim()].filter(Boolean).join(" ").trim();
                    finalBrowserTranscriptRef.current = combinedFinals;
                    interimBrowserTranscriptRef.current = inter.trim();
                    setLiveTranscript(
                      `${combinedFinals} ${inter}`.replace(/\s+/g, " ").trim(),
                    );
                  };
                  nextSr.onerror = sr.onerror;
                  nextSr.onend = sr.onend;
                  nextSr.start();
                  recognitionRef.current = nextSr;
                } catch {
                  // Ignore rapid restart restrictions
                }
              }
            }, 140);
          }
        };
        sr.start();
        recognitionRef.current = sr;
      } catch {
        // Optional engine
      }
    };

    const hasMediaRecorder =
      typeof navigator !== "undefined" &&
      typeof navigator.mediaDevices?.getUserMedia === "function" &&
      typeof MediaRecorder !== "undefined";

    // Use contention-free exclusive SpeechRecognition when no server transcription key is active OR MediaRecorder is unavailable
    if ((!serverCanTranscribe || !hasMediaRecorder) && SpeechRecCtor) {
      startBrowserRecognition(true);
      isStartingRef.current = false;
      isRecordingRef.current = true;
      setIsRecording(true);
      setAudioLevel(28);
      setElapsedSeconds(0);
      const startedAt = Date.now();
      timerRef.current = setInterval(() => {
        const secs = Math.floor((Date.now() - startedAt) / 1000);
        setElapsedSeconds(secs);
        setAudioLevel((prev) => (prev > 45 ? 64 : 24 + ((secs % 3) * 10)));
        if (secs >= 60) stopRecording();
      }, 300);
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      isStartingRef.current = false;
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        onErrorRef.current?.(getLocalizedError("MIC_PERMISSION_DENIED", languageRef.current));
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        onErrorRef.current?.(getLocalizedError("MIC_NOT_FOUND", languageRef.current));
      } else {
        onErrorRef.current?.(getLocalizedError("MIC_GENERIC", languageRef.current));
      }
      return;
    }

    // If cancelled while waiting for mic permission, release tracks immediately
    if (cancelledRef.current || sessionIdRef.current !== currentSessionId) {
      stream.getTracks().forEach((track) => track.stop());
      isStartingRef.current = false;
      return;
    }

    streamRef.current = stream;
    startBrowserRecognition(false);

    // Live sound-level meter
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          void ctx.resume().catch(() => undefined);
        }
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        let heardSpeech = false;
        let lastSpeechAt = Date.now();
        const startedAtMs = Date.now();

        const updateMeter = () => {
          if (!audioCtxRef.current || sessionIdRef.current !== currentSessionId) return;
          analyser.getByteTimeDomainData(dataArray);
          let sumSq = 0;
          for (let i = 0; i < dataArray.length; i += 1) {
            const v = (dataArray[i] - 128) / 128;
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / dataArray.length);
          const pct = Math.min(100, Math.round(rms * 380));
          setAudioLevel(pct);

          if (autoStopRef.current) {
            const now = Date.now();
            if (rms > 0.032) {
              heardSpeech = true;
              lastSpeechAt = now;
            }
            if (heardSpeech && now - startedAtMs > 1400 && now - lastSpeechAt > 2400) {
              stopRecording();
              return;
            }
          }

          rafRef.current = requestAnimationFrame(updateMeter);
        };
        rafRef.current = requestAnimationFrame(updateMeter);
      }
    } catch {
      // Meter is purely visual; recording continues cleanly
    }

    const mimeType = pickSupportedMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch {
      cleanupAudioHardware();
      onErrorRef.current?.(getLocalizedError("MIC_GENERIC", languageRef.current));
      return;
    }

    mediaRecorderRef.current = recorder;
    let stopHandled = false;

    recorder.ondataavailable = (event) => {
      if (sessionIdRef.current !== currentSessionId) return;
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      if (stopHandled) return;
      stopHandled = true;

      const isStaleSession = sessionIdRef.current !== currentSessionId;
      const wasCancelled = cancelledRef.current;
      const recordedChunks = chunksRef.current;
      const finalMime = recorder.mimeType || mimeType || "audio/webm";
      const capturedBrowserSpeech = deduplicateSpokenText(
        `${finalBrowserTranscriptRef.current} ${interimBrowserTranscriptRef.current}`,
      );
      if (mediaRecorderRef.current === recorder) {
        mediaRecorderRef.current = null;
      }
      chunksRef.current = [];
      finalBrowserTranscriptRef.current = "";
      interimBrowserTranscriptRef.current = "";
      setLiveTranscript("");
      cleanupAudioHardware();

      if (isStaleSession || wasCancelled || recordedChunks.length === 0) {
        return;
      }

      const blob = new Blob(recordedChunks, { type: finalMime });
      if (blob.size < 350 && !capturedBrowserSpeech) {
        onErrorRef.current?.(getLocalizedError("MIC_TOO_SHORT", languageRef.current));
        return;
      }

      isTranscribingRef.current = true;
      setIsTranscribing(true);
      void blobToBase64(blob)
        .then((base64) => requestAudioTranscription(base64, finalMime, languageRef.current))
        .then((result) => {
          if (sessionIdRef.current !== currentSessionId) return;
          const serverText = deduplicateSpokenText(result.transcript ?? "");
          const chosen = serverText || capturedBrowserSpeech;
          if (chosen) {
            onTranscriptRef.current(chosen);
          } else {
            onErrorRef.current?.(getLocalizedError("MIC_NO_SPEECH", languageRef.current));
          }
        })
        .catch((err) => {
          if (sessionIdRef.current !== currentSessionId) return;
          if (capturedBrowserSpeech) {
            onTranscriptRef.current(capturedBrowserSpeech);
            return;
          }
          onErrorRef.current?.(
            resolveLocalizedErrorMessage(err, languageRef.current, "MIC_TRANSCRIBE_FAILED"),
          );
        })
        .finally(() => {
          isTranscribingRef.current = false;
          setIsTranscribing(false);
        });
    };

    // Start without a short timeslice so the browser produces one clean contiguous audio container
    recorder.start();
    isStartingRef.current = false;
    isRecordingRef.current = true;
    setIsRecording(true);
    setElapsedSeconds(0);

    const startedAt = Date.now();
    timerRef.current = setInterval(() => {
      const secs = Math.floor((Date.now() - startedAt) / 1000);
      setElapsedSeconds(secs);
      if (secs >= 60) {
        stopRecording();
      }
    }, 300);
  }, [cleanupAudioHardware, stopRecording]);

  return {
    isSupported: isVoiceRecorderSupported(),
    isRecording,
    isTranscribing,
    audioLevel,
    elapsedSeconds,
    liveTranscript,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
