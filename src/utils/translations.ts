export type Language = "english" | "hausa" | "igbo" | "yoruba" | "pidgin";

export const translations: Record<Language, Record<string, string>> = {
  english: {
    hello: "Hello",
    mamaNgozi: "Mama Ngozi",
    goodMorning: "Good Morning",
    goodAfternoon: "Good Afternoon",
    goodEvening: "Good Evening",
    timeTo: "It is time to:",
    todayOverview: "Here are your items for today.",
    done: "Done ✓",
    readAloud: "Read Aloud",
    speaking: "Speaking...",
    whereAmI: "Where Am I?",
    yourHomeIs: "Your home is at:",
    feelLost: "If you feel lost, click the button below to hear directions home.",
    speakDirections: "Speak Directions",
    people: "People",
    companionScreen: "Select a family member below to remember who they are.",
    tapToHear: "Tap to hear who they are",
    home: "Home",
    whereAmI_tab: "Where Am I",
    pleaseDo: "Please do this task now.",
    back: "Back",
    nextTask: "Next Task",
    todaysSchedule: "Today's Schedule",
    allDone: "All Done For Today!",
    excellentJob: "Excellent job, Mama Ngozi. Rest well.",
    tapToOpen: "Tap to open & play aloud",
    caregiverVoiceBadge: "Play Caregiver's Voice Note",
    sosTitle: "GET HELP NOW",
    sosSubtitle: "Click to send emergency alert to family",
    sending: "Sending...",
    englishOnlyNotice: "English voice only for now",
    dismiss: "Dismiss",
  },
  hausa: {
    hello: "Sannu",
    mamaNgozi: "Mama Ngozi",
    goodMorning: "Ina kwana",
    goodAfternoon: "Barka da rana",
    goodEvening: "Barka da yamma",
    timeTo: "Lokaci ya yi da za a:",
    todayOverview: "Ga abubuwan da kuke da su a yau.",
    done: "An Gama ✓",
    readAloud: "Karanta da Karfi",
    speaking: "Ana Magana...",
    whereAmI: "Ina nake?",
    yourHomeIs: "Gidanku yana kusa da:",
    feelLost: "Idan kun ji bace, danna maballin da ke ƙasa don jin hanyar gida.",
    speakDirections: "Fadi Hanyoyi",
    people: "Mutane",
    companionScreen: "Zaɓi ɗan gida a ƙasa don tunawa ko wanene shi.",
    tapToHear: "Danna don jin ko wanene su",
    home: "Gida",
    whereAmI_tab: "Ina nake",
    pleaseDo: "Da fatan za a yi wannan aikin yanzu.",
    back: "Koma",
    nextTask: "Aiki Na Gaba",
    todaysSchedule: "Tsarin Yau",
    allDone: "An Gama Duka Domin Yau!",
    excellentJob: "Madalla, Mama Ngozi. Huta lafiya.",
    tapToOpen: "Danna don budewa & karantawa",
    caregiverVoiceBadge: "Saurari Muryar Gida",
    sosTitle: "NEMI TAIMAKO YANZU",
    sosSubtitle: "Danna don aika sanarwar gaggawa ga iyali",
    sending: "Aika...",
    englishOnlyNotice: "Muryar turanci kacalle a yanzu",
    dismiss: "Dismiss",
  },
  igbo: {
    hello: "Ndeewo",
    mamaNgozi: "Mama Ngozi",
    goodMorning: "Ịbọla chi",
    goodAfternoon: "Nda n'ehihie",
    goodEvening: "Abalị ọma",
    timeTo: "Oge eruola maka:",
    todayOverview: "Ndị a bụ ihe ị ga-eme taa.",
    done: "Emela ✓",
    readAloud: "Gụọ ya n'olu",
    speaking: "Na-ekwu okwu...",
    whereAmI: "Ebe m nọ?",
    yourHomeIs: "Ụlọ gị dị na:",
    feelLost: "Ọ bụrụ na i chere na ị furu efu, pịa bọtịnụ dị n'okpuru ka ị nụ ụzọ isi laa ụlọ.",
    speakDirections: "Kwuonụ Ụzọ Laa",
    people: "Ndị Mmadụ",
    companionScreen: "Họrọ onye ezinụlọ gị n'okpuru ka ị cheta onye ha bụ.",
    tapToHear: "Pịa ka ị nụ onye ha bụ",
    home: "Ụlọ",
    whereAmI_tab: "Ebe m nọ",
    pleaseDo: "Biko mee ọrụ a ugbu a.",
    back: "Laghachi",
    nextTask: "Ọrụ Na-esote",
    todaysSchedule: "Ihe Maka Taa",
    allDone: "Ihe niile emela maka taa!",
    excellentJob: "Ọrụ dị mma, Mama Ngozi. Zuo ike nke ọma.",
    tapToOpen: "Pịa ka ị meghee & gụọ ya n'olu",
    caregiverVoiceBadge: "Nụrụ Olu Ezinụlọ",
    sosTitle: "NTA TAIMAKO UGBU A",
    sosSubtitle: "Pịa ka iziga ndị ezinụlọ ozi mberede",
    sending: "Iziga...",
    englishOnlyNotice: "Olubeekee naanị ugbu a",
    dismiss: "Hapụ",
  },
  yoruba: {
    hello: "Pẹlẹ o",
    mamaNgozi: "Mama Ngozi",
    goodMorning: "Ẹ kààárọ̀",
    goodAfternoon: "Ẹ kààsán",
    goodEvening: "Ẹ kàalẹ́",
    timeTo: "O tó akókò láti:",
    todayOverview: "Awọn nkan rẹ fun oni ree.",
    done: "Mo ti ṣe e ✓",
    readAloud: "Ka a sọ jade",
    speaking: "N sọrọ lọwọ...",
    whereAmI: "Nibo ni mo wà?",
    yourHomeIs: "Ile rẹ wa ni:",
    feelLost: "Ti o ba lero pe o ti sọnu, tẹ bọtini isalẹ lati gbọ itọnisọna lọ si ile.",
    speakDirections: "Sọ Itọnisọna Lọ",
    people: "Awọn eniyan",
    companionScreen: "Yan ọmọ ẹgbẹ ẹbi kan ni isalẹ lati ranti ẹni ti wọn jẹ.",
    tapToHear: "Tẹ lati gbọ ẹni ti wọn jẹ",
    home: "Ile",
    whereAmI_tab: "Nibo ni mo wà",
    pleaseDo: "Jọwọ ṣe iṣẹ yii ni bayi.",
    back: "Pada",
    nextTask: "Iṣẹ Atẹle",
    todaysSchedule: "Eto Ti Oni",
    allDone: "Gbogbo rẹ ti pari fun oni!",
    excellentJob: "Iṣẹ takuntakun, Mama Ngozi. Sinmi daradara.",
    tapToOpen: "Tẹ lati ṣii & ka a sọ jade",
    caregiverVoiceBadge: "Gbọ Ohun Idile",
    sosTitle: "GBA IRANLOWO NISINYI",
    sosSubtitle: "Tẹ lati fi ifitonileti pajawiri ranṣẹ si ẹbi",
    sending: "Fi ranṣẹ...",
    englishOnlyNotice: "Ohun Gẹẹsi nikan ni bayi",
    dismiss: "Fi sile",
  },
  pidgin: {
    hello: "How far",
    mamaNgozi: "Mama Ngozi",
    goodMorning: "Good morning, how body?",
    goodAfternoon: "Good afternoon, how body?",
    goodEvening: "Good evening, how body?",
    timeTo: "Oya, e don reach time to:",
    todayOverview: "See all the tins wey you go do today.",
    done: "E don complete ✓",
    readAloud: "Hear the voice",
    speaking: "De talk...",
    whereAmI: "Where I dey?",
    yourHomeIs: "Your house dey for:",
    feelLost: "If you feel say you lost, click this button make you hear how you go take reach house.",
    speakDirections: "Tell me how to reach house",
    people: "People",
    companionScreen: "Select one family member to remember who dem be.",
    tapToHear: "Touch here to hear who dem be",
    home: "Home",
    whereAmI_tab: "Where I dey",
    pleaseDo: "Biko, do this thing now-now.",
    back: "Go back",
    nextTask: "Next thing to do",
    todaysSchedule: "Today plan",
    allDone: "Everything don ready for today!",
    excellentJob: "Well done, Mama Ngozi. Rest well.",
    tapToOpen: "Touch here make e read am out",
    caregiverVoiceBadge: "Play family voice note",
    sosTitle: "HELP ME NOW",
    sosSubtitle: "Touch here make we send emergency message to your family",
    sending: "De send...",
    englishOnlyNotice: "English voice dey only for now",
    dismiss: "Dismiss",
  },
};

