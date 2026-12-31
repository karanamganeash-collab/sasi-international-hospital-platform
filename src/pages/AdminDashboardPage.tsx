import { useCallback, useEffect, useMemo, useState } from 'react';
import { Database, LogOut, Plus, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  DepartmentRecord,
  DoctorRecord,
  FacilityRecord,
  HospitalConfigRecord,
  SEED_DEPARTMENTS,
  SEED_DOCTORS,
  SEED_FACILITIES,
  TestimonialRecord,
} from '../data/hospitalSeed';
import {
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  AppointmentRecord,
  AuditLogRecord,
  FirestoreCollectionCounts,
  InquiryRecord,
  fetchAllDepartmentsAdmin,
  fetchAllDoctorsAdmin,
  fetchAllFacilitiesAdmin,
  fetchAllTestimonialsAdmin,
  fetchFirebaseCollectionCounts,
  formatFirestoreTimestamp,
  saveDepartmentAdmin,
  saveDoctorAdmin,
  saveFacilityAdmin,
  saveHospitalConfigAdmin,
  saveTestimonialAdmin,
  seedInitialHospitalData,
  subscribeAdminAppointments,
  subscribeAdminAuditLogs,
  subscribeAdminInquiries,
  updateAppointmentStatusAdmin,
  updateInquiryStatusAdmin,
} from '../lib/firestoreService';
import { AppointmentStatus, summarizeAppointments } from '../utils/bookingLogic';
import { getFirebaseErrorMessage } from '../utils/firebaseHelpers';
import { LanguageToggle } from '../components/LanguageToggle';

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'doctors'
  | 'departments'
  | 'facilities'
  | 'cms'
  | 'inquiries'
  | 'audit';

const DEFAULT_NEW_DOCTOR_SLOTS = [
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '04:00 PM',
  '04:30 PM',
  '05:00 PM',
];

function buildDoctorSlug(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  const suffix = Date.now().toString(36).slice(-4);
  return cleaned ? `dr_${cleaned}_${suffix}` : `dr_${Date.now().toString(36)}`;
}

