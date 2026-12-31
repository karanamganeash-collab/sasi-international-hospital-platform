import { useApp } from '../context/AppContext';
import { MedicalIcon } from '../components/MedicalIcon';
import { SafeImage } from '../components/SafeImage';
import { LanguageToggle } from '../components/LanguageToggle';

export function FacilitiesPage() {
  const { facilities, lang, t } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {t.sections.facilitiesTitle}
          </h1>
          <p className="text-base text-slate-600">{t.sections.facilitiesSub}</p>
        </div>
        <LanguageToggle />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {facilities.filter((f) => f.active).map((fac) => (
          <article
            key={fac.id}
            className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col"
          >
            {fac.imageUrl ? (
              <div className="aspect-[4/3] overflow-hidden">
                <SafeImage
                  src={fac.imageUrl}
                  alt={lang === 'te' ? fac.titleTe : fac.titleEn}
                  className="w-full h-full object-cover"
                  fallbackTitle={lang === 'te' ? fac.titleTe : fac.titleEn}
                />
              </div>
            ) : (
              <div className="p-6 pb-0">
                <div className="w-11 h-11 rounded-xl bg-[#E6FAF7] text-[#0D9488] flex items-center justify-center">
                  <MedicalIcon iconKey={fac.iconKey} className="w-5 h-5" />
                </div>
              </div>
            )}
            <div className="p-6 space-y-2 flex-1">
              <h2 className="text-lg font-semibold text-slate-900">
                {lang === 'te' ? fac.titleTe : fac.titleEn}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'te' ? fac.descriptionTe : fac.descriptionEn}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
