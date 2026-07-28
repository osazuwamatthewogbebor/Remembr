/**
 * Text-to-speech audio utility for Remembr.
 * Communicates with the server-side Gemini/Mistral TTS API.
 * Falls back to the browser's Web Speech API when the server is unavailable (e.g. demo mode).
 */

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
  customVoiceBase64?: string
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

  try {
    if (onPlayingStateChange) onPlayingStateChange(true);

    const response = await fetch("/api/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, lang }),
    });

    if (!response.ok) {
      throw new Error("Gemini API server endpoint returned an error");
    }

    const data = await response.json();
    if (data.audio === "") {
      console.warn("TTS returned empty audio, falling back to Web Speech API");
      if (onPlayingStateChange) onPlayingStateChange(false);
      return speakWithWebSpeech(text, lang || "english");
    }
    if (!data.audio) {
      console.warn("TTS returned no audio payload, falling back to Web Speech API");
      if (onPlayingStateChange) onPlayingStateChange(false);
      return speakWithWebSpeech(text, lang || "english");
    }

    // Decode base64 to raw PCM 16-bit
    const binaryString = window.atob(data.audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const buffer = bytes.buffer;
    const dataView = new DataView(buffer);
    const numSamples = len / 2;
    const floatData = new Float32Array(numSamples);
    
    for (let i = 0; i < numSamples; i++) {
      // Convert Little-endian 16-bit signed PCM to Float32 [-1.0, 1.0]
      floatData[i] = dataView.getInt16(i * 2, true) / 32768.0;
    }

    // Initialize audio context for 24kHz playback (Gemini TTS default output)
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const audioCtx = new AudioContextClass();
    const audioBuffer = audioCtx.createBuffer(1, numSamples, 24000);
    audioBuffer.getChannelData(0).set(floatData);

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);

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

    source.onended = () => {
      if (onPlayingStateChange) onPlayingStateChange(false);
      safeClose();
    };

    source.start(0);
    return {
      stop: () => {
        try {
          source.stop();
        } catch (e) {}
        safeClose();
        if (onPlayingStateChange) onPlayingStateChange(false);
      }
    };
  } catch (error) {
    console.warn("TTS playback failed, falling back to Web Speech API:", error);
    if (onPlayingStateChange) onPlayingStateChange(false);
    return speakWithWebSpeech(text, lang || "english");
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
      // Alternating high frequencies for an alarm siren vibe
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
    
    // Schedule a pattern of loud beeps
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