export function AdminDashboardPage() {
  const {
    user,
    authReady,
    isAdmin,
    signIn,
    logout,
    t,
    departments,
    doctors,
    facilities,
    hospitalConfig,
    catalogSyncedWithFirestore,
    refreshPublicData,
  } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');

  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [adminDoctors, setAdminDoctors] = useState<DoctorRecord[]>(doctors);
  const [adminDepartments, setAdminDepartments] = useState<DepartmentRecord[]>(departments);
  const [adminFacilities, setAdminFacilities] = useState<FacilityRecord[]>(facilities);
  const [adminTestimonials, setAdminTestimonials] = useState<TestimonialRecord[]>([]);
  const [collectionCounts, setCollectionCounts] = useState<FirestoreCollectionCounts | null>(null);
  const [connectionState, setConnectionState] = useState<'checking' | 'connected' | 'offline'>('checking');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [editingDoctor, setEditingDoctor] = useState<DoctorRecord | null>(null);
  const [isAddingDoctor, setIsAddingDoctor] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentRecord | null>(null);
  const [editingFacility, setEditingFacility] = useState<FacilityRecord | null>(null);
  const [cmsDraft, setCmsDraft] = useState<HospitalConfigRecord>(hospitalConfig);
  const [newTestimonialName, setNewTestimonialName] = useState('');
  const [newTestimonialDept, setNewTestimonialDept] = useState('');
  const [newTestimonialQuote, setNewTestimonialQuote] = useState('');

  useEffect(() => {
    setCmsDraft(hospitalConfig);
  }, [hospitalConfig]);

  const loadAdminCatalogAndCounts = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [allDocs, allDepts, allFacs, allTestms, counts, conn] = await Promise.all([
        fetchAllDoctorsAdmin(),
        fetchAllDepartmentsAdmin(),
        fetchAllFacilitiesAdmin(),
        fetchAllTestimonialsAdmin(),
        fetchFirebaseCollectionCounts(),
        testFirestoreConnection(),
      ]);
      setAdminDoctors(allDocs);
      setAdminDepartments(allDepts);
      setAdminFacilities(allFacs);
      setAdminTestimonials(allTestms);
      setCollectionCounts(counts);
      setConnectionState(conn);
    } catch (err) {
      setError(
        getFirebaseErrorMessage(
          err,
          'Some administrative records could not be loaded. Check Firestore rules and network connection.'
        )
      );
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;

    loadAdminCatalogAndCounts();

    const unsubApts = subscribeAdminAppointments(
      (items) => setAppointments(items),
      (err) =>
        setError(getFirebaseErrorMessage(err, 'Unable to stream live appointments from Firestore.'))
    );
    const unsubInqs = subscribeAdminInquiries(
      (items) => setInquiries(items),
      (err) =>
        setError(getFirebaseErrorMessage(err, 'Unable to stream live inquiries from Firestore.'))
    );
    const unsubLogs = subscribeAdminAuditLogs(
      (items) => setAuditLogs(items),
      (err) =>
        setError(getFirebaseErrorMessage(err, 'Unable to stream audit logs from Firestore.'))
    );

    return () => {
      unsubApts();
      unsubInqs();
      unsubLogs();
    };
  }, [authReady, isAdmin, loadAdminCatalogAndCounts]);

  const stats = useMemo(() => summarizeAppointments(appointments), [appointments]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.bookingId.toLowerCase().includes(q) ||
        a.patientPhone.toLowerCase().includes(q) ||
        a.patientName.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q)
      );
    });
  }, [appointments, search, statusFilter]);

  const isDatabaseSeeded = Boolean(
    collectionCounts &&
      collectionCounts.hospitalConfigExists &&
      collectionCounts.departments >= SEED_DEPARTMENTS.length &&
      collectionCounts.doctors >= SEED_DOCTORS.length &&
      collectionCounts.facilities >= SEED_FACILITIES.length
  );

  const handleSeed = async () => {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await seedInitialHospitalData();
      await Promise.all([refreshPublicData(), loadAdminCatalogAndCounts()]);
      setMessage('Initial verified hospital data seeded to Firestore.');
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Seeding failed. Check Firestore permissions and retry.'));
    } finally {
      setBusy(false);
    }
  };

  const handleAptStatus = async (apt: AppointmentRecord, next: AppointmentStatus, clearReschedule = false) => {
    setBusy(true);
    setError('');
    try {
      await updateAppointmentStatusAdmin(apt, next, clearReschedule);
      setMessage(`Updated ${apt.bookingId} to ${next}.`);
      fetchFirebaseCollectionCounts()
        .then(setCollectionCounts)
        .catch(() => undefined);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Failed to update appointment status.'));
    } finally {
      setBusy(false);
    }
  };

  const openAddDoctorModal = () => {
    setIsAddingDoctor(true);
    setEditingDoctor({
      id: '',
      fullName: '',
      designation: 'Consultant Physician',
      qualification: '[Pending Verification — Editable in Admin]',
      specialization: '[Pending Verification — Editable in Admin]',
      medicalRegistration: '[Pending Verification — Editable in Admin]',
      experience: '[Pending Verification — Editable in Admin]',
      consultationFee: '[Pending Verification — Editable in Admin]',
      departmentId: '',
      departmentName: '[Pending Verification — Editable in Admin]',
      availableWeekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      timeSlots: DEFAULT_NEW_DOCTOR_SLOTS,
      consultationTimings: '[Pending Verification — Editable in Admin]',
      slotDurationMinutes: 30,
      active: true,
      displayOrder: adminDoctors.length + 1,
    });
  };

  const handleSaveDoctor = async () => {
    if (!editingDoctor) return;
    if (editingDoctor.fullName.trim().length < 2) {
      setError('Doctor full name must be at least 2 characters.');
      return;
    }
    if (editingDoctor.designation.trim().length < 2) {
      setError('Doctor designation must be at least 2 characters.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const dept = adminDepartments.find((d) => d.id === editingDoctor.departmentId);
      const validId =
        editingDoctor.id && /^[a-zA-Z0-9_-]+$/.test(editingDoctor.id)
          ? editingDoctor.id
          : buildDoctorSlug(editingDoctor.fullName);
      const safeDuration = Math.min(120, Math.max(5, Number(editingDoctor.slotDurationMinutes) || 30));

      await saveDoctorAdmin({
        ...editingDoctor,
        id: validId,
        fullName: editingDoctor.fullName.trim(),
        designation: editingDoctor.designation.trim(),
        departmentName: dept
          ? dept.nameEn
          : editingDoctor.departmentName || '[Pending Verification — Editable in Admin]',
        slotDurationMinutes: safeDuration,
        timeSlots: editingDoctor.timeSlots.length > 0 ? editingDoctor.timeSlots : DEFAULT_NEW_DOCTOR_SLOTS,
        availableWeekdays:
          editingDoctor.availableWeekdays.length > 0
            ? editingDoctor.availableWeekdays
            : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      });
      await Promise.all([refreshPublicData(), loadAdminCatalogAndCounts()]);
      setEditingDoctor(null);
      setIsAddingDoctor(false);
      setMessage(isAddingDoctor ? 'New doctor profile added to Firestore.' : 'Doctor profile saved.');
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Failed to save doctor profile.'));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleDoctorActive = async (docItem: DoctorRecord) => {
    setBusy(true);
    setError('');
    try {
      await saveDoctorAdmin({ ...docItem, active: !docItem.active });
      await Promise.all([refreshPublicData(), loadAdminCatalogAndCounts()]);
      setMessage(`${docItem.fullName} marked ${!docItem.active ? 'active' : 'inactive'}.`);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Failed to update doctor visibility.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDept = async () => {
    if (!editingDept) return;
    setBusy(true);
    setError('');
    try {
      await saveDepartmentAdmin(editingDept);
      await Promise.all([refreshPublicData(), loadAdminCatalogAndCounts()]);
      setEditingDept(null);
      setMessage('Department saved to Firestore.');
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Failed to save department.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveFacility = async () => {
    if (!editingFacility) return;
    if (editingFacility.titleEn.trim().length < 2 || editingFacility.descriptionEn.trim().length < 2) {
      setError('Facility English title and description are required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await saveFacilityAdmin({
        ...editingFacility,
        titleEn: editingFacility.titleEn.trim(),
        titleTe: editingFacility.titleTe.trim() || editingFacility.titleEn.trim(),
        descriptionEn: editingFacility.descriptionEn.trim(),
        descriptionTe: editingFacility.descriptionTe.trim() || editingFacility.descriptionEn.trim(),
      });
      await Promise.all([refreshPublicData(), loadAdminCatalogAndCounts()]);
      setEditingFacility(null);
      setMessage('Facility saved to Firestore.');
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Failed to save facility.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCms = async () => {
    setBusy(true);
    setError('');
    try {
      await saveHospitalConfigAdmin(cmsDraft);
      await Promise.all([refreshPublicData(), loadAdminCatalogAndCounts()]);
      setMessage('Hospital CMS configuration saved.');
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Failed to save hospital configuration.'));
    } finally {
      setBusy(false);
    }
  };

  const handleAddTestimonial = async () => {
    if (newTestimonialName.trim().length < 2 || newTestimonialQuote.trim().length < 10) return;
    setBusy(true);
    setError('');
    try {
      const item: TestimonialRecord = {
        id: `testm_${Date.now().toString(36)}`,
        patientDisplayName: newTestimonialName.trim(),
        departmentName: newTestimonialDept.trim(),
        quoteEn: newTestimonialQuote.trim(),
        quoteTe: '',
        approved: true,
        consentVerified: true,
      };
      await saveTestimonialAdmin(item);
      setNewTestimonialName('');
      setNewTestimonialDept('');
      setNewTestimonialQuote('');
      await Promise.all([refreshPublicData(), loadAdminCatalogAndCounts()]);
      setMessage('Approved testimonial published.');
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Failed to save testimonial.'));
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        Checking session...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="flex justify-end">
          <LanguageToggle />
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto">
            {user ? <ShieldAlert className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6 text-[#0877C9]" />}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{t.admin.restricted}</h1>
          <p className="text-sm text-slate-600 leading-relaxed">{t.admin.restrictedBody}</p>
          {user && !isAdmin && (
            <p className="text-xs text-[#DC2626] bg-red-50 rounded-lg p-3">
              Signed in as {user.email}, which is not listed as an authorized hospital administrator.
            </p>
          )}
          <div className="flex flex-col gap-2">
            {!user ? (
              <button
                type="button"
                onClick={() =>
                  signIn().catch((err) =>
                    setError(getFirebaseErrorMessage(err, 'Sign-in was cancelled or blocked.'))
                  )
                }
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] cursor-pointer"
              >
                Sign in with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={logout}
                className="w-full py-2.5 px-4 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                Sign Out
              </button>
            )}
          </div>
          {error && <p className="text-xs text-[#DC2626]">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">{t.admin.title}</h1>
          <p className="text-xs text-slate-500">Signed in as {user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleSeed}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0877C9] bg-[#E6F2FB] hover:bg-[#D5E9F8] rounded-lg cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            Seed Initial Verified Data
          </button>
          <LanguageToggle />
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {message && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 text-sm rounded-xl p-3.5">
          {message}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-[#DC2626] text-sm rounded-xl p-3.5">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-200">
        {(Object.keys(t.admin.tabs) as AdminTab[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              tab === key
                ? 'border-[#0877C9] text-[#0877C9] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.admin.tabs[key]}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total', value: stats.total },
              { label: 'Today (IST)', value: stats.today },
              { label: 'Pending', value: stats.pending },
              { label: 'Confirmed', value: stats.confirmed },
              { label: 'Completed', value: stats.completed },
              { label: 'Cancelled', value: stats.cancelled },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">{kpi.label}</div>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">
                  Firebase Connection &amp; Sync
                </h2>
                <p className="text-xs text-slate-500">
                  Live Firestore database status and document counts across hospital collections.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={loadAdminCatalogAndCounts}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh Counts
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeed}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0877C9] hover:bg-[#065FA3] rounded-lg cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  Seed Initial Verified Data
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-slate-500">Project ID</div>
                <div className="font-mono font-semibold text-slate-900 mt-1 break-all">
                  {FIREBASE_PROJECT_ID}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-slate-500">Database ID</div>
                <div className="font-mono font-semibold text-slate-900 mt-1 break-all">
                  {FIREBASE_DATABASE_ID}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-slate-500">Connection</div>
                <div
                  className={`font-semibold mt-1 ${
                    connectionState === 'connected'
                      ? 'text-[#0D9488]'
                      : connectionState === 'offline'
                      ? 'text-[#DC2626]'
                      : 'text-slate-600'
                  }`}
                >
                  {connectionState === 'connected'
                    ? 'Connected (Live)'
                    : connectionState === 'offline'
                    ? 'Offline'
                    : 'Checking...'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-slate-500">Catalog Sync Status</div>
                <div
                  className={`font-semibold mt-1 ${
                    isDatabaseSeeded || catalogSyncedWithFirestore
                      ? 'text-[#0D9488]'
                      : 'text-amber-700'
                  }`}
                >
                  {isDatabaseSeeded
                    ? 'Seeded in Firestore'
                    : 'Pending Initial Seed'}
                </div>
              </div>
            </div>

            {collectionCounts && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                {[
                  { label: 'hospitalConfig', value: collectionCounts.hospitalConfigExists ? '1' : '0' },
                  { label: 'departments', value: collectionCounts.departments },
                  { label: 'doctors', value: collectionCounts.doctors },
                  { label: 'facilities', value: collectionCounts.facilities },
                  { label: 'appointments', value: collectionCounts.appointments },
                  { label: 'testimonials', value: collectionCounts.testimonials },
                  { label: 'inquiries', value: collectionCounts.inquiries },
                  { label: 'auditLogs', value: collectionCounts.auditLogs },
                ].map((col) => (
                  <div
                    key={col.label}
                    className="p-3 rounded-xl border border-slate-200 bg-white text-center"
                  >
                    <div className="text-[11px] font-mono text-slate-500 truncate">{col.label}</div>
                    <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                      {col.value}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Appointments */}
      {tab === 'appointments' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Booking ID, patient name, phone, or doctor..."
              className="flex-1 max-w-md px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-3.5 font-semibold">Booking ID</th>
                  <th className="p-3.5 font-semibold">Patient</th>
                  <th className="p-3.5 font-semibold">Doctor / Dept</th>
                  <th className="p-3.5 font-semibold">Date &amp; Slot</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      No appointments found.
                    </td>
                  </tr>
                ) : (
                  filteredAppointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-mono font-semibold text-[#0877C9] whitespace-nowrap">
                        {apt.bookingId}
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-900">{apt.patientName}</div>
                        <div className="text-slate-500 font-mono">{apt.patientPhone}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-900">{apt.doctorName}</div>
                        <div className="text-slate-500">{apt.departmentName}</div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap font-mono tabular-nums">
                        {apt.appointmentDate} · {apt.timeSlot}
                      </td>
                      <td className="p-3.5 whitespace-nowrap font-medium">
                        {apt.status}
                        {apt.rescheduleRequested ? ' · Reschedule Req.' : ''}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                        {apt.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleAptStatus(apt, 'Confirmed', apt.rescheduleRequested)}
                            className="text-[#0877C9] hover:underline font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                        )}
                        {apt.status === 'Confirmed' && (
                          <button
                            type="button"
                            onClick={() => handleAptStatus(apt, 'Completed', true)}
                            className="text-[#0D9488] hover:underline font-semibold cursor-pointer"
                          >
                            Complete
                          </button>
                        )}
                        {apt.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleAptStatus(apt, 'Cancelled', true)}
                            className="text-[#DC2626] hover:underline font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Doctors */}
      {tab === 'doctors' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Showing {adminDoctors.length} doctor profile{adminDoctors.length === 1 ? '' : 's'} (including inactive).
            </p>
            <button
              type="button"
              onClick={openAddDoctorModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0877C9] hover:bg-[#065FA3] rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Doctor
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {adminDoctors.map((doc) => (
              <div
                key={doc.id}
                className={`bg-white border rounded-xl p-5 flex items-start justify-between gap-4 ${
                  doc.active ? 'border-slate-200' : 'border-slate-200 bg-slate-50/70 opacity-80'
                }`}
              >
                <div className="space-y-1 text-xs">
                  <div className="text-sm font-semibold text-slate-900">
                    {doc.fullName}
                    {!doc.active && (
                      <span className="ml-2 text-[11px] font-medium text-slate-500">(Inactive)</span>
                    )}
                  </div>
                  <div className="text-[#0877C9]">{doc.designation}</div>
                  <div className="text-slate-500">Dept: {doc.departmentName}</div>
                  <div className="text-slate-500">Fee: {doc.consultationFee}</div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingDoctor(false);
                      setEditingDoctor({ ...doc });
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#0877C9] bg-[#E6F2FB] rounded-lg cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleDoctorActive(doc)}
                    className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    {doc.active ? 'Set Inactive' : 'Set Active'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {editingDoctor && (
            <div
              className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                <h3 className="text-lg font-bold text-slate-900">
                  {isAddingDoctor ? 'Add Doctor Profile' : `Edit Doctor: ${editingDoctor.fullName}`}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                      value={editingDoctor.fullName}
                      onChange={(e) => setEditingDoctor({ ...editingDoctor, fullName: e.target.value })}
                      placeholder="Dr. Full Name"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Designation</label>
                    <input
                      value={editingDoctor.designation}
                      onChange={(e) => setEditingDoctor({ ...editingDoctor, designation: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Department</label>
                    <select
                      value={editingDoctor.departmentId}
                      onChange={(e) => setEditingDoctor({ ...editingDoctor, departmentId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="">Unassigned (Pending Verification)</option>
                      {adminDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Qualification</label>
                    <input
                      value={editingDoctor.qualification}
                      onChange={(e) => setEditingDoctor({ ...editingDoctor, qualification: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Specialization</label>
                    <input
                      value={editingDoctor.specialization}
                      onChange={(e) => setEditingDoctor({ ...editingDoctor, specialization: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Experience</label>
                    <input
                      value={editingDoctor.experience}
                      onChange={(e) => setEditingDoctor({ ...editingDoctor, experience: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Consultation Fee</label>
                    <input
                      value={editingDoctor.consultationFee}
                      onChange={(e) => setEditingDoctor({ ...editingDoctor, consultationFee: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">
                      Time Slots (comma separated)
                    </label>
                    <input
                      value={editingDoctor.timeSlots.join(', ')}
                      onChange={(e) =>
                        setEditingDoctor({
                          ...editingDoctor,
                          timeSlots: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <label className="flex items-center gap-2 sm:col-span-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={editingDoctor.active}
                      onChange={(e) => setEditingDoctor({ ...editingDoctor, active: e.target.checked })}
                    />
                    Active (visible on public website &amp; booking wizard)
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDoctor(null);
                      setIsAddingDoctor(false);
                    }}
                    className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveDoctor}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg cursor-pointer"
                  >
                    {isAddingDoctor ? 'Create Doctor' : 'Save Doctor'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Departments */}
      {tab === 'departments' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {adminDepartments.map((dept) => (
              <div
                key={dept.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {dept.nameEn}
                    {!dept.active && (
                      <span className="ml-2 text-[11px] font-medium text-slate-500">(Inactive)</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{dept.consultationTimings}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDept({ ...dept })}
                  className="self-start px-3 py-1.5 text-xs font-medium text-[#0877C9] bg-[#E6F2FB] rounded-lg cursor-pointer"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>

          {editingDept && (
            <div
              className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
                <h3 className="text-lg font-bold text-slate-900">Edit Department</h3>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Consultation Timings</label>
                    <input
                      value={editingDept.consultationTimings}
                      onChange={(e) =>
                        setEditingDept({ ...editingDept, consultationTimings: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Description (EN)</label>
                    <textarea
                      rows={3}
                      value={editingDept.descriptionEn}
                      onChange={(e) => setEditingDept({ ...editingDept, descriptionEn: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Confirmed Services (comma separated)
                    </label>
                    <input
                      value={editingDept.servicesEn.join(', ')}
                      onChange={(e) =>
                        setEditingDept({
                          ...editingDept,
                          servicesEn: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={editingDept.active}
                      onChange={(e) => setEditingDept({ ...editingDept, active: e.target.checked })}
                    />
                    Active on public website
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingDept(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveDept}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg cursor-pointer"
                  >
                    Save Department
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Facilities */}
      {tab === 'facilities' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {adminFacilities.map((fac) => (
              <div
                key={fac.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-slate-900">
                    {fac.titleEn}
                    {!fac.active && (
                      <span className="ml-2 text-[11px] font-medium text-slate-500">(Inactive)</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">{fac.descriptionEn}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingFacility({ ...fac })}
                  className="self-start px-3 py-1.5 text-xs font-medium text-[#0877C9] bg-[#E6F2FB] rounded-lg cursor-pointer"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>

          {editingFacility && (
            <div
              className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
                <h3 className="text-lg font-bold text-slate-900">Edit Facility</h3>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Title (English)</label>
                    <input
                      value={editingFacility.titleEn}
                      onChange={(e) => setEditingFacility({ ...editingFacility, titleEn: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Title (Telugu)</label>
                    <input
                      value={editingFacility.titleTe}
                      onChange={(e) => setEditingFacility({ ...editingFacility, titleTe: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Description (English)</label>
                    <textarea
                      rows={3}
                      value={editingFacility.descriptionEn}
                      onChange={(e) =>
                        setEditingFacility({ ...editingFacility, descriptionEn: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Description (Telugu)</label>
                    <textarea
                      rows={2}
                      value={editingFacility.descriptionTe}
                      onChange={(e) =>
                        setEditingFacility({ ...editingFacility, descriptionTe: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={editingFacility.active}
                      onChange={(e) =>
                        setEditingFacility({ ...editingFacility, active: e.target.checked })
                      }
                    />
                    Active on public website
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingFacility(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveFacility}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg cursor-pointer"
                  >
                    Save Facility
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CMS & Testimonials */}
      {tab === 'cms' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Hospital Configuration</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Outpatient Timings</label>
                <input
                  value={cmsDraft.outpatientTimings}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, outpatientTimings: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Mission Statement</label>
                <textarea
                  rows={2}
                  value={cmsDraft.missionEn}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, missionEn: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Vision Statement</label>
                <textarea
                  rows={2}
                  value={cmsDraft.visionEn}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, visionEn: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Hero Heading (English)</label>
                <input
                  value={cmsDraft.heroHeadingEn}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroHeadingEn: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveCms}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg cursor-pointer"
              >
                Save CMS Config
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Publish Verified Testimonial</h2>
            <p className="text-xs text-slate-500">Only publish testimonials verified with patient consent.</p>
            <div className="space-y-3 text-xs">
              <input
                value={newTestimonialName}
                onChange={(e) => setNewTestimonialName(e.target.value)}
                placeholder="Patient display name"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                value={newTestimonialDept}
                onChange={(e) => setNewTestimonialDept(e.target.value)}
                placeholder="Department (optional)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <textarea
                rows={3}
                value={newTestimonialQuote}
                onChange={(e) => setNewTestimonialQuote(e.target.value)}
                placeholder="Verified quote..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleAddTestimonial}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer"
              >
                Approve &amp; Publish
              </button>
            </div>
            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
              {adminTestimonials.map((item) => (
                <div key={item.id} className="p-3 bg-slate-50 rounded-lg">
                  <div className="font-semibold text-slate-900">{item.patientDisplayName}</div>
                  <div className="text-slate-600 mt-0.5">{item.quoteEn}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Inquiries */}
      {tab === 'inquiries' && (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {inquiries.length === 0 ? (
            <p className="p-8 text-sm text-slate-500 text-center">No inquiries submitted yet.</p>
          ) : (
            inquiries.map((inq) => (
              <div key={inq.id} className="p-5 flex flex-wrap items-start justify-between gap-4 text-sm">
                <div className="space-y-1 max-w-2xl">
                  <div className="font-semibold text-slate-900">{inq.subject}</div>
                  <div className="text-xs text-slate-500">
                    {inq.name} · <span className="font-mono">{inq.phone}</span> · Status: {inq.status}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{inq.message}</p>
                </div>
                {inq.status !== 'resolved' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setError('');
                      try {
                        await updateInquiryStatusAdmin(inq.id, 'resolved');
                        setMessage(`Marked inquiry "${inq.subject}" as resolved.`);
                      } catch (err) {
                        setError(getFirebaseErrorMessage(err, 'Failed to update inquiry status.'));
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0D9488] bg-[#E6FAF7] rounded-lg cursor-pointer"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Audit Log */}
      {tab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-3.5 font-semibold">Timestamp (IST)</th>
                <th className="p-3.5 font-semibold">Actor</th>
                <th className="p-3.5 font-semibold">Action</th>
                <th className="p-3.5 font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    No audit entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3.5 whitespace-nowrap font-mono">
                      {formatFirestoreTimestamp(log.createdAt)}
                    </td>
                    <td className="p-3.5">{log.actorEmail}</td>
                    <td className="p-3.5 font-mono font-medium">{log.action}</td>
                    <td className="p-3.5 text-slate-600">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
