import { useCallback, useEffect, useRef, useState } from "react";
import { LANGUAGE_LOCALE_MAP } from "../data/languages";
import { resolveLocalizedErrorMessage } from "../data/localizedErrors";
import type { ComplaintCategory, SubmissionMode } from "../types";
import {
  getSpeechRecognitionConstructor,
  speakText,
  stopSpeakingText,
  type SpeechRecognitionLike,
} from "../utils/speech";

export type LiveVoiceStatus =
  | "idle"
  | "connecting"
  | "listening"
  | "speaking"
  | "drafting"
  | "paused"
  | "error";

export interface LiveIntakePatch {
  detectedSpokenLanguage?: string;
  complaint?: string;
  category?: ComplaintCategory;
  mode?: SubmissionMode;
  state?: string;
  district?: string;
  town?: string;
  street?: string;
  pincode?: string;
  gpsLat?: number;
  gpsLng?: number;
  name?: string;
  contact?: string;
  referenceNumber?: string;
  followupQuestion?: string;
  followupAnswer?: string;
}

export interface LiveTranscriptItem {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export interface LiveVoiceCommandResult {
  success: boolean;
  [key: string]: unknown;
}

interface UseLiveVoiceFlowOptions {
  /** Soft hint for the initial welcome greeting ONLY — spoken language is auto-detected independently. */
  hintLanguage: string;
  /** Dashboard UI language used only for localizing error fallback messages if needed. */
  uiLanguage: string;
  onIntakeUpdate: (patch: LiveIntakePatch) => void;
  onGenerateDraftCommand: (
    draftLanguage: string,
    spokenLanguage: string,
  ) => Promise<LiveVoiceCommandResult>;
  onExecuteVoiceAction: (
    action: string,
    spokenLanguage: string,
    args?: Record<string, unknown>,
  ) => Promise<LiveVoiceCommandResult>;
  onRequestGpsLocation?: (spokenLanguage: string) => Promise<LiveVoiceCommandResult>;
  onFindNearbyOffices?: (spokenLanguage: string) => Promise<LiveVoiceCommandResult>;
  onSessionClosedByVoice?: () => void;
}

function downsampleFloat32To16k(
  input: Float32Array,
  inputSampleRate: number,
): Int16Array {
  if (Math.abs(inputSampleRate - 16000) < 1) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i += 1) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  const ratio = inputSampleRate / 16000;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const out = new Int16Array(newLength);
  for (let i = 0; i < newLength; i += 1) {
    const srcPos = i * ratio;
    const idx0 = Math.min(input.length - 1, Math.floor(srcPos));
    const idx1 = Math.min(input.length - 1, idx0 + 1);
    const frac = srcPos - idx0;
    const sample = input[idx0] * (1 - frac) + input[idx1] * frac;
    const clamped = Math.max(-1, Math.min(1, sample));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return out;
}

function int16ToBase64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function decodeBase64Pcm24k(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const byteLen = binary.length;
  const bytes = new Uint8Array(byteLen);
  for (let i = 0; i < byteLen; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(byteLen / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  const floats = new Float32Array(new ArrayBuffer(sampleCount * 4));
  for (let i = 0; i < sampleCount; i += 1) {
    floats[i] = view.getInt16(i * 2, true) / 32768;
  }
  return floats;
}

export function useLiveVoiceFlow({
  hintLanguage,
  uiLanguage,
  onIntakeUpdate,
  onGenerateDraftCommand,
  onExecuteVoiceAction,
  onRequestGpsLocation,
  onFindNearbyOffices,
  onSessionClosedByVoice,
}: UseLiveVoiceFlowOptions) {
  const [status, setStatus] = useState<LiveVoiceStatus>("idle");
  const [micPaused, setMicPaused] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [detectedSpokenLanguage, setDetectedSpokenLanguage] = useState<string | null>(null);
  const [voiceEnglishOnly, setVoiceEnglishOnly] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [transcripts, setTranscripts] = useState<LiveTranscriptItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Refs to guarantee zero stale closures in audio / WebSocket callbacks
  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const silentGainRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const micPausedRef = useRef<boolean>(false);
  const aiSpeakingRef = useRef<boolean>(false);
  const playbackCooldownUntilRef = useRef<number>(0);
  const lastTranscriptTextRef = useRef<{ user: string; assistant: string }>({
    user: "",
    assistant: "",
  });
  const statusRef = useRef<LiveVoiceStatus>("idle");
  const detectedLangRef = useRef<string>(hintLanguage);
  const timerRef = useRef<number | null>(null);
  const isClosingRef = useRef<boolean>(false);
  const demoModeRef = useRef<boolean>(false);
  const englishOnlyRef = useRef<boolean>(false);
  const demoRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const demoRestartTimerRef = useRef<number | null>(null);
  const demoStartEpochRef = useRef<number>(0);
  const startDemoRecognitionRef = useRef<((langName: string) => void) | null>(null);
  const assistantTurnEndedRef = useRef<boolean>(false);

  const onIntakeUpdateRef = useRef(onIntakeUpdate);
  const onGenerateDraftRef = useRef(onGenerateDraftCommand);
  const onExecuteActionRef = useRef(onExecuteVoiceAction);
  const onRequestGpsRef = useRef(onRequestGpsLocation);
  const onFindNearbyOfficesRef = useRef(onFindNearbyOffices);
  const onSessionClosedRef = useRef(onSessionClosedByVoice);
  const uiLangRef = useRef(uiLanguage);

  onIntakeUpdateRef.current = onIntakeUpdate;
  onGenerateDraftRef.current = onGenerateDraftCommand;
  onExecuteActionRef.current = onExecuteVoiceAction;
  onRequestGpsRef.current = onRequestGpsLocation;
  onFindNearbyOfficesRef.current = onFindNearbyOffices;
  onSessionClosedRef.current = onSessionClosedByVoice;
  uiLangRef.current = uiLanguage;
  statusRef.current = status;

  const stopAllPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already stopped sources
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    aiSpeakingRef.current = false;
    setAiSpeaking(false);
    if (statusRef.current === "speaking") {
      setStatus(micPausedRef.current ? "paused" : "listening");
    }
  }, []);

  const schedulePcm24kPlayback = useCallback((base64Audio: string) => {
    const ctx = outputAudioCtxRef.current;
    if (!ctx) return;

    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const floats = decodeBase64Pcm24k(base64Audio);
    if (floats.length === 0) return;

    const buffer = ctx.createBuffer(1, floats.length, 24000);
    buffer.copyToChannel(floats, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    aiSpeakingRef.current = true;
    setAiSpeaking(true);
    if (statusRef.current !== "drafting") {
      setStatus("speaking");
    }

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        aiSpeakingRef.current = false;
        playbackCooldownUntilRef.current = performance.now() + 450;
        setAiSpeaking(false);
        if (statusRef.current === "speaking") {
          setStatus(micPausedRef.current ? "paused" : "listening");
        }
      }
    };

    source.start(startAt);
  }, []);

