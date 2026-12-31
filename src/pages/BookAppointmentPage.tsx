import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Phone,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AppointmentRecord,
  createAtomicAppointment,
  subscribeActiveSlotLocks,
} from '../lib/firestoreService';
import { getFirebaseErrorMessage } from '../utils/firebaseHelpers';
import {
  APPOINTMENT_TYPES,
  AppointmentType,
  PATIENT_GENDERS,
  PatientGender,
  formatShortDate,
  getAvailableSlots,
  getUpcomingDates,
  isDoctorAvailableOnDate,
  patientDetailsSchema,
} from '../utils/bookingLogic';
import { MedicalIcon } from '../components/MedicalIcon';
import { LanguageToggle } from '../components/LanguageToggle';

export function BookAppointmentPage() {
  const { departments, doctors, hospitalConfig, lang, t, user, signIn } = useApp();
  const [searchParams] = useSearchParams();

  const initialDeptId = searchParams.get('department') || '';
  const initialDoctorId = searchParams.get('doctor') || '';

  const [step, setStep] = useState<number>(() => {
    if (initialDoctorId) return 3;
    if (initialDeptId) return 2;
    return 1;
  });

  const [selectedDeptId, setSelectedDeptId] = useState(initialDeptId);
  const [selectedDoctorId, setSelectedDoctorId] = useState(initialDoctorId);
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const [selectedDate, setSelectedDate] = useState(upcomingDates[0] || '');
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');

  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientGender, setPatientGender] = useState<PatientGender>('Male');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [appointmentType, setAppointmentType] = useState<AppointmentType>('In-Person');
  const [reason, setReason] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmed, setConfirmed] = useState<AppointmentRecord | null>(null);

  const activeDepartments = useMemo(() => departments.filter((d) => d.active), [departments]);
  const activeDoctors = useMemo(() => doctors.filter((d) => d.active), [doctors]);

  // Pre-fill display name/email from Google account if blank
  useEffect(() => {
    if (user) {
      if (!patientName && user.displayName) setPatientName(user.displayName);
      if (!patientEmail && user.email) setPatientEmail(user.email);
    }
  }, [user]);

  const selectedDepartment = activeDepartments.find((d) => d.id === selectedDeptId);
  const selectedDoctor = activeDoctors.find((d) => d.id === selectedDoctorId);

  // If doctor is assigned to a department, auto-select it when jumping via doctor link
  useEffect(() => {
    if (selectedDoctor && selectedDoctor.departmentId && !selectedDeptId) {
      setSelectedDeptId(selectedDoctor.departmentId);
    }
  }, [selectedDoctor, selectedDeptId]);

  const doctorsForStep = useMemo(() => {
    if (!selectedDeptId) return activeDoctors;
    const assigned = activeDoctors.filter((d) => d.departmentId === selectedDeptId);
    // Keep unassigned doctors selectable so hospitals can take bookings while assignments are pending verification
    const unassigned = activeDoctors.filter((d) => !d.departmentId);
    return assigned.length > 0 ? [...assigned, ...unassigned] : activeDoctors;
  }, [activeDoctors, selectedDeptId]);

  useEffect(() => {
    if (step !== 4 || !selectedDoctor || !selectedDate) return;
    setSlotsLoading(true);
    const unsubscribe = subscribeActiveSlotLocks(
      selectedDoctor.id,
      selectedDate,
      (locks) => {
        setLockedSlots(locks);
        setSelectedSlot((prev) =>
          prev && locks.some((l) => l.toUpperCase() === prev.toUpperCase()) ? '' : prev
        );
        setSlotsLoading(false);
      },
      () => {
        setSlotsLoading(false);
      }
    );
    return unsubscribe;
  }, [step, selectedDoctor, selectedDate]);

  const slotOptions = useMemo(() => {
    if (!selectedDoctor) return [];
    if (!isDoctorAvailableOnDate(selectedDoctor.availableWeekdays, selectedDate)) return [];
    return getAvailableSlots(selectedDoctor.timeSlots, lockedSlots);
  }, [selectedDoctor, selectedDate, lockedSlots]);

  const validateDetailsAndNext = () => {
    const parsedAge = patientAge.trim() === '' ? NaN : Number(patientAge);
    const result = patientDetailsSchema.safeParse({
      patientName,
      patientAge: parsedAge,
      patientGender,
      patientPhone,
      patientEmail,
      appointmentType,
      reason,
    });
    if (!result.success) {
      const errs: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!errs[key]) errs[key] = issue.message;
      }
      setFormErrors(errs);
      return;
    }
    setFormErrors({});
    setStep(6);
  };

  const handleConfirm = async () => {
    setSubmitError('');
    if (!selectedDepartment || !selectedDoctor || !selectedDate || !selectedSlot) {
      setSubmitError('Please complete all booking selections.');
      return;
    }
    setSubmitting(true);
    try {
      if (!user) {
        await signIn();
      }
      const record = await createAtomicAppointment({
        patientName,
        patientAge: Number(patientAge),
        patientGender,
        patientPhone,
        patientEmail,
        reason,
        departmentId: selectedDepartment.id,
        departmentName: selectedDepartment.nameEn,
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.fullName,
        appointmentDate: selectedDate,
        timeSlot: selectedSlot,
        appointmentType,
      });
      setConfirmed(record);
    } catch (error) {
      if (error instanceof Error && error.message === 'SLOT_ALREADY_TAKEN') {
        setSubmitError(getFirebaseErrorMessage(error, 'That time slot was just booked by another patient. Please choose another available slot.'));
        setStep(4);
      } else {
        setSubmitError(
          getFirebaseErrorMessage(
            error,
            'Could not complete booking confirmation. Please verify you are signed in with a verified Google account and try again.'
          )
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetWizard = () => {
    setConfirmed(null);
    setStep(1);
    setSelectedSlot('');
    setReason('');
    setSubmitError('');
  };

  if (confirmed) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-8 print-slip">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0D9488]">
                <CheckCircle2 className="w-5 h-5" />
                {t.booking.confirmedTitle}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                {hospitalConfig.hospitalName}
              </h1>
              <p className="text-xs text-slate-500">{hospitalConfig.address}</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-slate-500">{t.booking.bookingIdLabel}</div>
              <div className="text-lg font-mono font-bold text-[#0877C9] tabular-nums">
                {confirmed.bookingId}
              </div>
              <div className="text-xs font-medium text-slate-700 mt-1">
                {t.booking.statusLabel}: {t.statuses[confirmed.status]}
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">{t.booking.fullName}</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{confirmed.patientName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.booking.mobile}</dt>
              <dd className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">{confirmed.patientPhone}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Department</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{confirmed.departmentName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Doctor</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{confirmed.doctorName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Date</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{formatShortDate(confirmed.appointmentDate, lang)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Time Slot (IST)</dt>
              <dd className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">{confirmed.timeSlot}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.booking.appointmentType}</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{confirmed.appointmentType}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Appointment Desk</dt>
              <dd className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">{hospitalConfig.appointmentPhone}</dd>
            </div>
          </dl>

          <p className="text-xs text-slate-500 pt-4 border-t border-slate-100 leading-relaxed">
            This appointment request is saved in the hospital database with atomic slot locking. SMS/WhatsApp confirmations are sent only when provider credentials are configured by hospital IT. For emergencies call{' '}
            <strong className="text-[#DC2626] font-mono">{hospitalConfig.emergencyPhone}</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {t.booking.printSlip} / PDF
            </button>
            <Link
              to="/portal"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              {t.booking.goPortal}
            </Link>
            <a
              href={`tel:${hospitalConfig.appointmentPhone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0877C9] hover:bg-[#E6F2FB] rounded-lg"
            >
              <Phone className="w-4 h-4" />
              {t.booking.contactHospital}
            </a>
            <button
              type="button"
              onClick={resetWizard}
              className="ml-auto text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {t.booking.bookAnother}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {t.booking.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-600">{t.booking.subtitle}</p>
        </div>
        <LanguageToggle />
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-2 sm:grid-cols-6 gap-2" aria-label="Booking progress">
        {t.booking.steps.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <li key={label}>
              <button
                type="button"
                disabled={num > step}
                onClick={() => num < step && setStep(num)}
                className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#0877C9] border-[#0877C9] text-white'
                    : done
                    ? 'bg-white border-[#14B8A6]/40 text-slate-900 hover:border-[#0877C9] cursor-pointer'
                    : 'bg-white/60 border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <span className="font-mono mr-1.5">{num}.</span>
                {label}
              </button>
            </li>
          );
        })}
      </ol>

      {submitError && (
        <div className="bg-red-50 border border-red-200 text-[#DC2626] text-sm rounded-xl p-4" role="alert">
          {submitError}
        </div>
      )}

      {/* Main Step Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 space-y-6">
        {/* Step 1: Department */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-xl font-semibold text-slate-900">{t.booking.selectDepartment}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeDepartments.map((dept) => {
                const selected = selectedDeptId === dept.id;
                return (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => {
                      setSelectedDeptId(dept.id);
                      setStep(2);
                    }}
                    className={`text-left p-5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                      selected
                        ? 'border-[#0877C9] bg-[#E6F2FB]/50'
                        : 'border-slate-200 hover:border-[#0877C9]/60 bg-white'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#E6F2FB] text-[#0877C9] flex items-center justify-center">
                      <MedicalIcon iconKey={dept.iconKey} className="w-4 h-4" />
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {lang === 'te' ? dept.nameTe : dept.nameEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Doctor */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-slate-900">{t.booking.selectDoctor}</h2>
              <p className="text-xs text-slate-500">{t.booking.unassignedNote}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {doctorsForStep.map((doc) => {
                const selected = selectedDoctorId === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setSelectedDoctorId(doc.id);
                      setSelectedSlot('');
                      setStep(3);
                    }}
                    className={`text-left p-5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                      selected
                        ? 'border-[#0877C9] bg-[#E6F2FB]/50'
                        : 'border-slate-200 hover:border-[#0877C9]/60 bg-white'
                    }`}
                  >
                    <div className="text-base font-semibold text-slate-900">{doc.fullName}</div>
                    <div className="text-xs text-[#0877C9] font-medium">{doc.designation}</div>
                    <div className="text-xs text-slate-500">
                      {doc.availableWeekdays.slice(0, 3).join(', ')}
                      {doc.availableWeekdays.length > 3 ? ` +${doc.availableWeekdays.length - 3} days` : ''} · {doc.slotDurationMinutes} min
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t.booking.back}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Date */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#0877C9]" />
              {t.booking.selectDate}
            </h2>
            {selectedDoctor && (
              <p className="text-xs text-slate-500">
                Available days for <strong className="text-slate-800">{selectedDoctor.fullName}</strong>: {selectedDoctor.availableWeekdays.join(', ')}
              </p>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
              {upcomingDates.map((dateStr) => {
                const available = selectedDoctor
                  ? isDoctorAvailableOnDate(selectedDoctor.availableWeekdays, dateStr)
                  : true;
                const active = selectedDate === dateStr;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    disabled={!available}
                    onClick={() => {
                      setSelectedDate(dateStr);
                      setSelectedSlot('');
                    }}
                    className={`p-3 rounded-xl border text-center transition-colors ${
                      !available
                        ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed'
                        : active
                        ? 'bg-[#0877C9] border-[#0877C9] text-white cursor-pointer'
                        : 'bg-white border-slate-200 hover:border-[#0877C9] text-slate-800 cursor-pointer'
                    }`}
                  >
                    <div className="text-xs font-medium">{formatShortDate(dateStr, lang).split(',')[0]}</div>
                    <div className="text-sm font-mono font-semibold mt-1 tabular-nums">{dateStr.slice(8)}</div>
                    <div className="text-[11px] opacity-80">{dateStr.slice(5, 7)}/{dateStr.slice(0, 4)}</div>
                  </button>
                );
              })}
            </div>
            <div className="pt-4 flex items-center justify-between gap-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t.booking.back}
              </button>
              <button
                type="button"
                disabled={
                  !selectedDate ||
                  !selectedDoctor ||
                  !isDoctorAvailableOnDate(selectedDoctor.availableWeekdays, selectedDate)
                }
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {t.booking.next}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Time Slot */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#0877C9]" />
                {t.booking.selectSlot}
              </h2>
              <span className="text-xs text-slate-500">
                {formatShortDate(selectedDate, lang)} · IST
              </span>
            </div>

            {slotsLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : slotOptions.length === 0 ? (
              <p className="text-sm text-slate-600 py-6">{t.booking.noSlots}</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {slotOptions.map(({ slot, available }) => {
                  const active = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={!available}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-3 px-3 rounded-xl border text-center transition-colors ${
                        !available
                          ? 'bg-slate-50 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                          : active
                          ? 'bg-[#0877C9] border-[#0877C9] text-white cursor-pointer'
                          : 'bg-white border-slate-200 hover:border-[#0877C9] text-slate-800 cursor-pointer'
                      }`}
                    >
                      <div className="font-mono text-sm font-semibold tabular-nums">{slot}</div>
                      <div className="text-[11px] opacity-80">
                        {available ? t.booking.slotOpen : t.booking.slotTaken}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-4 flex items-center justify-between gap-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t.booking.back}
              </button>
              <button
                type="button"
                disabled={!selectedSlot}
                onClick={() => setStep(5)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {t.booking.next}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Patient Details */}
        {step === 5 && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-slate-900">{t.booking.patientFormTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="patient-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.booking.fullName} *
                </label>
                <input
                  id="patient-name"
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
                {formErrors.patientName && <p className="text-xs text-[#DC2626] mt-1">{formErrors.patientName}</p>}
              </div>

              <div>
                <label htmlFor="patient-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.booking.mobile} *
                </label>
                <input
                  id="patient-phone"
                  type="tel"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  placeholder="+91 9XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg font-mono"
                />
                {formErrors.patientPhone && <p className="text-xs text-[#DC2626] mt-1">{formErrors.patientPhone}</p>}
              </div>

              <div>
                <label htmlFor="patient-age" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.booking.age} *
                </label>
                <input
                  id="patient-age"
                  type="number"
                  min={0}
                  max={125}
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums"
                />
                {formErrors.patientAge && <p className="text-xs text-[#DC2626] mt-1">{formErrors.patientAge}</p>}
              </div>

              <div>
                <label htmlFor="patient-gender" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.booking.gender} *
                </label>
                <select
                  id="patient-gender"
                  value={patientGender}
                  onChange={(e) => setPatientGender(e.target.value as PatientGender)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {PATIENT_GENDERS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="patient-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.booking.appointmentType} *
                </label>
                <select
                  id="patient-type"
                  value={appointmentType}
                  onChange={(e) => setAppointmentType(e.target.value as AppointmentType)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {APPOINTMENT_TYPES.map((typeOpt) => (
                    <option key={typeOpt} value={typeOpt}>
                      {typeOpt === 'In-Person' ? t.booking.inPerson : t.booking.followUp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="patient-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.booking.email}
                </label>
                <input
                  id="patient-email"
                  type="email"
                  value={patientEmail}
                  onChange={(e) => setPatientEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
                {formErrors.patientEmail && <p className="text-xs text-[#DC2626] mt-1">{formErrors.patientEmail}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="patient-reason" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.booking.reason}
                </label>
                <textarea
                  id="patient-reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
                {formErrors.reason && <p className="text-xs text-[#DC2626] mt-1">{formErrors.reason}</p>}
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between gap-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t.booking.back}
              </button>
              <button
                type="button"
                onClick={validateDetailsAndNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] cursor-pointer"
              >
                {t.booking.next}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 6: Review & Confirm */}
        {step === 6 && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-slate-900">{t.booking.reviewTitle}</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#F4F9FD] rounded-xl p-5 border border-slate-200/70">
              <div>
                <dt className="text-xs text-slate-500">Department</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {selectedDepartment ? (lang === 'te' ? selectedDepartment.nameTe : selectedDepartment.nameEn) : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Doctor</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">{selectedDoctor?.fullName || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Date</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">{formatShortDate(selectedDate, lang)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Time Slot (IST)</dt>
                <dd className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">{selectedSlot}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.booking.fullName}</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{patientName} ({patientAge}, {patientGender})</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.booking.mobile}</dt>
                <dd className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">{patientPhone}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.booking.appointmentType}</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{appointmentType}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Consultation Fee</dt>
                <dd className="font-medium text-slate-700 mt-0.5">{selectedDoctor?.consultationFee || 'Pending Verification'}</dd>
              </div>
            </dl>

            <p className="text-xs text-slate-500 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#14B8A6] shrink-0" />
              {t.booking.privacyNote}
            </p>

            <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(5)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t.booking.back}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirm}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? 'Confirming...'
                  : user
                  ? t.booking.confirmButton
                  : t.booking.signInToConfirm}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
