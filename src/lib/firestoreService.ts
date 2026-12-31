import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DepartmentRecord,
  DoctorRecord,
  FacilityRecord,
  HospitalConfigRecord,
  SEED_DEPARTMENTS,
  SEED_DOCTORS,
  SEED_FACILITIES,
  SEED_HOSPITAL_CONFIG,
  TestimonialRecord,
} from '../data/hospitalSeed';
import {
  AppointmentStatus,
  AppointmentType,
  PatientGender,
  buildSlotLockId,
  generateBookingId,
} from '../utils/bookingLogic';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export interface AppointmentRecord {
  id: string;
  bookingId: string;
  lockId: string;
  ownerUid: string;
  patientName: string;
  patientAge: number;
  patientGender: PatientGender;
  patientPhone: string;
  patientEmail?: string;
  reason?: string;
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  appointmentDate: string;
  timeSlot: string;
  appointmentType: AppointmentType;
  status: AppointmentStatus;
  rescheduleRequested: boolean;
  rescheduleNote?: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface InquiryRecord {
  id: string;
  ownerUid: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt?: Timestamp | string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt?: Timestamp | string;
}

export interface FirestoreCollectionCounts {
  departments: number;
  doctors: number;
  facilities: number;
  hospitalConfigExists: boolean;
  appointments: number;
  testimonials: number;
  inquiries: number;
  auditLogs: number;
}

export function formatFirestoreTimestamp(value: unknown): string {
  if (!value) return '—';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    const dt = (value as Timestamp).toDate();
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dt);
  }
  return '—';
}

// ---------- Public Reads & Real-Time Listeners ----------
export async function fetchHospitalConfig(): Promise<{ data: HospitalConfigRecord; fromFirestore: boolean }> {
  try {
    const snap = await getDoc(doc(db, 'hospitalConfig', 'main'));
    if (snap.exists()) {
      return { data: snap.data() as HospitalConfigRecord, fromFirestore: true };
    }
    return { data: SEED_HOSPITAL_CONFIG, fromFirestore: false };
  } catch (error) {
    console.warn('Using verified default hospital config:', error);
    return { data: SEED_HOSPITAL_CONFIG, fromFirestore: false };
  }
}

export async function fetchDepartments(): Promise<{ data: DepartmentRecord[]; fromFirestore: boolean }> {
  try {
    const q = query(collection(db, 'departments'), where('active', '==', true), limit(40));
    const snap = await getDocs(q);
    if (snap.empty) return { data: SEED_DEPARTMENTS, fromFirestore: false };
    return {
      data: snap.docs
        .map((d) => d.data() as DepartmentRecord)
        .sort((a, b) => a.displayOrder - b.displayOrder),
      fromFirestore: true,
    };
  } catch (error) {
    console.warn('Using verified initial departments:', error);
    return { data: SEED_DEPARTMENTS, fromFirestore: false };
  }
}

export async function fetchDoctors(): Promise<{ data: DoctorRecord[]; fromFirestore: boolean }> {
  try {
    const q = query(collection(db, 'doctors'), where('active', '==', true), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) return { data: SEED_DOCTORS, fromFirestore: false };
    return {
      data: snap.docs
        .map((d) => d.data() as DoctorRecord)
        .sort((a, b) => a.displayOrder - b.displayOrder),
      fromFirestore: true,
    };
  } catch (error) {
    console.warn('Using verified initial doctors:', error);
    return { data: SEED_DOCTORS, fromFirestore: false };
  }
}

export async function fetchFacilities(): Promise<{ data: FacilityRecord[]; fromFirestore: boolean }> {
  try {
    const q = query(collection(db, 'facilities'), where('active', '==', true), limit(40));
    const snap = await getDocs(q);
    if (snap.empty) return { data: SEED_FACILITIES, fromFirestore: false };
    return {
      data: snap.docs
        .map((d) => d.data() as FacilityRecord)
        .sort((a, b) => a.displayOrder - b.displayOrder),
      fromFirestore: true,
    };
  } catch (error) {
    console.warn('Using verified initial facilities:', error);
    return { data: SEED_FACILITIES, fromFirestore: false };
  }
}

