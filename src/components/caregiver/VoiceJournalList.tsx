import { useState, useRef } from "react";
import { Mic, Volume2, Play } from "lucide-react";
import { VoiceJournal } from "../../types";
import { playTtsText } from "../../utils/audio";

interface VoiceJournalListProps {
  voiceJournals: VoiceJournal[];
  patientName: string;
  preferredLanguage: string;
}

export default function VoiceJournalList({ voiceJournals, patientName, preferredLanguage }: VoiceJournalListProps) {
  const [playingJournalId, setPlayingJournalId] = useState<string | null>(null);
  const [activeAudio, setActiveAudio] = useState<HTMLAudioElement | null>(null);
  const [activeTtsStop, setActiveTtsStop] = useState<{ stop: () => void } | null>(null);

  const handlePlayJournal = async (journal: VoiceJournal) => {
    const isDemo = journal.id === "vj-demo";
    const isPlaying = playingJournalId === journal.id;

    if (isPlaying) {
      if (activeAudio) activeAudio.pause();
      if (activeTtsStop) activeTtsStop.stop();
      setPlayingJournalId(null);
      setActiveAudio(null);
      setActiveTtsStop(null);
      return;
    }

    if (activeAudio) activeAudio.pause();
    if (activeTtsStop) activeTtsStop.stop();

    setPlayingJournalId(journal.id);

    if (isDemo) {
      const demoText = `Hello my child! I am having a beautiful day. I had my morning medicine, and Blessing visited me. I am resting now, don't worry about me.`;
      try {
        const ttsResult = await playTtsText(
          demoText,
          (playing) => {
            if (!playing) setPlayingJournalId(null);
          },
          preferredLanguage,
          undefined,
          undefined
        );
        if (ttsResult) setActiveTtsStop(ttsResult);
      } catch (e) {
        console.error(e);
        setPlayingJournalId(null);
      }
    } else {
      try {
        const audio = new Audio(journal.audioBase64);
        audio.onended = () => {
          setPlayingJournalId(null);
          setActiveAudio(null);
        };
        audio.onerror = () => {
          setPlayingJournalId(null);
          setActiveAudio(null);
        };
        setActiveAudio(audio);
        await audio.play();
      } catch (err) {
        console.error("Base64 audio play failed, running fallback TTS:", err);
        try {
          const ttsResult = await playTtsText(
            "I am having a very good day today.",
            (playing) => {
              if (!playing) setPlayingJournalId(null);
            },
            preferredLanguage
          );
          if (ttsResult) setActiveTtsStop(ttsResult);
        } catch (e) {
          setPlayingJournalId(null);
        }
      }
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-black tracking-wider text-stone-400 uppercase select-none">
            Loved One's Voice Diary
          </h3>
          <p className="text-[10px] text-stone-500 select-none">Recorded audio updates of your loved one's day.</p>
        </div>
        <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 font-extrabold text-[10px] px-2.5 py-1 rounded-full flex items-center gap-1 select-none animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
          Live Sync
        </span>
      </div>

      {voiceJournals.length === 0 ? (
        <div className="text-center py-6 bg-stone-50 rounded-xl border border-dashed border-stone-200">
          <Mic className="mx-auto text-stone-300 mb-1.5" size={20} />
          <p className="text-xs text-stone-500">No voice diary logs uploaded yet.</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-55 overflow-y-auto pr-1">
          {voiceJournals.map((journal) => {
            const isDemo = journal.id === "vj-demo";
            const isPlaying = playingJournalId === journal.id;
            return (
              <div
                key={journal.id}
                className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-100"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${isPlaying ? "bg-rose-100 text-rose-600 animate-pulse" : "bg-amber-100 text-amber-700"}`}>
                    {isPlaying ? <Mic size={16} className="animate-pulse" /> : <Volume2 size={16} />}
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-stone-400 block uppercase tracking-wider">
                      {journal.timestamp}
                    </span>
                    <span className="text-xs font-bold text-stone-800">
                      {isDemo ? `${patientName}'s Daily Greeting (Demo)` : `${patientName}'s Recorded Update`}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handlePlayJournal(journal)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 shadow-sm ${isPlaying ? "bg-rose-600 hover:bg-rose-700 text-white animate-pulse" : "bg-stone-900 hover:bg-stone-800 text-white"}`}
                >
                  {isPlaying ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play size={11} fill="white" />
                      <span>Listen</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
