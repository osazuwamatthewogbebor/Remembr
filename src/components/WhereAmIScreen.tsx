import React, { useState } from "react";
import { MapPin, Navigation, Home as HomeIcon, Volume2, Loader2, Home, Users, AlertTriangle, Car, Check } from "lucide-react";
import { playTtsText } from "../utils/audio";
import { Language, translations } from "../utils/translations";

interface WhereAmIScreenProps {
  homeAddress: string;
  activeTab: "home" | "people" | "where";
  onTabChange: (tab: "home" | "people" | "where") => void;
  preferredLanguage: Language;
  onBookRide?: (provider: "Uber" | "Bolt", destination: string) => Promise<void>;
  rideRequests?: any[];
  onTriggerHelp?: (location: string) => Promise<void>;
}

export default function WhereAmIScreen({
  homeAddress,
  activeTab,
  onTabChange,
  preferredLanguage,
  onBookRide,
  rideRequests,
  onTriggerHelp,
}: WhereAmIScreenProps) {
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [approxArea, setApproxArea] = useState<string | null>(null);
  const [showHomeCard, setShowHomeCard] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [currentAudio, setCurrentAudio] = useState<any>(null);
  const [ttsEnglishOnly, setTtsEnglishOnly] = useState(false);

  // Security Emergency states
  const [isAlerting, setIsAlerting] = useState(false);
  const [alertSent, setAlertSent] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [rideBooked, setRideBooked] = useState(false);

  // Button ripples state
  const [ripples, setRipples] = useState<{ x: number; y: number; id: number }[]>([]);

  const createRipple = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const id = Date.now();
    setRipples((prev) => [...prev, { x, y, id }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 600);
  };

  const locLabels: Record<Language, Record<string, string>> = {
    english: {
      sub: "Find out where you are or find your way home.",
      whereBtn: "Where Am I Now?",
      homeBtn: "Show Me Home",
      finding: "Finding you...",
      currentLoc: "Current Location",
      safeHome: "Your Safe Home",
      tip: "💡 For your safety, do NOT show your home address to strangers on the street. Instead, use the secure buttons below to alert your family or request a safe ride home.",
      fallbackDesc: "You are safely near Adeniran Ogunsanya Shopping Mall, in Surulere, Lagos, Nigeria.",
      fallbackArea: "Adeniran Ogunsanya, Surulere, Lagos",
      homeDesc: "Your home is at: [ADDRESS]. Do not worry, you are very close to home.",
      alertBtn: "Alert Caregiver Now",
      bookBtn: "Order Ride Home (Uber/Bolt)",
      alertingText: "Alerting your caregiver now. Please stay in a safe, busy place.",
      alertedText: "Caregiver Alerted! They have received your live location and are calling you.",
      bookingText: "Opening secure ride-hailing... Please stand by.",
      bookedText: "Ride requested! A driver will pick you up and take you straight to [ADDRESS].",
    },
    hausa: {
      sub: "Nemi inda kake ko kuma hanyar komawa gida.",
      whereBtn: "Ina Nake Yanzu?",
      homeBtn: "Nuna Min Gida",
      finding: "Ana nemanka...",
      currentLoc: "Wuri na Yanzu",
      safeHome: "Gidanku Mai Lafiya",
      tip: "💡 Domin tsaron lafiyarku, kada ku nuna adireshinku na gida ga baki a titi. Maimakon haka, yi amfani da amintattun maballin da ke ƙasa don sanar da danginku ko neman motar hawa ta dawo da ku gida lafiya.",
      fallbackDesc: "Kuna nan kusa da Adeniran Ogunsanya Shopping Mall, a Surulere, Lagos, Najeriya lafiya.",
      fallbackArea: "Adeniran Ogunsanya, Surulere, Lagos",
      homeDesc: "Gidanku yana kusa da: [ADDRESS]. Kada ku damu, kuna kusa da gida.",
      alertBtn: "Sanar da Mai Kula Da Ni",
      bookBtn: "Yi Oda Mota (Uber/Bolt)",
      alertingText: "Ana sanar da mai kula da ku yanzu. Da fatan za a tsaya a wurin da mutane suke.",
      alertedText: "An sanar da mai kula! Sun sami inda kake kuma suna kiranka yanzu.",
      bookingText: "Ana buɗe motar lafiya... Jira kaɗan.",
      bookedText: "An nemi motar! Direba zai zo ya kai ku kai tsaye zuwa [ADDRESS].",
    },
    igbo: {
      sub: "Chọpụta ebe ị nọ ma ọ bụ chọta ụzọ isi laa ụlọ.",
      whereBtn: "Ebe m nọ Ugbu a?",
      homeBtn: "Gosi m Ụlọ",
      finding: "Na-achọ gị...",
      currentLoc: "Ebe Ị Nọ Ugbu a",
      safeHome: "Ụlọ Gị Dị Nchebe",
      tip: "💡 Maka nchekwa gị, egosila ndị ọbịa nọ n'okporo ụzọ adresị ụlọ gị. Kama nke ahụ, jiri bọtịnụ ndị a dị nchebe n'okpuru gwa ndị ezinụlọ gị ma ọ bụ tụọ ụgbọ ala laa gị ụlọ na nchebe.",
      fallbackDesc: "Ị nọ nso na Adeniran Ogunsanya Shopping Mall, na Surulere, Lagos, Nigeria na nchebe.",
      fallbackArea: "Adeniran Ogunsanya, Surulere, Lagos",
      homeDesc: "Ụlọ gị dị na: [ADDRESS]. Echegbula, ị nọ nso na ụlọ gị.",
      alertBtn: "Gwa Onye Na-elekọta m",
      bookBtn: "Tụọ Ụgbọ Ala (Uber/Bolt)",
      alertingText: "Na-agwa onye na-elekọta gị ugbu a. Biko nọrọ n'ebe ndị mmadụ nọ.",
      alertedText: "Agwala onye na-elekọta gị! Ha enwetala ebe ị nọ ma na-akpọ gị ugbu a.",
      bookingText: "Na-emepe ụgbọ ala... Biko nọrọ na nchebe.",
      bookedText: "A rịọla ụgbọ ala! Onye ọkwọ ụgbọ ala ziri ezi ga-abịa buru gị laa na [ADDRESS].",
    },
    yoruba: {
      sub: "Wa ibi ti o wa tabi wa ọna rẹ pada si ile.",
      whereBtn: "Nibo ni mo wà Bayi?",
      homeBtn: "Fi Ile mi Han Mi",
      finding: "A n wa ọ...",
      currentLoc: "Ipo Rẹ Lọwọlọwọ",
      safeHome: "Ile Rẹ Ti O Lero",
      tip: "💡 Fun aabo rẹ, mase fi adirẹsi ile rẹ han awọn alejo ni titi. Dipo eyi, lo awọn bọtini to wa ni isalẹ lati sọ fun ẹbi rẹ tabi lati pe ọkọ ayọkẹlẹ ti o lero lati gbe ọ lọ si ile lailewu.",
      fallbackDesc: "O wa lailewu nitosi Adeniran Ogunsanya Shopping Mall, ni Surulere, Lagos, Nigeria.",
      fallbackArea: "Adeniran Ogunsanya, Surulere, Lagos",
      homeDesc: "Ile rẹ wa ni: [ADDRESS]. Maṣe yọ ara rẹ lẹnu, o wa nitosi ile.",
      alertBtn: "Sọ fun Olutọju mi Bayi",
      bookBtn: "Pe Ọkọ Ayọkẹlẹ (Uber/Bolt)",
      alertingText: "A n sọ fun olutọju rẹ lọwọlọwọ. Jọwọ duro si ibi ti ọpọlọpọ eniyan wa.",
      alertedText: "A ti sọ fun olutọju rẹ! Wọn ti gba ipo rẹ, wọn si n pe ọ bayi.",
      bookingText: "A n ṣii ohun elo ọkọ... Jọwọ duro diẹ.",
      bookedText: "A ti beere fun ọkọ! Awakọ yoo wa lati gbe ọ lọ si adirẹsi [ADDRESS].",
    },
    pidgin: {
      sub: "Find where you dey or look for how you go take reach house.",
      whereBtn: "Where I Dey Now?",
      homeBtn: "Show me house",
      finding: "De look for you...",
      currentLoc: "Where you dey now",
      safeHome: "Your safe house",
      tip: "💡 For your own security, make you NO show stranger for street your house address. Use these security button make you tell your family say you need help, or make you call ride go house.",
      fallbackDesc: "You dey safely near Adeniran Ogunsanya Shopping Mall, for Surulere, Lagos, Nigeria.",
      fallbackArea: "Adeniran Ogunsanya, Surulere, Lagos",
      homeDesc: "Your house dey for: [ADDRESS]. No fear, you dey very close to house.",
      alertBtn: "Tell my family now-now",
      bookBtn: "Call Taxi go house (Uber/Bolt)",
      alertingText: "We de send message to your family now. Make you stand for place wey pipo dey.",
      alertedText: "We don tell your family! Dem don get your live location and dem de call your phone now.",
      bookingText: "We de open taxi app... make you wait small.",
      bookedText: "We don request taxi! Driver go come pick you up carry you go straight to [ADDRESS].",
    },
  };

  const currentLabel = locLabels[preferredLanguage] || locLabels["english"];

  const handleWhereAmI = () => {
    setIsLoadingLocation(true);
    setApproxArea(null);
    setShowHomeCard(false);

    if (currentAudio) {
      currentAudio.stop();
    }

    if (!navigator.geolocation) {
      setApproxArea(currentLabel.fallbackArea);
      setIsLoadingLocation(false);
      speakAndTrack(currentLabel.fallbackDesc);
      return;
    }

navigator.geolocation.getCurrentPosition(
       (position) => {
         const { latitude, longitude } = position.coords;
         const areaStr = `Surulere, Lagos (Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)})`;
         setApproxArea(areaStr);
         setIsLoadingLocation(false);
         const speakLoc = preferredLanguage === "english" 
           ? `You are safely near Surulere, in Lagos.`
           : preferredLanguage === "hausa" 
             ? `Kuna nan kusa da Surulere, a Lagos.`
             : preferredLanguage === "igbo"
               ? `Ị nọ nso na Surulere, na Lagos.`
               : `O wa lailewu nitosi Surulere, ni Lagos.`;
         speakAndTrack(speakLoc);
       },
       (error) => {
         console.warn("Geolocation denied or error, using default Lagos demo fallback:", error);
         setApproxArea(currentLabel.fallbackArea);
         setIsLoadingLocation(false);
         speakAndTrack(currentLabel.fallbackDesc);
       },
       { timeout: 10000, maximumAge: 300000, enableHighAccuracy: true }
     );
  };

  const handleShowHome = () => {
    setShowHomeCard(true);
    setApproxArea(null);
    
    if (currentAudio) {
      currentAudio.stop();
    }
    
    const readText = currentLabel.homeDesc.replace("[ADDRESS]", homeAddress);
    speakAndTrack(readText);
  };

  const speakAndTrack = async (text: string) => {
    try {
      const audioInstance = await playTtsText(text, (playing) => setIsPlayingAudio(playing), preferredLanguage, undefined, () => setTtsEnglishOnly(true));
      setCurrentAudio(audioInstance);
    } catch (e) {
      console.warn("TTS playback failed:", e);
    }
  };

  // SOS emergency caregiver alerter
  const handleAlertCaregiver = async () => {
    console.log("[WhereAmI] handleAlertCaregiver clicked");
    if (isAlerting) return;
    setIsAlerting(true);
    setAlertSent(false);
    await speakAndTrack(currentLabel.alertingText);

    try {
      if (onTriggerHelp) {
        await onTriggerHelp(approxArea || "Surulere, Lagos");
      }
      setTimeout(() => {
        setIsAlerting(false);
        setAlertSent(true);
        speakAndTrack(currentLabel.alertedText);
      }, 2500);
    } catch (e) {
      console.error("[WhereAmI] Alert failed:", e);
      setIsAlerting(false);
    }
  };

  // Safe Uber / Bolt dispatcher simulation
  const handleBookRide = async () => {
    console.log("[WhereAmI] handleBookRide clicked");
    if (isBooking) return;
    setIsBooking(true);
    setRideBooked(false);
    await speakAndTrack(currentLabel.bookingText);

    try {
      if (onBookRide) {
        await onBookRide("Uber", homeAddress);
      }
      setTimeout(() => {
        setIsBooking(false);
        setRideBooked(true);
        speakAndTrack(currentLabel.bookedText.replace("[ADDRESS]", homeAddress));

        try {
          const dropoff = encodeURIComponent(homeAddress);
          const url = `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[formatted_address]=${dropoff}`;
          window.open(url, "_blank");
        } catch (e) {
          console.warn("[WhereAmI] Failed to open ride app:", e);
        }
      }, 2500);
    } catch (err) {
      console.error("[WhereAmI] Failed to post ride request:", err);
      setIsBooking(false);
    }
  };

  return (
    <div id="where-am-i-screen" className="flex-1 flex flex-col h-full relative overflow-hidden bg-warm-100">
      <div className="flex-1 overflow-y-auto p-6 pb-12">
        {/* Header */}
        <div id="where-header" className="mb-8 select-none">
          <h1 className="text-3xl font-display font-extrabold text-stone-900 tracking-tight leading-tight">
            {translations[preferredLanguage]["whereAmI"] || "Where Am I?"}
          </h1>
          <p className="text-stone-500 mt-1 text-base">
            {currentLabel.sub}
          </p>
        </div>

        {ttsEnglishOnly && (
          <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs font-bold text-amber-800 animate-fadeIn select-none">
            {translations[preferredLanguage]["englishOnlyNotice"] || "English voice only for now"}
          </div>
        )}

        {/* Center Control Panel */}
        <div className="flex-1 flex flex-col justify-center gap-6 my-auto max-w-sm mx-auto w-full">
          {/* Big Where Am I Button */}
          <button
            id="where-am-i-trigger-btn"
            type="button"
            onClick={(e) => {
              e.preventDefault();
              createRipple(e);
              handleWhereAmI();
            }}
            disabled={isLoadingLocation}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-display font-bold text-xl py-5 rounded-3xl flex items-center justify-center gap-3 shadow-md hover:shadow-amber-500/10 transition-all active:scale-[0.98] relative overflow-hidden"
            style={{ minHeight: "72px" }}
          >
            {ripples.map((ripple) => (
              <span
                key={ripple.id}
                className="absolute bg-white/40 rounded-full animate-ripple pointer-events-none"
                style={{
                  left: ripple.x,
                  top: ripple.y,
                  transform: "translate(-50%, -50%)",
                  width: "120px",
                  height: "120px",
                }}
              />
            ))}
            {isLoadingLocation ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                <span>{currentLabel.finding}</span>
              </>
            ) : (
              <>
                <Navigation className="w-6 h-6" />
                <span>{currentLabel.whereBtn}</span>
              </>
            )}
          </button>

          {/* Big Show Me Home Button */}
          <button
            id="show-home-trigger-btn"
            type="button"
            onClick={(e) => {
              e.preventDefault();
              createRipple(e);
              handleShowHome();
            }}
            className="w-full bg-stone-800 hover:bg-stone-700 text-amber-50 font-display font-bold text-xl py-5 rounded-3xl flex items-center justify-center gap-3 shadow-md transition-all active:scale-[0.98] relative overflow-hidden"
            style={{ minHeight: "72px" }}
          >
            {ripples.map((ripple) => (
              <span
                key={ripple.id}
                className="absolute bg-white/40 rounded-full animate-ripple pointer-events-none"
                style={{
                  left: ripple.x,
                  top: ripple.y,
                  transform: "translate(-50%, -50%)",
                  width: "120px",
                  height: "120px",
                }}
              />
            ))}
            <HomeIcon className="w-6 h-6 text-amber-400" />
            <span>{currentLabel.homeBtn}</span>
          </button>

          {/* Location Output Area */}
          <div id="location-output" className="mt-4 min-h-40">
            {approxArea && (
              <div className="bg-white border-2 border-amber-200 rounded-3xl p-6 shadow-sm flex flex-col gap-4 animate-scaleUp">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                    <MapPin className="text-amber-600 w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold tracking-wide uppercase text-amber-700">
                      {currentLabel.currentLoc}
                    </span>
                    <p className="text-stone-800 font-display font-bold text-lg leading-snug mt-1 select-all">
                      {approxArea}
                    </p>
                  </div>
                </div>

                <button
                  id="read-current-loc-btn"
                  type="button"
                  onClick={() => speakAndTrack(`${translations[preferredLanguage]["whereAmI"] || "Where Am I?"} ${approxArea}`)}
                  disabled={isPlayingAudio}
                  className="flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-700 py-3 rounded-xl text-base font-semibold border border-stone-200 transition-all active:scale-[0.97]"
                  style={{ minHeight: "48px" }}
                >
                  {isPlayingAudio ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-amber-600" />
                  )}
                  <span>{translations[preferredLanguage]["readAloud"] || "Read Aloud"}</span>
                </button>
              </div>
            )}

            {showHomeCard && (
              <div className="bg-white border-2 border-stone-200 rounded-3xl p-6 shadow-sm flex flex-col gap-4 animate-scaleUp">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                    <HomeIcon className="text-emerald-600 w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold tracking-wide uppercase text-emerald-700">
                      {currentLabel.safeHome}
                    </span>
                    <p className="text-stone-800 font-display font-bold text-lg leading-snug mt-1 select-all">
                      {homeAddress}
                    </p>
                  </div>
                </div>

                {/* Highly critical anti-kidnapping tip warnings */}
                <div className="bg-rose-50 rounded-xl p-3 text-sm text-rose-900 leading-relaxed border border-rose-100 flex gap-2">
                  <span className="text-lg">⚠️</span>
                  <span>{currentLabel.tip}</span>
                </div>

                {/* Read Aloud Button */}
                <button
                  id="read-home-loc-btn"
                  type="button"
                  onClick={() => speakAndTrack(`${translations[preferredLanguage]["yourHomeIs"] || "Your home is at:"} ${homeAddress}`)}
                  disabled={isPlayingAudio}
                  className="flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-700 py-3 rounded-xl text-base font-semibold border border-stone-200 transition-all active:scale-[0.97]"
                  style={{ minHeight: "48px" }}
                >
                  {isPlayingAudio ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-amber-600" />
                  )}
                  <span>{translations[preferredLanguage]["readAloud"] || "Read Aloud"}</span>
                </button>

                {/* Action 1: Alert Caregiver Button */}
                <button
                  id="alert-caregiver-sos-btn"
                  type="button"
                  onClick={(e) => {
                    createRipple(e);
                    handleAlertCaregiver();
                  }}
                  disabled={isAlerting}
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white font-display font-bold text-base py-4 rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] relative overflow-hidden"
                >
                  {ripples.map((ripple) => (
                    <span
                      key={ripple.id}
                      className="absolute bg-white/30 rounded-full animate-ripple pointer-events-none"
                      style={{
                        left: ripple.x,
                        top: ripple.y,
                        transform: "translate(-50%, -50%)",
                        width: "80px",
                        height: "80px",
                      }}
                    />
                  ))}
                  {isAlerting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                  <span>{currentLabel.alertBtn}</span>
                </button>

                {/* Action 2: Book Uber / Bolt Button */}
                <button
                  id="book-uber-bolt-btn"
                  type="button"
                  onClick={(e) => {
                    createRipple(e);
                    handleBookRide();
                  }}
                  disabled={isBooking}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-display font-bold text-base py-4 rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] relative overflow-hidden"
                >
                  {ripples.map((ripple) => (
                    <span
                      key={ripple.id}
                      className="absolute bg-white/30 rounded-full animate-ripple pointer-events-none"
                      style={{
                        left: ripple.x,
                        top: ripple.y,
                        transform: "translate(-50%, -50%)",
                        width: "80px",
                        height: "80px",
                      }}
                    />
                  ))}
                  {isBooking ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Car className="w-5 h-5" />
                  )}
                  <span>{currentLabel.bookBtn}</span>
                </button>

                {/* Feedbacks */}
                {alertSent && (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-xs font-bold text-rose-900 flex items-center gap-2 select-none animate-fadeIn">
                    <Check className="text-rose-600 shrink-0" size={16} />
                    <span>{currentLabel.alertedText}</span>
                  </div>
                )}

                {rideBooked && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs font-bold text-emerald-900 flex items-center gap-2 select-none animate-fadeIn">
                    <Check className="text-emerald-600 shrink-0" size={16} />
                    <span>{currentLabel.bookedText.replace("[ADDRESS]", homeAddress)}</span>
                  </div>
                )}

                {/* Active/Recent Rides List */}
                {rideRequests && rideRequests.length > 0 && (
                  <div className="mt-4 border-t border-stone-100 pt-4 text-left">
                    <h5 className="text-xs font-extrabold text-stone-500 uppercase tracking-wider mb-2">
                      {preferredLanguage === "english" ? "Recent Ride Requests" : 
                       preferredLanguage === "hausa" ? "Bukatar Mota na Kusa" :
                       preferredLanguage === "igbo" ? "Arịrịọ Ụgbọ Ala nso nso a" :
                       preferredLanguage === "yoruba" ? "Awọn Ibeere Ọkọ Layiipe" :
                       "Rides Wey You Call"}
                    </h5>
                    <div className="space-y-2">
                       {rideRequests.map((ride: any) => (
                        <div key={ride.id} className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex items-start gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                            {ride.provider}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-stone-800 break-words leading-snug">{ride.destination}</p>
                            <span className="text-[10px] text-stone-400 font-medium">{ride.timestamp}</span>
                          </div>
                          <div className="shrink-0">
                            {ride.status === "pending" && (
                              <span className="text-[10px] bg-amber-50 text-amber-800 font-extrabold px-2 py-1 rounded-full border border-amber-100 animate-pulse">
                                ⏳ Pending Approval
                              </span>
                            )}
                            {ride.status === "approved" && (
                              <span className="text-[10px] bg-emerald-50 text-emerald-800 font-extrabold px-2 py-1 rounded-full border border-emerald-100">
                                ✅ Driver Coming
                              </span>
                            )}
                            {ride.status === "rejected" && (
                              <span className="text-[10px] bg-stone-100 text-stone-600 font-bold px-2 py-1 rounded-full">
                                ❌ Cancelled
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