export function getGreeting(lang: Language, patientName: string): string {
  const hour = new Date().getHours();
  let key = "goodMorning";
  if (hour >= 12 && hour < 17) {
    key = "goodAfternoon";
  } else if (hour >= 17) {
    key = "goodEvening";
  }
  
  const greet = translations[lang][key] || translations["english"][key];
  const hello = translations[lang]["hello"] || translations["english"]["hello"];
  return `${hello}, ${patientName}. ${greet}`;
}

/**
 * Shifts a time string (e.g. "08:00 AM") by a given number of hours.
 * Kept safe, robust, and correctly wraps around 12-hour AM/PM formats.
 */
export function adjustTimeByHours(timeStr: string, hourShift: number): string {
  if (!hourShift) return timeStr;
  
  // Normalize string
  const cleaned = timeStr.trim().toUpperCase();
  if (cleaned === "NOW" || cleaned === "NOW!") return timeStr;
  
  const isPM = cleaned.endsWith("PM");
  const isAM = cleaned.endsWith("AM");
  
  let timeOnly = cleaned.replace(/AM|PM/g, "").trim();
  const parts = timeOnly.split(":");
  if (parts.length < 2) return timeStr;
  
  let hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  
  if (isPM && hours < 12) {
    hours += 12;
  } else if (isAM && hours === 12) {
    hours = 0;
  }
  
  // Apply shift
  let newHours = (hours + hourShift) % 24;
  if (newHours < 0) {
    newHours += 24;
  }
  
  // Format back to 12-hour AM/PM
  const displayAMPM = newHours >= 12 ? "PM" : "AM";
  let displayHours = newHours % 12;
  if (displayHours === 0) {
    displayHours = 12;
  }
  
  const displayMinutes = minutes.toString().padStart(2, "0");
  const padHours = displayHours.toString().padStart(2, "0");
  
  return `${padHours}:${displayMinutes} ${displayAMPM}`;
}

