import { useApp } from '../context/AppContext';

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { lang, setLang } = useApp();

  return (
    <div
      className={`inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg ${className}`}
      role="group"
      aria-label="Language switcher"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          lang === 'en'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('te')}
        aria-pressed={lang === 'te'}
        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          lang === 'te'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        తెలుగు
      </button>
    </div>
  );
}