export async function fetchApprovedTestimonials(): Promise<TestimonialRecord[]> {
  try {
    const q = query(collection(db, 'testimonials'), where('approved', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TestimonialRecord);
  } catch (error) {
    console.warn('Testimonials unavailable:', error);
    return [];
  }
}

export function subscribeActiveSlotLocks(
  doctorId: string,
  appointmentDate: string,
  onUpdate: (lockedSlots: string[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'appointmentLocks';
  const q = query(
    collection(db, path),
    where('status', '==', 'active'),
    where('doctorId', '==', doctorId),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const slots = snap.docs
        .map((d) => d.data())
        .filter((data) => data.appointmentDate === appointmentDate)
        .map((data) => String(data.timeSlot || ''));
      onUpdate(slots);
    },
    (error) => {
      console.warn('Slot lock listener error:', error);
      if (onError) onError(error);
    }
  );
}

// ---------- User Profile ----------
export async function syncUserProfile(uid: string, fullName: string, email: string, preferredLanguage: 'en' | 'te') {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid,
        fullName: fullName.slice(0, 120) || 'Patient',
        email: email.slice(0, 160),
        preferredLanguage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Atomic Appointment Creation ----------
export interface CreateAppointmentInput {
  patientName: string;
  patientAge: number;
  patientGender: PatientGender;
  patientPhone: string;
  patientEmail: string;
  reason: string;
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  appointmentDate: string;
  timeSlot: string;
  appointmentType: AppointmentType;
}

export async function createAtomicAppointment(input: CreateAppointmentInput): Promise<AppointmentRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication is required before confirming an appointment.');
  }
  const lockId = buildSlotLockId(input.doctorId, input.appointmentDate, input.timeSlot);
  const bookingId = generateBookingId();
  const appointmentId = `apt_${bookingId.replace(/[^A-Z0-9]/g, '')}_${Date.now().toString(36)}`;
  const aptRef = doc(db, 'appointments', appointmentId);
  const lockRef = doc(db, 'appointmentLocks', lockId);

  try {
    await runTransaction(db, async (tx) => {
      const lockSnap = await tx.get(lockRef);
      if (lockSnap.exists() && lockSnap.data().status === 'active') {
        throw new Error('SLOT_ALREADY_TAKEN');
      }

      const appointmentPayload: Record<string, unknown> = {
        id: appointmentId,
        bookingId,
        lockId,
        ownerUid: uid,
        patientName: input.patientName.trim().slice(0, 120),
        patientAge: Number(input.patientAge),
        patientGender: input.patientGender,
        patientPhone: input.patientPhone.trim().slice(0, 20),
        patientEmail: input.patientEmail.trim().slice(0, 160),
        reason: input.reason.trim().slice(0, 500),
        departmentId: input.departmentId.slice(0, 80),
        departmentName: input.departmentName.slice(0, 120),
        doctorId: input.doctorId.slice(0, 80),
        doctorName: input.doctorName.slice(0, 120),
        appointmentDate: input.appointmentDate,
        timeSlot: input.timeSlot.slice(0, 20),
        appointmentType: input.appointmentType,
        status: 'Pending',
        rescheduleRequested: false,
        rescheduleNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      tx.set(aptRef, appointmentPayload);

      if (lockSnap.exists() && lockSnap.data().status === 'released') {
        tx.update(lockRef, {
          appointmentId,
          status: 'active',
        });
      } else {
        tx.set(lockRef, {
          lockId,
          doctorId: input.doctorId.slice(0, 80),
          appointmentDate: input.appointmentDate,
          timeSlot: input.timeSlot.slice(0, 20),
          appointmentId,
          status: 'active',
          createdAt: serverTimestamp(),
        });
      }
    });

    return {
      id: appointmentId,
      bookingId,
      lockId,
      ownerUid: uid,
      ...input,
      status: 'Pending',
      rescheduleRequested: false,
      rescheduleNote: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'SLOT_ALREADY_TAKEN') {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `appointments/${appointmentId}`);
  }
}

// ---------- Patient Portal ----------
export function subscribePatientAppointments(
  uid: string,
  onUpdate: (items: AppointmentRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = 'appointments';
  const q = query(collection(db, path), where('ownerUid', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as AppointmentRecord)
        .sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate));
      onUpdate(items);
    },
    (error) => {
      console.error('Patient appointments listener error:', error);
      onError(error);
    }
  );
}

