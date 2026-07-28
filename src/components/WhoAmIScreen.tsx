import React, { useState } from "react";
import { User, Play, Square, Volume2, Shield, Heart, MapPin, Loader2 } from "lucide-react";
import { playTtsText } from "../utils/audio";
import { Language, translations } from "../utils/translations";

interface WhoAmIScreenProps {
  patientName: string;
  patientPhotoBase64?: string | null;
  identityAnchorMsg?: string;
  identityAnchorVoiceBase64?: string | null;
  homeAddress: string;
  preferredLanguage: Language;
}

const whoTranslations: Record<Language, {
  title: string;
  subtitle: string;
  playBtn: string;
  playing: string;
  homeTitle: string;
  reassureDefault: string;
  safeText: string;
}> = {
  english: {
    title: "Who Am I?",
    subtitle: "Read this card to help you remember who you are. You are safe and loved.",
    playBtn: "Listen to Family's Voice",
    playing: "Playing reassurance...",
    homeTitle: "Your Safe Home Address",
    reassureDefault: "Hello! You are safe and doing very well. Your family knows exactly where you are, and we are looking out for you every second. Do not be afraid.",
    safeText: "You are Safe & Loved"
  },
  hausa: {
    title: "Wane ne Ni?",
    subtitle: "Karanta wannan katin don taimaka maka ka tuna ko kai wane ne. Kana cikin aminci da ƙauna.",
    playBtn: "Saurari Muryar Iyali",
    playing: "Ana kunna muryar tabbatarwa...",
    homeTitle: "Adireshin Gidanku Mai Lafiya",
    reassureDefault: "Sannu! Kuna cikin koshin lafiya da kwanciyar hankali. Iyalanku sun san ainihin inda kuke, kuma muna kula da ku a kowane sakan. Kada ku ji tsoro.",
    safeText: "Kuna Cikin Aminci & Ƙauna"
  },
  igbo: {
    title: "Onye m bụ?",
    subtitle: "Gụọ kaadị a ka o nyere gị aka icheta onye ị bụ. Ị nọ na nchebe na ịhụnanya.",
    playBtn: "Gee Ntị n'Olu Ezinụlọ",
    playing: "Na-akpọ olu nkasi obi...",
    homeTitle: "Adresị Ụlọ Gị Dị Nchebe",
    reassureDefault: "Nnọọ! Ị nọ na nchebe ma na-eme nke ọma. Ndị ezinụlọ gị maara kpọmkwem ebe ị nọ, anyị na-elekọtakwa gị kwa sekọnd. Atụla egwu.",
    safeText: "Ị nọ na Nchebe & Ihụnanya"
  },
  yoruba: {
    title: "Tani mo?",
    subtitle: "Ka kaadi yii lati ran ọ lọwọ lati ranti ẹni ti o jẹ. O wa lailewu ati ni ifẹ.",
    playBtn: "Fetisi Ohun Ẹbi Rẹ",
    playing: "A n gba ohun ifọkansi...",
    homeTitle: "Adirẹsi Ile Rẹ Ti O Lero",
    reassureDefault: "Pẹlẹ o! O wa lailewu o si n ṣe daradara. Ẹbi rẹ mọ ibi ti o wa gangan, a si n tọju rẹ ni gbogbo iṣẹju. Maṣe bẹru.",
    safeText: "O wa Lailewu & Ni Ifẹ"
  },
  pidgin: {
    title: "Who I Be?",
    subtitle: "Read this card make e help you remember who you be. You dey safe and we love you.",
    playBtn: "Listen to Family Voice",
    playing: "De play voice message...",
    homeTitle: "Your Safe House Address",
    reassureDefault: "Moni! No fear at all, you dey very safe. Your family know where you dey, and we dey look out for you every time. Rest your mind.",
    safeText: "You Dey Safe & We Love You"
  }
};

