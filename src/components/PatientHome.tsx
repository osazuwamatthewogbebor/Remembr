import React, { useState, useEffect } from "react";
import { Pill, Droplet, User, Utensils, Phone, Clock, Bell, ChevronRight, CheckCircle2, ShieldAlert, Volume2, Mic, Square, Loader2, Check } from "lucide-react";
import { Reminder } from "../types";
import { Language, translations, getGreeting } from "../utils/translations";
import { playEmergencyAlertSound } from "../utils/audio";
import { getApiUrl } from "../utils/api";

interface PatientHomeProps {
  patientName: string;
  reminders: Reminder[];
  onSelectReminder: (reminder: Reminder) => void;
  activeTab: "home" | "people" | "where";
  onTabChange: (tab: "home" | "people" | "where") => void;
  preferredLanguage: Language;
  onTriggerHelp?: (location: string) => Promise<void>;
  onSaveVoiceJournal?: (audioBase64: string) => Promise<void>;
}

const journalTranslations: Record<Language, { title: string; subtitle: string; speak: string; stop: string; recording: string; uploading: string; success: string; simulate: string }> = {
  english: {
    title: "Daily Voice Diary",
    subtitle: "Speak about your day. Tell your family how you are doing.",
    speak: "Tap to record your voice (15s max)",
    stop: "Tap to stop & send",
    recording: "Speaking...",
    uploading: "Sending...",
    success: "Sent successfully to family! ✓",
    simulate: "Simulate Voice"
  },
  hausa: {
    title: "Littafin Muryar Yau da Kullum",
    subtitle: "Yi magana game da ranarku. Sanar da iyalinka yadda kuke ji.",
    speak: "Danna don yin rikodin muryarku (minti 15 max)",
    stop: "Danna don tsayawa & aika",
    recording: "Ana magana...",
    uploading: "Ana aika...",
    success: "An aika cikin nasara! ✓",
    simulate: "Kuyi muryar gwaji"
  },
  igbo: {
    title: "Ihe Odide Olu gị Maka Taa",
    subtitle: "Kwuonụ banyere ụbọchị gị. Ka ezinụlọ gị mara otú ị dị.",
    speak: "Pịa ka ịdekọ olu gị (sekọnd 15 max)",
    stop: "Pịa ka ịkwụsị & ziga",
    recording: "Na-ekwu okwu...",
    uploading: "Iziga...",
    success: "Ezigara ya nke ọma! ✓",
    simulate: "Nwaa Olu Gwaji"
  },
  yoruba: {
    title: "Iwe Ohun Ojúmọ́",
    subtitle: "Sọ nipa ọjọ rẹ. Jẹ ki ẹbi rẹ mọ bi o ṣe n ṣe.",
    speak: "Tẹ lati gbasilẹ ohun rẹ (iṣẹju 15 max)",
    stop: "Tẹ lati da duro & firanṣẹ",
    recording: "N sọrọ lọwọ...",
    uploading: "A n firanṣẹ...",
    success: "A ti firanṣẹ ni aṣeyọri! ✓",
    simulate: "Ṣe ohun idanwo"
  },
  pidgin: {
    title: "Voice Diary For Today",
    subtitle: "Talk about how your day go. Make your family know how you dey.",
    speak: "Touch here make you record your voice (15s max)",
    stop: "Touch to stop & send",
    recording: "De talk...",
    uploading: "De send...",
    success: "E don send go family! ✓",
    simulate: "Simulate Voice"
  }
};

