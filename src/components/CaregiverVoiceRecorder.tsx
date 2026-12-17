import React, { useState, useRef, useEffect } from "react";
import { Mic, Square, Play, Pause, Check, Trash2, Volume2, AlertCircle, Clock } from "lucide-react";

interface CaregiverVoiceRecorderProps {
  existingVoice?: string;
  onSave: (base64Data: string | null) => void;
  label?: string;
  maxDurationSeconds?: number; // Max recording duration (default 60s)
}

export default function CaregiverVoiceRecorder({
  existingVoice,
  onSave,
  label = "Recorded Voice",
  maxDurationSeconds = 60,
}: CaregiverVoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordedBase64, setRecordedBase64] = useState<string | null>(existingVoice || null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Sync with existing voice prop changes
    if (existingVoice) {
      setRecordedBase64(existingVoice);
    } else {
      setRecordedBase64(null);
    }
  }, [existingVoice]);

  useEffect(() => {
    return () => {
      stopRecordingTimer();
      stopPreviewAudio();
    };
  }, []);

  const startRecordingTimer = () => {
    setRecordingSeconds(0);
    timerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
  };

  const stopRecordingTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRecording = async () => {
    setPermissionError(null);
    audioChunksRef.current = [];
    stopPreviewAudio();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm",
      });
      
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64data = reader.result as string;
          setRecordedBase64(base64data);
        };
        reader.readAsDataURL(audioBlob);
        
        // Stop all tracks on the stream
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      startRecordingTimer();

      // Auto-stop after max duration
      setTimeout(() => {
        if (mediaRecorderRef.current && isRecording) {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
          stopRecordingTimer();
        }
      }, maxDurationSeconds * 1000);
    } catch (err: any) {
      console.error("Microphone access failed", err);
      setPermissionError("Could not access microphone. Please ensure permissions are granted.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      stopRecordingTimer();
    }
  };

  const playPreview = () => {
    if (!recordedBase64) return;
    
    stopPreviewAudio();

    const audio = new Audio(recordedBase64);
    previewAudioRef.current = audio;
    setIsPlaying(true);

    audio.onended = () => {
      setIsPlaying(false);
    };

    audio.onerror = () => {
      setIsPlaying(false);
    };

    audio.play().catch((err) => {
      console.error("Playback failed", err);
      setIsPlaying(false);
    });
  };

  const stopPreviewAudio = () => {
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
      } catch (e) {}
      previewAudioRef.current = null;
    }
    setIsPlaying(false);
  };

  const togglePlayPreview = () => {
    if (isPlaying) {
      stopPreviewAudio();
    } else {
      playPreview();
    }
  };

  const deleteRecording = () => {
    stopPreviewAudio();
    setRecordedBase64(null);
    onSave(null);
  };

  const saveRecording = () => {
    stopPreviewAudio();
    // If there's an existing voice (different from the one we just recorded), confirm replacement
    if (existingVoice && recordedBase64 && recordedBase64 !== existingVoice) {
      if (!confirm("Replace existing voice note with this new recording?")) {
        return;
      }
    }
    onSave(recordedBase64);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 mt-2 select-none">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-stone-500 uppercase tracking-wide">
          {label}
        </span>
        {recordedBase64 && (
          <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
            <Volume2 size={10} />
            Voice Active
          </span>
        )}
      </div>

      {permissionError && (
        <div className="text-[11px] text-rose-600 bg-rose-50 border border-rose-100 rounded-xl p-2 mb-2 flex items-start gap-1.5 leading-relaxed">
          <AlertCircle size={14} className="shrink-0 mt-0.5" />
          <span>{permissionError}</span>
        </div>
      )}

      {/* Recording State Controls */}
      {isRecording ? (
        <div className="flex items-center justify-between bg-white border border-rose-100 rounded-xl p-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500 absolute" />
            <span className="text-xs font-bold font-mono text-rose-600">
              Recording {formatTime(recordingSeconds)}
            </span>
            <span className="text-[10px] text-rose-500 font-bold flex items-center gap-1">
              <Clock size={10} />
              {formatTime(maxDurationSeconds - recordingSeconds)} left
            </span>
          </div>
          <button
            type="button"
            onClick={stopRecording}
            className="flex items-center gap-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg px-2.5 py-1 text-xs font-bold transition-all active:scale-95"
            style={{ minHeight: "28px" }}
          >
            <Square size={10} className="fill-white" />
            <span>Stop</span>
          </button>
        </div>
      ) : recordedBase64 ? (
        /* Preview / Actions State */
        <div className="flex items-center justify-between bg-white border border-stone-200 rounded-xl p-2 gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlayPreview}
              className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-all active:scale-90"
              style={{ minHeight: "32px" }}
            >
              {isPlaying ? <Pause size={14} className="fill-stone-700" /> : <Play size={14} className="fill-stone-700 ml-0.5" />}
            </button>
            <span className="text-xs text-stone-500 font-medium">
              {isPlaying ? "Playing..." : "Preview custom voice"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {recordedBase64 !== existingVoice && (
              <button
                type="button"
                onClick={saveRecording}
                title="Save Custom Voice"
                className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg px-2.5 py-1 text-xs font-bold transition-all flex items-center gap-1 shadow-sm"
                style={{ minHeight: "28px" }}
              >
                <Check size={12} />
                <span>Save</span>
              </button>
            )}
            <button
              type="button"
              onClick={deleteRecording}
              title="Delete Custom Voice"
              className="bg-stone-100 hover:bg-rose-50 hover:text-rose-600 text-stone-500 rounded-lg p-1.5 transition-all"
              style={{ minHeight: "28px" }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      ) : (
        /* Empty / Record Trigger State */
        <button
          type="button"
          onClick={startRecording}
          className="w-full flex items-center justify-center gap-2 py-2 border-2 border-dashed border-stone-200 hover:border-emerald-400 hover:bg-white rounded-xl text-xs font-bold text-stone-500 hover:text-emerald-700 transition-all active:scale-98"
          style={{ minHeight: "38px" }}
        >
          <Mic size={14} />
          <span>Record Caregiver's Voice</span>
        </button>
      )}
    </div>
  );
}