  const appendTranscriptChunk = useCallback((role: "user" | "assistant", chunk: string) => {
    const normalizedChunk = chunk.replace(/[\r\n]+/g, " ").replace(/ {2,}/g, " ");
    const trimmedChunk = normalizedChunk.trim();
    if (!trimmedChunk) return;

    const startsNewTurn = role === "assistant" && assistantTurnEndedRef.current;
    if (role === "assistant") {
      assistantTurnEndedRef.current = false;
    } else {
      assistantTurnEndedRef.current = false;
    }

    const fixSpacing = (raw: string) =>
      raw
        .replace(/([.!?।॥,:;])([^\s.!?।॥,:;"'”’)\]\d])/gu, "$1 $2")
        .replace(/ {2,}/g, " ");

    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (!startsNewTurn && last && last.role === role) {
        // Ignore exact back-to-back duplicate chunk emissions
        if (trimmedChunk.length >= 6 && last.text.trim().endsWith(trimmedChunk)) {
          return prev;
        }
        const needsJoinSpace =
          last.text.length > 0 &&
          normalizedChunk.length > 0 &&
          /[.!?।॥,:;]$/.test(last.text) &&
          !/^\s/.test(normalizedChunk);
        const rawJoined = needsJoinSpace
          ? `${last.text} ${normalizedChunk}`
          : `${last.text}${normalizedChunk}`;
        const joinedFixed = fixSpacing(rawJoined);
        lastTranscriptTextRef.current[role] = joinedFixed.trim().toLowerCase();
        return [...prev.slice(0, -1), { ...last, text: joinedFixed }];
      }
      const freshText = fixSpacing(normalizedChunk.trimStart());
      const freshNorm = freshText.trim().toLowerCase();
      // Prevent repeating the exact same complete turn back-to-back from silence/noise
      if (freshNorm.length >= 10 && freshNorm === lastTranscriptTextRef.current[role]) {
        return prev;
      }
      lastTranscriptTextRef.current[role] = freshNorm;
      return [
        ...prev.slice(-28),
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          text: freshText,
        },
      ];
    });
  }, []);