export async function requestAppointmentReschedule(appointmentId: string, note: string) {
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      rescheduleRequested: true,
      rescheduleNote: note.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelAppointmentByPatient(appointment: AppointmentRecord) {
  const path = `appointments/${appointment.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'appointments', appointment.id), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'appointmentLocks', appointment.lockId), {
      status: 'released',
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePatientContact(appointmentId: string, phone: string, email: string) {
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      patientPhone: phone.trim().slice(0, 20),
      patientEmail: email.trim().slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Contact Inquiries ----------
export async function submitContactInquiry(data: {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('AUTH_REQUIRED');
  const id = `inq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `inquiries/${id}`;
  try {
    await setDoc(doc(db, 'inquiries', id), {
      id,
      ownerUid: uid,
      name: data.name.trim().slice(0, 120),
      phone: data.phone.trim().slice(0, 20),
      email: data.email.trim().slice(0, 160),
      subject: data.subject.trim().slice(0, 160),
      message: data.message.trim().slice(0, 1200),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Admin Audit, Live Sync & CRUD ----------
export async function logAdminAction(
  action: string,
  targetCollection: string,
  targetId: string,
  summary: string
) {
  const user = auth.currentUser;
  if (!user) return;
  const id = `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      actorUid: user.uid,
      actorEmail: (user.email || 'admin').slice(0, 160),
      action: action.slice(0, 120),
      targetCollection: targetCollection.slice(0, 60),
      targetId: targetId.slice(0, 120),
      summary: summary.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write failed:', error);
  }
}

export async function checkIsAdminRecord(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() && snap.data().active === true;
  } catch {
    return false;
  }
}

export async function fetchFirebaseCollectionCounts(): Promise<FirestoreCollectionCounts> {
  const [
    deptCount,
    docCount,
    facCount,
    cfgSnap,
    aptCount,
    testmCount,
    inqCount,
    auditCount,
  ] = await Promise.all([
    getCountFromServer(collection(db, 'departments')),
    getCountFromServer(collection(db, 'doctors')),
    getCountFromServer(collection(db, 'facilities')),
    getDoc(doc(db, 'hospitalConfig', 'main')),
    getCountFromServer(collection(db, 'appointments')),
    getCountFromServer(collection(db, 'testimonials')),
    getCountFromServer(collection(db, 'inquiries')),
    getCountFromServer(collection(db, 'auditLogs')),
  ]);
  return {
    departments: deptCount.data().count,
    doctors: docCount.data().count,
    facilities: facCount.data().count,
    hospitalConfigExists: cfgSnap.exists(),
    appointments: aptCount.data().count,
    testimonials: testmCount.data().count,
    inquiries: inqCount.data().count,
    auditLogs: auditCount.data().count,
  };
}

export async function seedInitialHospitalData() {
  const batch = writeBatch(db);
  batch.set(doc(db, 'hospitalConfig', 'main'), {
    ...SEED_HOSPITAL_CONFIG,
    updatedAt: serverTimestamp(),
  });
  for (const dept of SEED_DEPARTMENTS) {
    batch.set(doc(db, 'departments', dept.id), { ...dept, updatedAt: serverTimestamp() });
  }
  for (const doctor of SEED_DOCTORS) {
    batch.set(doc(db, 'doctors', doctor.id), { ...doctor, updatedAt: serverTimestamp() });
  }
  for (const fac of SEED_FACILITIES) {
    batch.set(doc(db, 'facilities', fac.id), { ...fac, updatedAt: serverTimestamp() });
  }
  try {
    await batch.commit();
    await logAdminAction(
      'SEED_INITIAL_DATA',
      'hospitalConfig',
      'main',
      'Seeded verified hospital config, 9 departments, 4 doctors, and 8 facilities into Firestore.'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}

export async function fetchAllDepartmentsAdmin(): Promise<DepartmentRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'departments'), limit(60)));
    if (snap.empty) return SEED_DEPARTMENTS;
    return snap.docs.map((d) => d.data() as DepartmentRecord).sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'departments');
  }
}

export async function fetchAllDoctorsAdmin(): Promise<DoctorRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'doctors'), limit(80)));
    if (snap.empty) return SEED_DOCTORS;
    return snap.docs.map((d) => d.data() as DoctorRecord).sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'doctors');
  }
}

export async function fetchAllFacilitiesAdmin(): Promise<FacilityRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'facilities'), limit(60)));
    if (snap.empty) return SEED_FACILITIES;
    return snap.docs.map((d) => d.data() as FacilityRecord).sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'facilities');
  }
}

export function subscribeAdminAppointments(
  onUpdate: (items: AppointmentRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'appointments'), limit(100)),
    (snap) => {
      onUpdate(
        snap.docs
          .map((d) => d.data() as AppointmentRecord)
          .sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate))
      );
    },
    (error) => {
      console.error('Admin appointments listener error:', error);
      onError(error);
    }
  );
}

export function subscribeAdminInquiries(
  onUpdate: (items: InquiryRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'inquiries'), limit(100)),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as InquiryRecord));
    },
    (error) => {
      console.error('Admin inquiries listener error:', error);
      onError(error);
    }
  );
}

export function subscribeAdminAuditLogs(
  onUpdate: (items: AuditLogRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100)),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as AuditLogRecord));
    },
    (error) => {
      console.error('Admin auditLogs listener error:', error);
      onError(error);
    }
  );
}

export async function updateAppointmentStatusAdmin(
  apt: AppointmentRecord,
  newStatus: AppointmentStatus,
  clearReschedule = false
) {
  try {
    const batch = writeBatch(db);
    const updates: Record<string, unknown> = {
      status: newStatus,
      updatedAt: serverTimestamp(),
    };
    if (clearReschedule) {
      updates.rescheduleRequested = false;
      updates.rescheduleNote = '';
    }
    batch.update(doc(db, 'appointments', apt.id), updates);
    if (newStatus === 'Cancelled') {
      batch.update(doc(db, 'appointmentLocks', apt.lockId), { status: 'released' });
    }
    await batch.commit();
    await logAdminAction('APPOINTMENT_STATUS_CHANGE', 'appointments', apt.id, `Changed ${apt.bookingId} status to ${newStatus}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${apt.id}`);
  }
}

export async function saveDoctorAdmin(doctor: DoctorRecord) {
  try {
    const existingSnap = await getCountFromServer(collection(db, 'doctors'));
    const batch = writeBatch(db);
    if (existingSnap.data().count === 0) {
      for (const seedDoc of SEED_DOCTORS) {
        if (seedDoc.id !== doctor.id) {
          batch.set(doc(db, 'doctors', seedDoc.id), { ...seedDoc, updatedAt: serverTimestamp() });
        }
      }
    }
    batch.set(doc(db, 'doctors', doctor.id), { ...doctor, updatedAt: serverTimestamp() });
    await batch.commit();
    await logAdminAction('UPSERT_DOCTOR', 'doctors', doctor.id, `Saved profile for ${doctor.fullName}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `doctors/${doctor.id}`);
  }
}

export async function saveDepartmentAdmin(dept: DepartmentRecord) {
  try {
    const existingSnap = await getCountFromServer(collection(db, 'departments'));
    const batch = writeBatch(db);
    if (existingSnap.data().count === 0) {
      for (const seedDept of SEED_DEPARTMENTS) {
        if (seedDept.id !== dept.id) {
          batch.set(doc(db, 'departments', seedDept.id), { ...seedDept, updatedAt: serverTimestamp() });
        }
      }
    }
    batch.set(doc(db, 'departments', dept.id), { ...dept, updatedAt: serverTimestamp() });
    await batch.commit();
    await logAdminAction('UPSERT_DEPARTMENT', 'departments', dept.id, `Saved department ${dept.nameEn}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `departments/${dept.id}`);
  }
}

export async function saveFacilityAdmin(fac: FacilityRecord) {
  try {
    const existingSnap = await getCountFromServer(collection(db, 'facilities'));
    const batch = writeBatch(db);
    if (existingSnap.data().count === 0) {
      for (const seedFac of SEED_FACILITIES) {
        if (seedFac.id !== fac.id) {
          batch.set(doc(db, 'facilities', seedFac.id), { ...seedFac, updatedAt: serverTimestamp() });
        }
      }
    }
    batch.set(doc(db, 'facilities', fac.id), { ...fac, updatedAt: serverTimestamp() });
    await batch.commit();
    await logAdminAction('UPSERT_FACILITY', 'facilities', fac.id, `Saved facility ${fac.titleEn}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `facilities/${fac.id}`);
  }
}

export async function saveHospitalConfigAdmin(config: HospitalConfigRecord) {
  try {
    await setDoc(doc(db, 'hospitalConfig', 'main'), {
      ...config,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('UPDATE_CMS_CONFIG', 'hospitalConfig', 'main', 'Updated hospital profile and bilingual CMS settings.');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'hospitalConfig/main');
  }
}

export async function fetchAllTestimonialsAdmin(): Promise<TestimonialRecord[]> {
  try {
    const q = query(collection(db, 'testimonials'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TestimonialRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testimonials');
  }
}

export async function saveTestimonialAdmin(item: TestimonialRecord) {
  try {
    await setDoc(doc(db, 'testimonials', item.id), {
      ...item,
      createdAt: serverTimestamp(),
    });
    await logAdminAction('UPSERT_TESTIMONIAL', 'testimonials', item.id, `${item.approved ? 'Approved' : 'Drafted'} testimonial from ${item.patientDisplayName}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `testimonials/${item.id}`);
  }
}

export async function updateInquiryStatusAdmin(id: string, status: 'new' | 'reviewed' | 'resolved') {
  try {
    await updateDoc(doc(db, 'inquiries', id), { status });
    await logAdminAction('UPDATE_INQUIRY_STATUS', 'inquiries', id, `Marked inquiry ${id} as ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
  }
}