export default function WhoAmIScreen({
  patientName,
  patientPhotoBase64,
  identityAnchorMsg,
  identityAnchorVoiceBase64,
  homeAddress,
  preferredLanguage,
}: WhoAmIScreenProps) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [currentAudio, setCurrentAudio] = useState<any>(null);
  const [ttsEnglishOnly, setTtsEnglishOnly] = useState(false);

  const labels = whoTranslations[preferredLanguage] || whoTranslations.english;
  const comfortingMessage = identityAnchorMsg || labels.reassureDefault;

  const handlePlayVoice = async () => {
    if (currentAudio) {
      currentAudio.stop();
      setCurrentAudio(null);
      setIsPlayingAudio(false);
      return;
    }

    const textToSpeak = comfortingMessage;
    const audioInstance = await playTtsText(
      textToSpeak,
      (playing) => setIsPlayingAudio(playing),
      preferredLanguage,
      identityAnchorVoiceBase64 || undefined,
      () => setTtsEnglishOnly(true)
    );
    setCurrentAudio(audioInstance);
  };

  return (
    <div id="who-am-i-screen" className="flex-1 flex flex-col h-full relative overflow-hidden bg-warm-100 select-none">
      <div className="flex-1 overflow-y-auto p-6 pb-12 space-y-6">
        {/* Screen Header */}
        <div id="who-header" className="text-center">
          <span className="text-[10px] font-extrabold text-amber-600 bg-amber-50 border border-amber-200/60 px-3 py-1 rounded-full uppercase tracking-wider">
            {labels.safeText}
          </span>
          <h1 className="text-3xl font-display font-black text-stone-900 tracking-tight mt-3">
            {labels.title}
          </h1>
          <p className="text-stone-500 text-xs mt-1.5 max-w-[280px] mx-auto leading-relaxed">
            {labels.subtitle}
          </p>
        </div>

        {ttsEnglishOnly && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs font-bold text-amber-800 animate-fadeIn select-none">
            {translations[preferredLanguage]["englishOnlyNotice"] || "English voice only for now"}
          </div>
        )}

        {/* Identity Anchor Card (The visual container) */}
        <div className="bg-white rounded-3xl border-2 border-amber-100 shadow-md p-6 space-y-5 text-center relative overflow-hidden">
          {/* Subtle warm decoration */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-400 to-amber-500" />

          {/* Patient Photo Avatar */}
          <div className="relative w-32 h-32 mx-auto">
            <div className="absolute inset-0 rounded-full bg-amber-500/10 blur-md animate-pulse" />
            <div className="w-32 h-32 rounded-full border-4 border-amber-200 overflow-hidden bg-stone-50 flex items-center justify-center relative shadow-sm z-10">
              {patientPhotoBase64 ? (
                <img
                  src={patientPhotoBase64}
                  alt={patientName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <User size={64} className="text-stone-300 stroke-[1.5]" />
              )}
            </div>
          </div>

          {/* Name Display */}
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-stone-400 uppercase tracking-widest font-mono">My Name Is</span>
            <h2 className="text-2xl font-display font-black text-stone-900 tracking-tight">
              {patientName}
            </h2>
          </div>

          {/* Calming Reassurance Card message */}
          <div className="bg-stone-50 rounded-2xl p-4.5 border border-stone-100 text-left">
            <span className="text-[9px] font-extrabold text-amber-600 uppercase tracking-wider block mb-1">Comforting Message</span>
            <p className="text-stone-700 text-xs font-semibold leading-relaxed">
              {comfortingMessage}
            </p>
          </div>

          {/* Reassurance Play Button */}
          <button
            id="play-reassurance-voice-btn"
            onClick={handlePlayVoice}
            className={`w-full py-4.5 rounded-2xl font-display font-bold text-lg flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] ${
              isPlayingAudio
                ? "bg-stone-900 text-amber-300 border-transparent shadow-sm"
                : "bg-amber-500 hover:bg-amber-600 text-white border-transparent shadow-md"
            }`}
          >
            {isPlayingAudio ? (
              <>
                <Square size={20} className="fill-amber-300 text-amber-300 shrink-0" />
                <span className="animate-pulse">{labels.playing}</span>
              </>
            ) : (
              <>
                {identityAnchorVoiceBase64 ? (
                  <Play size={20} className="fill-white text-white shrink-0" />
                ) : (
                  <Volume2 size={20} className="shrink-0" />
                )}
                <span>{labels.playBtn}</span>
              </>
            )}
          </button>
        </div>

        {/* Address Card */}
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <MapPin size={22} />
          </div>
          <div className="flex-1 text-left min-w-0">
            <span className="text-[10px] font-extrabold text-stone-400 uppercase tracking-widest block font-mono">
              {labels.homeTitle}
            </span>
            <p className="text-stone-800 font-display font-bold text-base mt-1 leading-snug">
              {homeAddress}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
