import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Phone, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HOSPITAL_MEDIA } from '../data/hospitalSeed';
import { BOOKING_ID_REGEX, PENDING_VERIFICATION_TEXT } from '../utils/bookingLogic';
import { MedicalIcon } from '../components/MedicalIcon';
import { SafeImage } from '../components/SafeImage';
import { LanguageToggle } from '../components/LanguageToggle';

export function HomePage() {
  const { t, lang, hospitalConfig, departments, doctors, facilities, testimonials, user } = useApp();
  const navigate = useNavigate();
  const [lookupId, setLookupId] = useState('');
  const [lookupMsg, setLookupMsg] = useState('');

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = lookupId.trim().toUpperCase();
    if (!BOOKING_ID_REGEX.test(cleaned)) {
      setLookupMsg(t.hero.lookupInvalid);
      return;
    }
    setLookupMsg('');
    if (user) {
      navigate(`/portal?lookup=${encodeURIComponent(cleaned)}`);
    } else {
      navigate(`/portal?lookup=${encodeURIComponent(cleaned)}&auth=required`);
    }
  };

  return (
    <div className="space-y-20 pb-8">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          {/* Subtle top utility row inside Hero (keeps top nav strictly 3 zones) */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-8 mb-8 border-b border-slate-100">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#DC2626]">{t.hero.emergencyBanner}</span>
                <a
                  href={`tel:${hospitalConfig.emergencyPhone.replace(/\s+/g, '')}`}
                  className="font-mono font-semibold text-[#DC2626] hover:underline tabular-nums"
                >
                  {hospitalConfig.emergencyPhone}
                </a>
              </div>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300">·</span>
              <div className="flex items-center gap-2">
                <span>{t.hero.outpatientLabel}:</span>
                <a
                  href={`tel:${hospitalConfig.appointmentPhone.replace(/\s+/g, '')}`}
                  className="font-mono font-medium text-slate-900 hover:text-[#0877C9] tabular-nums"
                >
                  {hospitalConfig.appointmentPhone}
                </a>
              </div>
            </div>
            <LanguageToggle />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-xs font-medium text-slate-500">
                {hospitalConfig.hospitalName} · {t.locationLabel}
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
                {lang === 'te' ? hospitalConfig.heroHeadingTe : hospitalConfig.heroHeadingEn}
              </h1>
              <p className="text-lg text-slate-600 max-w-xl leading-relaxed">
                {lang === 'te' ? hospitalConfig.heroSubtitleTe : hospitalConfig.heroSubtitleEn}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/book"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] transition-colors whitespace-nowrap shrink-0"
                >
                  <CalendarCheck className="w-4 h-4" />
                  {t.hero.ctaBook}
                </Link>
                <Link
                  to="/departments"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  {t.hero.ctaDepartments}
                </Link>
                <a
                  href={`tel:${hospitalConfig.emergencyPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#DC2626] hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Phone className="w-4 h-4" />
                  {t.hero.ctaEmergency}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200/80 aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[360px]">
                <SafeImage
                  src={HOSPITAL_MEDIA.heroExterior}
                  alt="Sasi International Hospital exterior architecture in Vizianagaram"
                  className="w-full h-full object-cover"
                  fallbackTitle={hospitalConfig.hospitalName}
                />
              </div>
            </div>
          </div>

          {/* Full-width Booking Lookup & Essential Info Strip below Hero Split */}
          <div className="mt-10 pt-8 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <form onSubmit={handleLookup} className="lg:col-span-7 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <label htmlFor="hero-lookup-input" className="sr-only">
                  {t.hero.lookupLabel}
                </label>
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="hero-lookup-input"
                  type="text"
                  value={lookupId}
                  onChange={(e) => {
                    setLookupId(e.target.value);
                    if (lookupMsg) setLookupMsg('');
                  }}
                  placeholder={`${t.hero.lookupLabel} (${t.hero.lookupPlaceholder})`}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F4F9FD] border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 font-mono"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-[#0877C9] bg-[#E6F2FB] hover:bg-[#D5E9F8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hero.lookupButton}
              </button>
            </form>

            <div className="lg:col-span-5 flex flex-wrap items-center justify-start lg:justify-end gap-x-6 gap-y-2 text-xs text-slate-600">
              <div>
                <span className="text-slate-500">Founder &amp; MD: </span>
                <span className="font-medium text-slate-900">{hospitalConfig.founderName}</span>
              </div>
              <div>
                <span className="text-slate-500">OPD: </span>
                <span className="font-medium text-slate-900">
                  {hospitalConfig.outpatientTimings === PENDING_VERIFICATION_TEXT
                    ? 'Pending Verification'
                    : hospitalConfig.outpatientTimings}
                </span>
              </div>
            </div>

            {lookupMsg && (
              <p className="lg:col-span-12 text-xs text-[#DC2626]" role="alert">
                {lookupMsg}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Hospital Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-slate-200/80 aspect-[4/3]">
              <SafeImage
                src={HOSPITAL_MEDIA.receptionAtrium}
                alt="Sasi International Hospital reception atrium"
                className="w-full h-full object-cover"
                fallbackTitle="Hospital Reception"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-medium text-[#14B8A6]">{t.sections.overviewTitle}</div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {lang === 'te' ? hospitalConfig.taglineTe : hospitalConfig.taglineEn}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              {lang === 'te' ? hospitalConfig.aboutIntroTe : hospitalConfig.aboutIntroEn}
            </p>
            <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
              {hospitalConfig.address}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-6">
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0877C9] hover:text-[#065FA3]"
              >
                {t.nav.about}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                {t.contact.directions}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Nine Departments */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {t.sections.departmentsTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              {t.sections.departmentsSub}
            </p>
          </div>
          <Link
            to="/departments"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0877C9] hover:text-[#065FA3] whitespace-nowrap shrink-0"
          >
            {t.sections.viewAllDepartments}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.filter((d) => d.active).map((dept) => (
            <article
              key={dept.id}
              className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between hover:border-[#0877C9]/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#E6F2FB] text-[#0877C9] flex items-center justify-center">
                  <MedicalIcon iconKey={dept.iconKey} className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {lang === 'te' ? dept.nameTe : dept.nameEn}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                  {lang === 'te' ? dept.descriptionTe : dept.descriptionEn}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <Link
                  to={`/departments?dept=${encodeURIComponent(dept.id)}`}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                >
                  {t.sections.viewDetails}
                </Link>
                <Link
                  to={`/book?department=${encodeURIComponent(dept.id)}`}
                  className="text-xs font-semibold text-[#0877C9] hover:text-[#065FA3] inline-flex items-center gap-1 whitespace-nowrap"
                >
                  {t.sections.bookConsultation}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Doctors Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {t.sections.doctorsTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              {t.sections.doctorsSub}
            </p>
          </div>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0877C9] hover:text-[#065FA3] whitespace-nowrap shrink-0"
          >
            {t.sections.viewAllDoctors}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {doctors.filter((d) => d.active).slice(0, 4).map((doc) => (
            <article
              key={doc.id}
              className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#E6FAF7] text-[#0D9488] flex items-center justify-center font-semibold text-base">
                  {doc.fullName
                    .replace(/^Dr\.\s*/i, '')
                    .split(' ')
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join('')}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {doc.fullName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{doc.designation}</p>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {doc.specialization === PENDING_VERIFICATION_TEXT
                    ? 'Specialization: Pending Verification'
                    : doc.specialization}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <Link
                  to={`/book?doctor=${encodeURIComponent(doc.id)}`}
                  className="text-xs font-semibold text-[#0877C9] hover:text-[#065FA3] inline-flex items-center gap-1"
                >
                  {t.sections.bookConsultation}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Facilities Highlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {t.sections.facilitiesTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              {t.sections.facilitiesSub}
            </p>
          </div>
          <Link
            to="/facilities"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0877C9] hover:text-[#065FA3] whitespace-nowrap shrink-0"
          >
            {t.sections.viewAllFacilities}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {facilities.filter((f) => f.active && f.imageUrl).slice(0, 3).map((fac) => (
            <article key={fac.id} className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] overflow-hidden">
                <SafeImage
                  src={fac.imageUrl}
                  alt={lang === 'te' ? fac.titleTe : fac.titleEn}
                  className="w-full h-full object-cover"
                  fallbackTitle={lang === 'te' ? fac.titleTe : fac.titleEn}
                />
              </div>
              <div className="p-6 space-y-2 flex-1">
                <h3 className="text-base font-semibold text-slate-900">
                  {lang === 'te' ? fac.titleTe : fac.titleEn}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'te' ? fac.descriptionTe : fac.descriptionEn}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Care Approach & Verified Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.sections.whyChooseTitle}
          </h2>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {t.sections.whyChooseItems.map((item, idx) => (
              <div key={item.title} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6">
                <div className="sm:col-span-5 text-sm font-semibold text-slate-900">
                  0{idx + 1}. {item.title}
                </div>
                <p className="sm:col-span-7 text-sm text-slate-600 leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.sections.testimonialsTitle}
          </h2>
          {testimonials.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-2">
              <p className="text-sm text-slate-600 leading-relaxed">
                {t.sections.testimonialsEmpty}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {testimonials.slice(0, 3).map((item) => (
                <blockquote
                  key={item.id}
                  className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3"
                >
                  <p className="text-sm text-slate-700 leading-relaxed">
                    “{lang === 'te' && item.quoteTe ? item.quoteTe : item.quoteEn}”
                  </p>
                  <footer className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-900">{item.patientDisplayName}</span>
                    {item.departmentName ? ` · ${item.departmentName}` : ''}
                  </footer>
                </blockquote>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
