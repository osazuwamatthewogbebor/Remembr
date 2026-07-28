import { Check } from "lucide-react";
import { Language } from "../../utils/translations";

interface LanguageSettingsProps {
  preferredLanguage: Language;
  onLanguageChange: (lang: Language) => void;
}

export default function LanguageSettings({ preferredLanguage, onLanguageChange }: LanguageSettingsProps) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-2 select-none">
        <GlobeIcon className="w-4 h-4 text-amber-600" />
        <h3 className="text-sm font-bold text-stone-900">Preferred Accent Translation</h3>
      </div>
      <p className="text-xs text-stone-500 leading-relaxed">
        Choose the default language/dialect the AI and custom audio uses when interacting with your loved one.
      </p>

      <div className="grid grid-cols-2 gap-2 mt-1">
        {([
          { code: "english", label: "🇳🇬 Nigerian English" },
          { code: "pidgin", label: "🗣️ Pidgin English" },
          { code: "yoruba", label: "👑 Yoruba" },
          { code: "igbo", label: "🦅 Igbo" },
          { code: "hausa", label: "🏜️ Hausa" }
        ] as const).map((lang) => (
          <button
            key={lang.code}
            onClick={() => onLanguageChange(lang.code)}
            className={`p-2.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between transition-all ${
              preferredLanguage === lang.code
                ? "bg-stone-900 text-white border-stone-900"
                : "bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200"
            }`}
          >
            <span>{lang.label}</span>
            {preferredLanguage === lang.code && <Check size={14} className="text-amber-400 shrink-0" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function GlobeIcon({ className, ...props }: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  );
}
