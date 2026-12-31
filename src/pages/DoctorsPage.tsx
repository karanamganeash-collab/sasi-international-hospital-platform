import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { filterDoctors } from '../utils/bookingLogic';
import { LanguageToggle } from '../components/LanguageToggle';

export function DoctorsPage() {
  const { doctors, departments, lang, t } = useApp();
  const [query, setQuery] = useState('');
  const [departmentId, setDepartmentId] = useState('all');

  const filtered = useMemo(
    () => filterDoctors(doctors, query, departmentId),
    [doctors, query, departmentId]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {t.sections.doctorsTitle}
          </h1>
          <p className="text-base text-slate-600">{t.sections.doctorsSub}</p>
        </div>
        <LanguageToggle />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="doctor-search" className="sr-only">
            Search doctors
          </label>
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="doctor-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by doctor name or designation..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg"
          />
        </div>
        <div>
          <label htmlFor="doctor-dept-filter" className="sr-only">
            Filter by department
          </label>
          <select
            id="doctor-dept-filter"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="w-full sm:w-64 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg"
          >
            <option value="all">All Departments</option>
            {departments.filter((d) => d.active).map((dept) => (
              <option key={dept.id} value={dept.id}>
                {lang === 'te' ? dept.nameTe : dept.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800">No doctors match this filter.</p>
          <p className="text-xs text-slate-500">
            Unconfirmed doctor-to-department assignments remain unassigned until verified in Admin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((doc) => (
            <article
              key={doc.id}
              className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-[#E6FAF7] text-[#0D9488] flex items-center justify-center font-bold text-lg shrink-0">
                    {doc.fullName
                      .replace(/^Dr\.\s*/i, '')
                      .split(' ')
                      .slice(0, 2)
                      .map((n) => n[0])
                      .join('')}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-slate-900">{doc.fullName}</h2>
                    <p className="text-sm text-[#0877C9] font-medium">{doc.designation}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Slot Duration: <span className="tabular-nums">{doc.slotDurationMinutes} min</span>
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-3 border-t border-slate-100">
                  <div>
                    <dt className="text-slate-500">Qualification</dt>
                    <dd className="text-slate-800 font-medium mt-0.5">{doc.qualification}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Specialization</dt>
                    <dd className="text-slate-800 font-medium mt-0.5">{doc.specialization}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Experience</dt>
                    <dd className="text-slate-800 font-medium mt-0.5">{doc.experience}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Consultation Fee</dt>
                    <dd className="text-slate-800 font-medium mt-0.5">{doc.consultationFee}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Department</dt>
                    <dd className="text-slate-800 font-medium mt-0.5">{doc.departmentName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Registration</dt>
                    <dd className="text-slate-800 font-medium mt-0.5">{doc.medicalRegistration}</dd>
                  </div>
                </dl>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                <span className="text-xs text-slate-500">
                  Days: {doc.availableWeekdays.join(', ')}
                </span>
                <Link
                  to={`/book?doctor=${encodeURIComponent(doc.id)}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] whitespace-nowrap shrink-0"
                >
                  {t.sections.bookConsultation}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