  const teardownResources = useCallback(() => {
    isClosingRef.current = true;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    stopAllPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore
      }
      sourceNodeRef.current = null;
    }

    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect();
      } catch {
        // Ignore
      }
      silentGainRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      void inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current) {
      void outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
          wsRef.current.close(1000, "User ended session");
        }
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    setMicLevel(0);
    setAiSpeaking(false);
    setMicPaused(false);
    micPausedRef.current = false;
    demoModeRef.current = false;
    englishOnlyRef.current = false;
    startDemoRecognitionRef.current = null;
    if (demoRestartTimerRef.current !== null) {
      window.clearTimeout(demoRestartTimerRef.current);
      demoRestartTimerRef.current = null;
    }
    if (demoRecognitionRef.current) {
      try {
        demoRecognitionRef.current.onresult = null;
        demoRecognitionRef.current.onerror = null;
        demoRecognitionRef.current.onend = null;
        demoRecognitionRef.current.abort();
      } catch {
        // Ignore
      }
      demoRecognitionRef.current = null;
    }
    stopSpeakingText();
  }, [stopAllPlayback]);

  const stopSession = useCallback(() => {
    teardownResources();
    setVoiceEnglishOnly(false);
    setStatus("idle");
  }, [teardownResources]);

  const startSession = useCallback(async () => {
    teardownResources();
    isClosingRef.current = false;
    setErrorMessage(null);
    setTranscripts([]);
    setDetectedSpokenLanguage(null);
    setVoiceEnglishOnly(false);
    detectedLangRef.current = hintLanguage;
    setElapsedSeconds(0);
    setStatus("connecting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      if (isClosingRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mediaStreamRef.current = stream;

      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      const inputCtx = new AudioCtxCtor({ sampleRate: 16000 });
      const outputCtx = new AudioCtxCtor({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;

      if (inputCtx.state === "suspended") await inputCtx.resume();
      if (outputCtx.state === "suspended") await outputCtx.resume();

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/api/live-voice?hintLanguage=${encodeURIComponent(hintLanguage)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(2048, 1, 1);
      // Connect through zero-gain node so mic audio never echoes into speakers
      const silentGain = inputCtx.createGain();
      silentGain.gain.value = 0;

      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(inputCtx.destination);

      sourceNodeRef.current = source;
      processorRef.current = processor;
      silentGainRef.current = silentGain;

      let lastLevelTick = 0;
      processor.onaudioprocess = (event) => {
        if (isClosingRef.current || micPausedRef.current) return;
        const activeWs = wsRef.current;
        if (!activeWs || activeWs.readyState !== WebSocket.OPEN) return;

        const now = performance.now();
        // Echo & Feedback Shield: While AI voice is playing out of the speaker (or within 450ms after),
        // do not feed speaker echo back into Gemini Live.
        if (aiSpeakingRef.current || now < playbackCooldownUntilRef.current) {
          if (now - lastLevelTick > 100) {
            lastLevelTick = now;
            setMicLevel(0);
          }
          return;
        }

        const channelData = event.inputBuffer.getChannelData(0);

        // Compute RMS energy on every frame so background room fan / static noise is gated out cleanly
        let sumSq = 0;
        const step = 2;
        const count = Math.ceil(channelData.length / step);
        for (let i = 0; i < channelData.length; i += step) {
          sumSq += channelData[i] * channelData[i];
        }
        const rms = Math.sqrt(sumSq / Math.max(1, count));

        // Ambient Noise Gate: RMS below 0.013 is room silence / background hum.
        // Send pure digital silence so Gemini VAD detects end-of-speech cleanly without hallucinating words from room noise.
        const isAmbientNoiseOnly = rms < 0.013;

        if (now - lastLevelTick > 65) {
          lastLevelTick = now;
          setMicLevel(isAmbientNoiseOnly ? 0 : Math.min(100, Math.round(rms * 380)));
        }

        const pcm16k = isAmbientNoiseOnly
          ? new Int16Array(Math.max(1, Math.round(channelData.length * (16000 / inputCtx.sampleRate))))
          : downsampleFloat32To16k(channelData, inputCtx.sampleRate);
        const base64Audio = int16ToBase64(pcm16k);
        activeWs.send(JSON.stringify({ type: "audio", audio: base64Audio }));
      };

      ws.onopen = () => {
        if (isClosingRef.current) return;
        timerRef.current = window.setInterval(() => {
          setElapsedSeconds((prev) => prev + 1);
        }, 1000);
      };

      ws.onmessage = async (event) => {
        if (isClosingRef.current) return;
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            demoMode?: boolean;
            apiKeyConfigured?: boolean;
            data?: unknown;
            text?: string;
            callId?: string;
            name?: string;
            args?: Record<string, unknown>;
            code?: string;
            message?: string;
          };

          const releasePcmCaptureStream = () => {
            try {
              if (processorRef.current) {
                processorRef.current.onaudioprocess = null;
                processorRef.current.disconnect();
                processorRef.current = null;
              }
              if (sourceNodeRef.current) {
                sourceNodeRef.current.disconnect();
                sourceNodeRef.current = null;
              }
              if (silentGainRef.current) {
                silentGainRef.current.disconnect();
                silentGainRef.current = null;
              }
              if (mediaStreamRef.current) {
                mediaStreamRef.current.getTracks().forEach((t) => t.stop());
                mediaStreamRef.current = null;
              }
              if (inputAudioCtxRef.current) {
                void inputAudioCtxRef.current.close().catch(() => {});
                inputAudioCtxRef.current = null;
              }
            } catch {
              // Ignore cleanup race
            }
          };

          const startDemoRecognition = (langName: string) => {
            if (isClosingRef.current || !demoModeRef.current || micPausedRef.current) return;
            const Ctor = getSpeechRecognitionConstructor();
            if (!Ctor) return;

            demoStartEpochRef.current += 1;
            const epoch = demoStartEpochRef.current;

            if (demoRestartTimerRef.current !== null) {
              window.clearTimeout(demoRestartTimerRef.current);
              demoRestartTimerRef.current = null;
            }

            let hadPrevious = false;
            if (demoRecognitionRef.current) {
              hadPrevious = true;
              try {
                demoRecognitionRef.current.onresult = null;
                demoRecognitionRef.current.onerror = null;
                demoRecognitionRef.current.onend = null;
                demoRecognitionRef.current.abort();
              } catch {
                // Ignore stop race
              }
              demoRecognitionRef.current = null;
            }

            const launchRecognizer = () => {
              if (
                isClosingRef.current ||
                !demoModeRef.current ||
                micPausedRef.current ||
                demoStartEpochRef.current !== epoch
              ) {
                return;
              }
              try {
                const rec = new Ctor();
                const targetLocale = englishOnlyRef.current
                  ? "en-IN"
                  : (LANGUAGE_LOCALE_MAP[langName] ?? "en-IN");
                rec.lang = targetLocale;
                rec.continuous = true;
                rec.interimResults = false;

                rec.onresult = (ev) => {
                  if (
                    isClosingRef.current ||
                    micPausedRef.current ||
                    aiSpeakingRef.current ||
                    performance.now() < playbackCooldownUntilRef.current ||
                    demoStartEpochRef.current !== epoch
                  ) {
                    return;
                  }
                  for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
                    if (ev.results[i].isFinal) {
                      const alt = ev.results[i][0] as { transcript: string; confidence?: number };
                      const spoken = alt?.transcript?.trim();
                      const confidence = typeof alt?.confidence === "number" ? alt.confidence : 1;
                      // Ignore low-confidence or single-character ambient noise artifacts
                      if (!spoken || spoken.length < 2 || (confidence > 0 && confidence < 0.35)) {
                        continue;
                      }
                      if (wsRef.current?.readyState === WebSocket.OPEN) {
                        setMicLevel(72);
                        window.setTimeout(() => setMicLevel(18), 260);
                        wsRef.current.send(JSON.stringify({ type: "text", text: spoken }));
                      }
                    }
                  }
                };

                rec.onerror = (errEv) => {
                  const errCode = (errEv as { error?: string })?.error;
                  if (errCode === "audio-capture") {
                    releasePcmCaptureStream();
                  } else if (errCode === "language-not-supported") {
                    setErrorMessage(
                      `Browser voice recognition for ${langName} is not supported in this browser. Try Google Chrome or add GEMINI_API_KEY in .env.`,
                    );
                  }
                };

                rec.onend = () => {
                  if (
                    !isClosingRef.current &&
                    demoModeRef.current &&
                    !micPausedRef.current &&
                    demoRecognitionRef.current === rec &&
                    demoStartEpochRef.current === epoch
                  ) {
                    demoRestartTimerRef.current = window.setTimeout(() => {
                      if (
                        !isClosingRef.current &&
                        demoModeRef.current &&
                        !micPausedRef.current &&
                        demoStartEpochRef.current === epoch
                      ) {
                        startDemoRecognition(
                          englishOnlyRef.current ? "English" : detectedLangRef.current || hintLanguage,
                        );
                      }
                    }, 180);
                  }
                };

                rec.start();
                demoRecognitionRef.current = rec;
              } catch {
                // Browser speech recognition optional
              }
            };

            // Give Chromium 220ms to release the mic hardware after aborting an earlier locale recognizer
            if (hadPrevious) {
              demoRestartTimerRef.current = window.setTimeout(launchRecognizer, 220);
            } else {
              launchRecognizer();
            }
          };
          startDemoRecognitionRef.current = startDemoRecognition;

          if (msg.type === "ready") {
            demoModeRef.current = Boolean(msg.demoMode);
            const isEnglishOnly = Boolean(msg.demoMode) && msg.apiKeyConfigured === false;
            englishOnlyRef.current = isEnglishOnly;
            setVoiceEnglishOnly(isEnglishOnly);
            if (isEnglishOnly) {
              detectedLangRef.current = "English";
              setDetectedSpokenLanguage("English");
            }
            setStatus(micPausedRef.current ? "paused" : "listening");
            if (demoModeRef.current) {
              // Release raw PCM mic stream immediately so Web SpeechRecognition gets exclusive mic access on Windows/Chrome
              releasePcmCaptureStream();
              startDemoRecognition(isEnglishOnly ? "English" : detectedLangRef.current || hintLanguage);
            }
          } else if (msg.type === "audio" && typeof msg.data === "string") {
            schedulePcm24kPlayback(msg.data);
          } else if (msg.type === "interrupted") {
            stopAllPlayback();
          } else if (msg.type === "turn_complete") {
            assistantTurnEndedRef.current = true;
            if (activeSourcesRef.current.size === 0 && statusRef.current !== "drafting") {
              setStatus(micPausedRef.current ? "paused" : "listening");
            }
          } else if (msg.type === "input_transcript" && typeof msg.text === "string") {
            appendTranscriptChunk("user", msg.text);
          } else if (msg.type === "output_transcript" && typeof msg.text === "string") {
            appendTranscriptChunk("assistant", msg.text);
            if (demoModeRef.current && msg.text.trim()) {
              const langName = englishOnlyRef.current
                ? "English"
                : detectedLangRef.current || hintLanguage;
              const locale = englishOnlyRef.current
                ? "en-IN"
                : (LANGUAGE_LOCALE_MAP[langName] ?? "en-IN");
              speakText(
                msg.text.trim(),
                locale,
                () => {
                  aiSpeakingRef.current = true;
                  setAiSpeaking(true);
                  if (statusRef.current !== "drafting") setStatus("speaking");
                },
                () => {
                  aiSpeakingRef.current = false;
                  playbackCooldownUntilRef.current = performance.now() + 450;
                  setAiSpeaking(false);
                  if (!isClosingRef.current && statusRef.current === "speaking") {
                    setStatus(micPausedRef.current ? "paused" : "listening");
                  }
                },
                undefined,
                langName,
              );
            }
          } else if (msg.type === "intake_update" && msg.data && typeof msg.data === "object") {
            const patch = msg.data as LiveIntakePatch;
            if (patch.detectedSpokenLanguage && !englishOnlyRef.current) {
              const prevLang = detectedLangRef.current;
              detectedLangRef.current = patch.detectedSpokenLanguage;
              setDetectedSpokenLanguage(patch.detectedSpokenLanguage);
              if (demoModeRef.current && prevLang !== patch.detectedSpokenLanguage) {
                startDemoRecognition(patch.detectedSpokenLanguage);
              }
            }
            onIntakeUpdateRef.current(patch);
          } else if (msg.type === "voice_command" && msg.callId && msg.name) {
            const callId = msg.callId;
            const fnName = msg.name;
            const args = msg.args ?? {};
            let result: LiveVoiceCommandResult = { success: false };

            if (fnName === "generate_official_draft") {
              setStatus("drafting");
              const requestedDraftLang =
                typeof args.draftLanguage === "string" && args.draftLanguage.trim()
                  ? args.draftLanguage.trim()
                  : "English";
              try {
                result = await onGenerateDraftRef.current(
                  requestedDraftLang,
                  detectedLangRef.current || hintLanguage,
                );
              } catch (err) {
                result = {
                  success: false,
                  error: resolveLocalizedErrorMessage(err, uiLangRef.current),
                };
              } finally {
                if (!isClosingRef.current) {
                  setStatus(micPausedRef.current ? "paused" : "listening");
                }
              }
            } else if (fnName === "execute_voice_action") {
              const action = typeof args.action === "string" ? args.action.trim() : "";
              try {
                result = await onExecuteActionRef.current(
                  action,
                  detectedLangRef.current || hintLanguage,
                  args,
                );
              } catch (err) {
                result = {
                  success: false,
                  error: resolveLocalizedErrorMessage(err, uiLangRef.current),
                };
              }

              if (action === "end_voice_flow") {
                if (wsRef.current?.readyState === WebSocket.OPEN) {
                  wsRef.current.send(
                    JSON.stringify({
                      type: "tool_response",
                      callId,
                      name: fnName,
                      response: result,
                    }),
                  );
                }
                // Let the brief farewell audio finish cleanly before closing
                window.setTimeout(() => {
                  if (!isClosingRef.current) {
                    teardownResources();
                    setStatus("idle");
                    onSessionClosedRef.current?.();
                  }
                }, 2600);
                return;
              }
            } else if (fnName === "request_gps_location") {
              const consentConfirmed = Boolean(args.consentConfirmed);
              if (!consentConfirmed) {
                result = {
                  success: false,
                  error:
                    "GPS consent was not confirmed by the citizen. Ask permission first or ask their location verbally.",
                };
              } else if (onRequestGpsRef.current) {
                try {
                  result = await onRequestGpsRef.current(
                    detectedLangRef.current || hintLanguage,
                  );
                } catch (err) {
                  result = {
                    success: false,
                    error: resolveLocalizedErrorMessage(err, uiLangRef.current),
                  };
                }
              } else {
                result = { success: false, error: "GPS detection handler is not available." };
              }
            } else if (fnName === "find_nearby_offices") {
              if (onFindNearbyOfficesRef.current) {
                try {
                  result = await onFindNearbyOfficesRef.current(
                    detectedLangRef.current || hintLanguage,
                  );
                } catch (err) {
                  result = {
                    success: false,
                    error: resolveLocalizedErrorMessage(err, uiLangRef.current),
                  };
                }
              } else {
                result = { success: false, error: "Nearby office lookup handler is not available." };
              }
            }

            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(
                JSON.stringify({
                  type: "tool_response",
                  callId,
                  name: fnName,
                  response: result,
                }),
              );
            }
          } else if (msg.type === "error") {
            const errObj = Object.assign(new Error(msg.message || "Live voice error"), {
              code: msg.code,
            });
            setErrorMessage(resolveLocalizedErrorMessage(errObj, uiLangRef.current));
            setStatus("error");
            teardownResources();
          } else if (msg.type === "session_closed") {
            teardownResources();
            setStatus("idle");
          }
        } catch {
          // Ignore malformed WS frames
        }
      };

      ws.onerror = () => {
        if (isClosingRef.current) return;
        setErrorMessage(
          resolveLocalizedErrorMessage(
            Object.assign(new Error("Live voice connection interrupted"), { code: "NETWORK_ERROR" }),
            uiLangRef.current,
          ),
        );
        setStatus("error");
        teardownResources();
      };

      ws.onclose = (ev) => {
        if (isClosingRef.current) return;
        if (ev.code !== 1000 && statusRef.current !== "error") {
          setErrorMessage(
            resolveLocalizedErrorMessage(
              Object.assign(new Error("Live voice session closed"), { code: "AI_UNAVAILABLE" }),
              uiLangRef.current,
            ),
          );
          setStatus("error");
        }
        teardownResources();
      };
    } catch (err) {
      const domName = (err as { name?: string })?.name;
      if (domName === "NotAllowedError" || domName === "PermissionDeniedError") {
        setErrorMessage("MIC_PERMISSION_DENIED");
      } else {
        setErrorMessage(resolveLocalizedErrorMessage(err, uiLangRef.current));
      }
      setStatus("error");
      teardownResources();
    }
  }, [
    appendTranscriptChunk,
    hintLanguage,
    schedulePcm24kPlayback,
    stopAllPlayback,
    teardownResources,
  ]);

  const toggleMicPause = useCallback(() => {
    const nextPaused = !micPausedRef.current;
    micPausedRef.current = nextPaused;
    setMicPaused(nextPaused);
    if (nextPaused) {
      setMicLevel(0);
      if (demoRecognitionRef.current) {
        try {
          demoRecognitionRef.current.onend = null;
          demoRecognitionRef.current.abort();
        } catch {
          // Ignore
        }
        demoRecognitionRef.current = null;
      }
      if (statusRef.current === "listening") {
        setStatus("paused");
      }
    } else {
      if (demoModeRef.current) {
        startDemoRecognitionRef.current?.(
          englishOnlyRef.current ? "English" : detectedLangRef.current || hintLanguage,
        );
      }
      if (statusRef.current === "paused") {
        setStatus("listening");
      }
    }
  }, [hintLanguage]);

  const setSpokenLanguage = useCallback((lang: string) => {
    const trimmed = lang.trim();
    if (!trimmed) return;
    if (englishOnlyRef.current) {
      detectedLangRef.current = "English";
      setDetectedSpokenLanguage("English");
      return;
    }
    detectedLangRef.current = trimmed;
    setDetectedSpokenLanguage(trimmed);
    onIntakeUpdateRef.current({ detectedSpokenLanguage: trimmed });
    if (demoModeRef.current) {
      startDemoRecognitionRef.current?.(trimmed);
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "set_language", language: trimmed }));
    }
  }, []);

  const sendTextTurn = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
    }
  }, []);

  useEffect(() => {
    return () => {
      teardownResources();
    };
  }, [teardownResources]);

  return {
    status,
    micPaused,
    micLevel,
    aiSpeaking,
    detectedSpokenLanguage,
    voiceEnglishOnly,
    elapsedSeconds,
    transcripts,
    errorMessage,
    startSession,
    stopSession,
    toggleMicPause,
    setSpokenLanguage,
    sendTextTurn,
  };
}
