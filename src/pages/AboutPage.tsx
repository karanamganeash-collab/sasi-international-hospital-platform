import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HOSPITAL_MEDIA } from '../data/hospitalSeed';
import { SafeImage } from '../components/SafeImage';
import { LanguageToggle } from '../components/LanguageToggle';

export function AboutPage() {
  const { lang, hospitalConfig, t } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-medium text-[#0877C9]">{t.nav.about}</div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {hospitalConfig.hospitalName}
          </h1>
          <p className="text-base text-slate-600">
            {lang === 'te' ? hospitalConfig.taglineTe : hospitalConfig.taglineEn}
          </p>
        </div>
        <LanguageToggle />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="text-xl font-semibold text-slate-900">Hospital Introduction</h2>
          <p className="text-base text-slate-600 leading-relaxed">
            {lang === 'te' ? hospitalConfig.aboutIntroTe : hospitalConfig.aboutIntroEn}
          </p>
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <div className="text-xs font-medium text-slate-500">Founder &amp; Managing Director</div>
            <div className="text-lg font-semibold text-slate-900">{hospitalConfig.founderName}</div>
            <p className="text-sm text-slate-500">
              Additional biography and credentials are editable by hospital administrators once formally verified.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link
              to="/book"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3]"
            >
              {t.nav.book}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={`tel:${hospitalConfig.emergencyPhone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#DC2626] hover:underline"
            >
              <Phone className="w-4 h-4" />
              24/7 Emergency: {hospitalConfig.emergencyPhone}
            </a>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-[4/3] lg:h-full">
            <SafeImage
              src={HOSPITAL_MEDIA.heroExterior}
              alt="Sasi International Hospital building"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Mission Statement</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{hospitalConfig.missionEn}</p>
        </section>
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Vision Statement</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{hospitalConfig.visionEn}</p>
        </section>
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Outpatient Consultation Timings</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{hospitalConfig.outpatientTimings}</p>
        </section>
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-2">
          <h2 className="text-base font-semibold text-[#DC2626]">24/7 Emergency Services</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{hospitalConfig.emergencyTimings}</p>
        </section>
      </div>
    </div>
  );
}
