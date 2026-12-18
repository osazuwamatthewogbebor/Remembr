/**
 * Text-to-speech audio utility for Remembr.
 * Communicates with the server-side Gemini/Mistral TTS API.
 * Falls back to the browser's Web Speech API when the server is unavailable (e.g. demo mode).
 * Includes client-side caching, request deduplication, and AbortController for cleanup.
 */

type TtsPayload = { audio: string; mimeType?: string; englishOnly?: boolean };

// Client-side TTS cache to avoid repeated API calls for the same text
const clientTtsCache = new Map<string, { audio: string; mimeType?: string; timestamp: number }>();
const CLIENT_TTS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Cache version bump to invalidate old audio after system prompt changes
export const CLIENT_TTS_CACHE_VERSION = 2;

// In-flight requests to deduplicate concurrent requests for the same text
const inFlightRequests = new Map<string, Promise<TtsPayload>>();

function getCacheKey(text: string, lang?: string): string {
  return `v${CLIENT_TTS_CACHE_VERSION}|${text}|${lang || "english"}`;
}

function getCachedAudio(text: string, lang?: string): { audio: string; mimeType?: string } | null {
  const key = getCacheKey(text, lang);
  const cached = clientTtsCache.get(key);
  if (cached && Date.now() - cached.timestamp < CLIENT_TTS_CACHE_TTL) {
    return { audio: cached.audio, mimeType: cached.mimeType };
  }
  return null;
}

function setCachedAudio(text: string, lang: string | undefined, audio: string, mimeType?: string): void {
  const key = getCacheKey(text, lang);
  clientTtsCache.set(key, { audio, mimeType, timestamp: Date.now() });
}

function isEncodedContainer(bytes: Uint8Array, mimeType?: string): boolean {
  if (mimeType && !mimeType.includes("l16") && !mimeType.includes("pcm")) {
    return true;
  }
  // RIFF (WAV) or ID3 / MPEG frame sync (MP3)
  const isRiff = bytes.length >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  const isId3 = bytes.length >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
  const isMp3Sync = bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
  return isRiff || isId3 || isMp3Sync;
}

async function playDecodedAudio(
  base64Audio: string,
  mimeType: string | undefined,
  onPlayingStateChange?: (playing: boolean) => void,
  controller?: AbortController
): Promise<{ stop: () => void }> {
  const binaryString = window.atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx = new AudioContextClass();

  let isClosed = false;
  const safeClose = async () => {
    if (isClosed) return;
    isClosed = true;
    try {
      if (audioCtx.state !== "closed") {
        await audioCtx.close();
      }
    } catch (e) {}
  };

  let audioBuffer: AudioBuffer;
  if (isEncodedContainer(bytes, mimeType)) {
    audioBuffer = await audioCtx.decodeAudioData(bytes.buffer.slice(0));
  } else {
    const dataView = new DataView(bytes.buffer);
    const numSamples = Math.floor(len / 2);
    const floatData = new Float32Array(numSamples);
    for (let i = 0; i < numSamples; i++) {
      floatData[i] = dataView.getInt16(i * 2, true) / 32768.0;
    }
    audioBuffer = audioCtx.createBuffer(1, numSamples, 24000);
    audioBuffer.getChannelData(0).set(floatData);
  }

  if (controller?.signal.aborted) {
    await safeClose();
    if (onPlayingStateChange) onPlayingStateChange(false);
    return { stop: () => {} };
  }

  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioCtx.destination);

  source.onended = () => {
    if (onPlayingStateChange) onPlayingStateChange(false);
    safeClose();
  };

  source.start(0);
  return {
    stop: () => {
      controller?.abort();
      try {
        source.stop();
      } catch (e) {}
      safeClose();
      if (onPlayingStateChange) onPlayingStateChange(false);
    },
  };
}

function speakWithWebSpeech(text: string, lang: string): { stop: () => void } {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === "pidgin" ? "en-US" : lang === "hausa" ? "ha-NG" : lang === "igbo" ? "ig-NG" : lang === "yoruba" ? "yo-NG" : "en-US";
  utterance.rate = 0.85;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;
  speechSynthesis.speak(utterance);
  return {
    stop: () => speechSynthesis.cancel()
  };
}

