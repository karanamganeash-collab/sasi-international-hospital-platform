import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DepartmentRecord } from '../data/hospitalSeed';
import { MedicalIcon } from '../components/MedicalIcon';
import { LanguageToggle } from '../components/LanguageToggle';

export function DepartmentsPage() {
  const { departments, doctors, lang, t } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const selectedId = searchParams.get('dept');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return departments.filter((d) => {
      if (!d.active) return false;
      if (!q) return true;
      return (
        d.nameEn.toLowerCase().includes(q) ||
        d.nameTe.toLowerCase().includes(q) ||
        d.descriptionEn.toLowerCase().includes(q)
      );
    });
  }, [departments, query]);

  const activeDept: DepartmentRecord | undefined = departments.find((d) => d.id === selectedId);
  const assignedDoctors = activeDept
    ? doctors.filter((doc) => doc.active && doc.departmentId === activeDept.id)
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {t.sections.departmentsTitle}
          </h1>
          <p className="text-base text-slate-600">{t.sections.departmentsSub}</p>
        </div>
        <LanguageToggle />
      </div>

      <div className="relative max-w-md">
        <label htmlFor="dept-search" className="sr-only">
          Search departments
        </label>
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          id="dept-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search departments..."
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-600">
          No matching departments found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((dept) => (
            <article
              key={dept.id}
              className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between hover:border-[#0877C9]/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#E6F2FB] text-[#0877C9] flex items-center justify-center">
                  <MedicalIcon iconKey={dept.iconKey} className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {lang === 'te' ? dept.nameTe : dept.nameEn}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'te' ? dept.descriptionTe : dept.descriptionEn}
                </p>
                <div className="text-xs text-slate-500 pt-1">
                  Timings: {dept.consultationTimings}
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSearchParams({ dept: dept.id })}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  {t.sections.viewDetails}
                </button>
                <Link
                  to={`/book?department=${encodeURIComponent(dept.id)}`}
                  className="text-xs font-semibold text-[#0877C9] hover:text-[#065FA3] inline-flex items-center gap-1"
                >
                  {t.sections.bookConsultation}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Details Modal */}
      {activeDept && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dept-modal-title"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 id="dept-modal-title" className="text-xl font-bold text-slate-900">
                  {lang === 'te' ? activeDept.nameTe : activeDept.nameEn}
                </h2>
                <p className="text-xs text-slate-500">{activeDept.consultationTimings}</p>
              </div>
              <button
                type="button"
                aria-label="Close department details"
                onClick={() => setSearchParams({})}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'te' ? activeDept.descriptionTe : activeDept.descriptionEn}
            </p>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-900">Confirmed Services</h3>
              <ul className="space-y-1 text-sm text-slate-600 list-disc pl-5">
                {(lang === 'te' ? activeDept.servicesTe : activeDept.servicesEn).map((srv) => (
                  <li key={srv}>{srv}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-900">Assigned Doctors</h3>
              {assignedDoctors.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No doctors confirmed for this department yet. Assignments are managed in Admin.
                </p>
              ) : (
                <ul className="space-y-1 text-sm text-slate-700">
                  {assignedDoctors.map((doc) => (
                    <li key={doc.id}>{doc.fullName} · {doc.designation}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Close
              </button>
              <Link
                to={`/book?department=${encodeURIComponent(activeDept.id)}`}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3]"
              >
                {t.sections.bookConsultation}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