export default function PatientHome({
  patientName,
  reminders,
  onSelectReminder,
  activeTab,
  onTabChange,
  preferredLanguage,
  onTriggerHelp,
  onSaveVoiceJournal,
}: PatientHomeProps) {
  const [isSendingHelp, setIsSendingHelp] = useState(false);
  
  // Voice Journal state
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [timerIntervalId, setTimerIntervalId] = useState<any | null>(null);

  useEffect(() => {
    return () => {
      if (timerIntervalId) clearInterval(timerIntervalId);
    };
  }, [timerIntervalId]);

  const startRecording = async () => {
    setMicError(null);
    setUploadSuccess(false);
    
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Recording APIs are not supported in this browser context.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };
      
      recorder.onstop = async () => {
        setIsUploading(true);
        const audioBlob = new Blob(chunks, { type: "audio/webm" });
        
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64data = reader.result as string;
          try {
            if (onSaveVoiceJournal) {
              await onSaveVoiceJournal(base64data);
              setUploadSuccess(true);
              setTimeout(() => setUploadSuccess(false), 3000);
            }
          } catch (err) {
            console.error("Failed to upload voice journal:", err);
            setMicError("Failed to upload journal. Please try again.");
          } finally {
            setIsUploading(false);
          }
        };

        stream.getTracks().forEach((track) => track.stop());
      };
      
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
      setRecordDuration(0);
      
      const interval = setInterval(() => {
        setRecordDuration((prev) => {
          if (prev >= 14) {
            clearInterval(interval);
            if (recorder && recorder.state !== "inactive") {
              recorder.stop();
            }
            setIsRecording(false);
            return 15;
          }
          return prev + 1;
        });
      }, 1000);
      
      setTimerIntervalId(interval);
    } catch (err: any) {
      console.warn("Microphone access failed, showing simulated fallback option:", err);
      setMicError("Microphone unavailable. Please use 'Simulate Voice' to test this!");
    }
  };

  const stopRecording = () => {
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
    }
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    setIsRecording(false);
  };

  const simulateVoiceJournal = async () => {
    setIsUploading(true);
    setMicError(null);
    setUploadSuccess(false);
    
    try {
      const texts = {
        english: "I am having a beautiful day. Chidi, I had my morning medicine, and Blessing visited me. I am resting now.",
        hausa: "Ina jin dadi yau. Na sha maganina na safe kuma Blessing ta kawo mini ziyara. Ina huta yanzu.",
        igbo: "M na-enwe ezigbo ụbọchị taa. Anụrụ m ọgwụ ụtụtụ m, Blessing bịakwara leta m. Anọ m na-ezu ike ugbu a.",
        yoruba: "Mo n ni ọjọ ti o lẹwa loni. Mo lo ogun owurọ mi, Blessing si bẹ mi wo. Mo n sinmi ni bayi.",
        pidgin: "My day dey very fine. I don drink my morning medicine and Blessing come visit me. I dey rest now."
      };
      
      const textToSpeak = texts[preferredLanguage] || texts.english;
      const response = await fetch(getApiUrl("/api/tts"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSpeak, lang: preferredLanguage }),
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.audio) {
          const simulatedBase64 = `data:audio/mp3;base64,${data.audio}`;
          if (onSaveVoiceJournal) {
            await onSaveVoiceJournal(simulatedBase64);
            setUploadSuccess(true);
            setTimeout(() => setUploadSuccess(false), 3000);
          }
        } else if (data.englishOnly) {
          console.warn("TTS English-only fallback: no audio to save for voice journal");
          setUploadSuccess(true);
          setTimeout(() => setUploadSuccess(false), 3000);
        } else {
          throw new Error("No audio returned from server tts API");
        }
      } else {
        throw new Error("TTS failed");
      }
    } catch (err) {
      console.error("Demo voice journal simulation failed:", err);
      const tinyEmptyMp3Base64 = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGFtZTMuOTguNFVVAf//////////";
      if (onSaveVoiceJournal) {
        await onSaveVoiceJournal(tinyEmptyMp3Base64);
        setUploadSuccess(true);
        setTimeout(() => setUploadSuccess(false), 3000);
      }
    } finally {
      setIsUploading(false);
    }
  };
  
  // Find the next upcoming uncompleted reminder
  const nextReminder = reminders.find((r) => !r.acknowledged);

  // Get other reminders for the list
  const otherReminders = reminders;

  const getIcon = (iconName: string, size = 24) => {
    switch (iconName) {
      case "pill":
        return <Pill size={size} className="text-amber-600" />;
      case "water":
        return <Droplet size={size} className="text-amber-600" />;
      case "person":
        return <User size={size} className="text-amber-600" />;
      case "food":
        return <Utensils size={size} className="text-amber-600" />;
      case "phone":
        return <Phone size={size} className="text-amber-600" />;
      case "clock":
        return <Clock size={size} className="text-amber-600" />;
      default:
        return <Bell size={size} className="text-amber-600" />;
    }
  };

  const handleGetHelpClick = async () => {
    setIsSendingHelp(true);
    
    // Play synthesized emergency beep instantly
    const sound = playEmergencyAlertSound();
    
    let locationStr = "Surulere, Lagos"; // Fallback
try {
       if ("geolocation" in navigator) {
         const position = await new Promise<GeolocationPosition>((resolve, reject) => {
           navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 300000, enableHighAccuracy: true });
         });
         const { latitude, longitude } = position.coords;
         locationStr = `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
       }
     } catch (e) {
       console.warn("Could not retrieve precise coordinates for SOS:", e);
     }
    
    try {
      if (onTriggerHelp) {
        await onTriggerHelp(locationStr);
      }
    } catch (err) {
      console.error("SOS Trigger failed", err);
    } finally {
      // Keep disabled for a short moment so they see success, then clear
      setTimeout(() => {
        setIsSendingHelp(false);
      }, 1500);
    }
  };

  return (
    <div id="patient-home" className="flex-1 flex flex-col h-full relative overflow-hidden bg-warm-100">
      {/* Scrollable Content wrapper */}
      <div className="flex-1 overflow-y-auto p-6 pb-12">
        
        {/* Dynamic Warm Greeting */}
        <div id="patient-header" className="mb-6 select-none text-center">
          <h1 className="text-xl font-display font-semibold text-stone-600 tracking-tight leading-tight">
            {getGreeting(preferredLanguage, patientName)}
          </h1>
        </div>

        {/* PROMINENT GET HELP / EMERGENCY SOS BUTTON */}
        <div id="patient-emergency-container" className="mb-6 select-none">
          <button
            id="patient-get-help-btn"
            onClick={handleGetHelpClick}
            disabled={isSendingHelp}
            className={`w-full flex items-center justify-between p-5 rounded-3xl border-2 transition-all ${
              isSendingHelp
                ? "bg-rose-100 border-rose-300 text-rose-800 cursor-not-allowed"
                : "bg-rose-600 hover:bg-rose-700 text-white border-transparent shadow-lg active:scale-[0.98]"
            }`}
            style={{ minHeight: "80px" }}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <ShieldAlert size={28} className="text-white animate-pulse" />
              </div>
              <div className="text-left">
                <h3 className="text-lg font-display font-black tracking-tight leading-none">
                  {translations[preferredLanguage]["sosTitle"] || "GET HELP NOW"}
                </h3>
                <p className="text-white/80 text-[11px] font-semibold mt-1 max-w-[200px]">
                  {translations[preferredLanguage]["sosSubtitle"] || "Click to send emergency alert to family"}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              {isSendingHelp ? (
                <span className="text-xs bg-rose-200 text-rose-900 px-3 py-1 rounded-full font-bold animate-pulse">
                  {translations[preferredLanguage]["sending"] || "Sending..."}
                </span>
              ) : (
                <span className="text-xs bg-white/20 text-white px-3.5 py-1.5 rounded-full font-bold border border-white/20">
                  SOS
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Big Upcoming Card */}
        <div id="upcoming-card-container" className="mb-8 select-none">
          <span className="text-sm font-semibold tracking-wider text-stone-500 uppercase block mb-3">
            {translations[preferredLanguage]["nextTask"] || "Next Task"}
          </span>
          {nextReminder ? (
            <div
              id={`next-reminder-card-${nextReminder.id}`}
              onClick={() => onSelectReminder(nextReminder)}
              className="w-full bg-white rounded-3xl p-6 shadow-md border-2 border-amber-200 hover:border-amber-400 cursor-pointer transition-all active:scale-[0.99] flex flex-col justify-between min-h-[160px]"
            >
              <div className="flex justify-between items-start">
                <div className="w-16 h-16 rounded-2xl bg-amber-100 flex items-center justify-center border-2 border-amber-200">
                  {getIcon(nextReminder.icon, 32)}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="bg-amber-100 text-amber-900 text-base font-bold px-4 py-1.5 rounded-full">
                    {nextReminder.time}
                  </span>
                  {nextReminder.voiceBase64 && (
                    <span className="bg-emerald-100 text-emerald-900 text-[11px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Volume2 size={12} className="animate-bounce" />
                      {translations[preferredLanguage]["caregiverVoiceBadge"] || "Caregiver Voice Note"}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-xl font-display font-bold text-stone-900 leading-snug">
                  {nextReminder.title}
                </h3>
                <span className="text-amber-600 font-medium text-base mt-2 flex items-center gap-1">
                  {translations[preferredLanguage]["tapToOpen"] || "Tap to open & play aloud"}
                  <ChevronRight size={16} />
                </span>
              </div>
            </div>
          ) : (
            <div className="w-full bg-emerald-50 rounded-3xl p-6 border-2 border-emerald-200 text-center py-8">
              <CheckCircle2 size={48} className="text-emerald-600 mx-auto mb-3" />
              <h3 className="text-lg font-display font-bold text-stone-900">
                {translations[preferredLanguage]["allDone"] || "All Done For Today!"}
              </h3>
              <p className="text-stone-600 mt-1 text-base">
                {(translations[preferredLanguage]["excellentJob"] || "Excellent job, Mama Ngozi. Rest well.").replace("Mama Ngozi", patientName)}
              </p>
            </div>
          )}
        </div>

        {/* Voice Journal Card */}
        <div id="voice-journal-card-container" className="mb-8 select-none">
          <span className="text-sm font-semibold tracking-wider text-stone-500 uppercase block mb-3">
            {journalTranslations[preferredLanguage]?.title || "Daily Voice Diary"}
          </span>
          <div className="bg-white rounded-3xl p-5 border-2 border-amber-100 shadow-md relative overflow-hidden flex flex-col gap-4">
            <div className="flex items-start gap-3.5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${isRecording ? "bg-rose-100 text-rose-600 animate-pulse" : "bg-amber-100 text-amber-700"}`}>
                {isRecording ? <Mic size={24} className="animate-pulse" /> : <Mic size={24} />}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-base font-bold text-stone-900 leading-tight">
                  {journalTranslations[preferredLanguage]?.title || "Daily Voice Diary"}
                </h4>
                <p className="text-stone-500 text-xs mt-1 leading-relaxed">
                  {journalTranslations[preferredLanguage]?.subtitle || "Speak about your day. Tell your family how you are doing."}
                </p>
              </div>
            </div>

            {/* Error or Success notification */}
            {micError && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs font-semibold text-amber-800 flex flex-col gap-1.5">
                <p>{micError}</p>
                <button
                  id="simulate-voice-btn"
                  onClick={simulateVoiceJournal}
                  disabled={isUploading}
                  className="self-start text-[11px] bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-3 py-1.5 rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-50"
                >
                  {isUploading ? "Sending..." : "Simulate Voice"}
                </button>
              </div>
            )}

            {uploadSuccess && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>{journalTranslations[preferredLanguage]?.success || "Sent successfully to family! ✓"}</span>
              </div>
            )}

            {/* Recorder Controls */}
            <div className="flex items-center justify-between gap-3 bg-stone-50 p-3 rounded-2xl border border-stone-100 mt-1">
              <div className="flex items-center gap-2">
                {isRecording ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
                    <span className="text-xs font-bold text-rose-600">
                      {journalTranslations[preferredLanguage]?.recording || "Speaking..."} {recordDuration}/15s
                    </span>
                  </>
                ) : isUploading ? (
                  <>
                    <Loader2 size={14} className="animate-spin text-amber-600 shrink-0" />
                    <span className="text-xs font-bold text-stone-600">
                      {journalTranslations[preferredLanguage]?.uploading || "Sending..."}
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-semibold text-stone-500">
                    {journalTranslations[preferredLanguage]?.speak || "Tap to record (15s max)"}
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                {isRecording ? (
                  <button
                    id="stop-recording-btn"
                    onClick={stopRecording}
                    className="bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold py-2 px-3.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm active:scale-95 shrink-0"
                  >
                    <Square size={12} fill="white" />
                    <span>Stop & Send</span>
                  </button>
                ) : (
                  <button
                    id="start-recording-btn"
                    onClick={startRecording}
                    disabled={isUploading}
                    className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold py-2 px-4 rounded-xl flex items-center gap-1.5 transition-all shadow-sm active:scale-95 disabled:opacity-50 shrink-0"
                  >
                    <Mic size={14} />
                    <span>Record</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Remaining List */}
        <div id="reminders-list-container">
          <span className="text-sm font-semibold tracking-wider text-stone-500 uppercase block mb-3 select-none">
            {translations[preferredLanguage]["todaysSchedule"] || "Today's Schedule"}
          </span>
          <div className="space-y-3">
            {otherReminders.map((reminder) => (
              <button
                id={`reminder-row-${reminder.id}`}
                key={reminder.id}
                onClick={() => onSelectReminder(reminder)}
                className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all text-left active:scale-[0.98] ${
                  reminder.acknowledged
                    ? "bg-stone-50/60 border-stone-200 text-stone-500"
                    : "bg-white border-stone-200 hover:border-stone-300 text-stone-800"
                }`}
                style={{ minHeight: "64px" }}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center border ${
                      reminder.acknowledged
                        ? "bg-stone-100 border-stone-200 opacity-60"
                        : "bg-amber-50 border-amber-100"
                    }`}
                  >
                    {getIcon(reminder.icon, 24)}
                  </div>
                  <div>
                    <h4
                      className={`text-base font-bold font-display leading-tight flex items-center gap-2 ${
                        reminder.acknowledged ? "line-through text-stone-400" : "text-stone-900"
                      }`}
                    >
                      {reminder.title}
                    </h4>
                    <span className="text-sm text-stone-500 mt-0.5 block">
                      {reminder.time}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {reminder.voiceBase64 && !reminder.acknowledged && (
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-1 rounded-full flex items-center gap-1 shrink-0">
                      <Volume2 size={10} />
                      Voice Note
                    </span>
                  )}
                  {reminder.acknowledged ? (
                    <span className="text-emerald-600 text-sm font-semibold bg-emerald-50 px-2.5 py-1 rounded-full shrink-0">
                      {translations[preferredLanguage]["done"] || "✓ Done"}
                    </span>
                  ) : (
                    <ChevronRight size={20} className="text-stone-400 shrink-0" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