export async function playTtsText(
  text: string,
  onPlayingStateChange?: (playing: boolean) => void,
  lang?: string,
  customVoiceBase64?: string,
  onEnglishOnly?: () => void
): Promise<any> {
  // If caregiver recorded their own voice, play it directly
  if (customVoiceBase64) {
    try {
      if (onPlayingStateChange) onPlayingStateChange(true);
      const audio = new Audio(customVoiceBase64);
      audio.onended = () => {
        if (onPlayingStateChange) onPlayingStateChange(false);
      };
      audio.onerror = (err) => {
        console.error("Audio playback error for custom caregiver voice", err);
        if (onPlayingStateChange) onPlayingStateChange(false);
      };
      await audio.play();
      return {
        stop: () => {
          try {
            audio.pause();
          } catch (e) {}
          if (onPlayingStateChange) onPlayingStateChange(false);
        }
      };
    } catch (e) {
      console.warn("Failed to play custom voice base64, falling back to TTS:", e);
    }
  }

  // Check client-side cache first
  const cachedAudio = getCachedAudio(text, lang);
  if (cachedAudio) {
    try {
      if (onPlayingStateChange) onPlayingStateChange(true);
      return await playDecodedAudio(cachedAudio.audio, cachedAudio.mimeType, onPlayingStateChange);
    } catch (error) {
      console.error("Cached TTS playback failed:", error);
      if (onPlayingStateChange) onPlayingStateChange(false);
      return { stop: () => {} };
    }
  }

  const controller = new AbortController();
  const { signal } = controller;

  try {
    if (onPlayingStateChange) onPlayingStateChange(true);

    // Deduplicate in-flight requests
    const cacheKey = getCacheKey(text, lang);
    let fetchPromise = inFlightRequests.get(cacheKey);

    if (!fetchPromise) {
      fetchPromise = (async () => {
        try {
          const response = await fetch("/api/tts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ text, lang }),
            signal,
          });

          if (!response.ok) {
            throw new Error("Gemini API server endpoint returned an error");
          }

          const data = await response.json();
          if (data.englishOnly) {
            onEnglishOnly?.();
          }
          if (!data.audio) {
            throw new Error("No audio returned from server");
          }
          return data;
        } finally {
          inFlightRequests.delete(cacheKey);
        }
      })();
      inFlightRequests.set(cacheKey, fetchPromise);
    }

    const data = await fetchPromise;

    // Cache the result
    setCachedAudio(text, lang, data.audio, data.mimeType);

    return await playDecodedAudio(data.audio, data.mimeType, onPlayingStateChange, controller);
  } catch (error: any) {
    if (error.name === "AbortError") {
      console.log("TTS request aborted");
      if (onPlayingStateChange) onPlayingStateChange(false);
      return { stop: () => {} };
    }
    console.error("TTS playback failed:", error);
    if (onPlayingStateChange) onPlayingStateChange(false);
    // Last resort: Web Speech API English read-aloud for any language when all else fails
    if (lang && lang !== "english" && onEnglishOnly) {
      onEnglishOnly();
    }
    console.warn("Falling back to browser Web Speech API (English) for read-aloud");
    return speakWithWebSpeech(text, "english");
  }
}

/**
 * Plays a loud, rhythmic emergency alert siren using the Web Audio API.
 * This is 100% client-authoritative, requires no static assets, and works instantly.
 */
export function playEmergencyAlertSound(): { stop: () => void } {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    
    let isStopped = false;
    const oscillators: OscillatorNode[] = [];
    
    const playBeep = (time: number, duration: number) => {
      if (isStopped) return;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, time);
      osc.frequency.exponentialRampToValueAtTime(1200, time + duration);
      
      gain.gain.setValueAtTime(0.4, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(time);
      osc.stop(time + duration);
      
      oscillators.push(osc);
    };
    
    const now = ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      playBeep(now + i * 0.35, 0.3);
    }
    
    return {
      stop: () => {
        isStopped = true;
        oscillators.forEach(osc => {
          try { osc.stop(); } catch (e) {}
        });
        try { ctx.close(); } catch (e) {}
      }
    };
  } catch (err) {
    console.error("Failed to play synthesized emergency alert sound:", err);
    return { stop: () => {} };
  }
}

/**
 * Clears the client-side TTS cache
 */
export function clearTtsCache(): void {
  clientTtsCache.clear();
  inFlightRequests.clear();
}

/**
 * Fetches TTS audio data without playing it (for saving voice journals, etc.)
 * Uses client-side caching and request deduplication.
 */
export async function fetchTtsAudio(text: string, lang?: string): Promise<TtsPayload | null> {
  const cacheKey = getCacheKey(text, lang);
  
  // Check cache first
  const cached = getCachedAudio(text, lang);
  if (cached) {
    return { audio: cached.audio, mimeType: cached.mimeType };
  }

  // Check in-flight requests
  let fetchPromise = inFlightRequests.get(cacheKey);
  
  if (!fetchPromise) {
    fetchPromise = (async () => {
      try {
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, lang }),
        });

        if (!response.ok) {
          throw new Error("TTS API error");
        }

        const data = await response.json();
        if (!data.audio) {
          return { audio: "", englishOnly: data.englishOnly };
        }
        setCachedAudio(text, lang, data.audio, data.mimeType);
        return data;
      } finally {
        inFlightRequests.delete(cacheKey);
      }
    })();
    inFlightRequests.set(cacheKey, fetchPromise);
  }

  return fetchPromise;
}