export const OFFLINE_TRANSLATIONS: Record<string, Record<string, string>> = {
  pidgin: {
    "take your morning tablets": "Take your morning medicine",
    "drink a glass of water": "Drink glass of water",
    "chidi is visiting": "Chidi dey come visit you today",
    "call emeka by 6pm": "Call Emeka by 6pm"
  },
  hausa: {
    "take your morning tablets": "Sha kwayoyin safe",
    "drink a glass of water": "Sha gilashin ruwa",
    "chidi is visiting": "Chidi yana kawo muku ziyara yau",
    "call emeka by 6pm": "Kira Emeka da karfe 6 na yamma"
  },
  igbo: {
    "take your morning tablets": "Ṅụọ ọgwụ ụtụtụ gị",
    "drink a glass of water": "Ṅụọ otu iko mmiri",
    "chidi is visiting": "Chidi na-abịa leta gị taa",
    "call emeka by 6pm": "Kpọọ Emeka n'elekere isii nke mgbede"
  },
  yoruba: {
    "take your morning tablets": "Lo ogun owurọ rẹ",
    "drink a glass of water": "Mu ife omi kan",
    "chidi is visiting": "Chidi n bọ wa bẹ ọ wo loni",
    "call emeka by 6pm": "Pe Emeka ni ago mẹfa iṣẹju"
  }
};
