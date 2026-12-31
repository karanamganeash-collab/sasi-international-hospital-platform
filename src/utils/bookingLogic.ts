import { z } from 'zod';

export const BOOKING_ID_REGEX = /^SIH-\d{4}-[A-Z0-9]{6}$/;
export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const APPOINTMENT_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_TYPES = ['In-Person', 'Follow-up'] as const;
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];

export const PATIENT_GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'] as const;
export type PatientGender = (typeof PATIENT_GENDERS)[number];

export const PENDING_VERIFICATION_TEXT = '[Pending Verification — Editable in Admin]';

export const patientDetailsSchema = z.object({
  patientName: z.string().trim().min(2, 'Full name is required').max(120, 'Name must be under 120 characters'),
  patientAge: z
    .number({ error: 'Enter a valid age' })
    .int('Age must be a whole number')
    .min(0, 'Age must be between 0 and 125')
    .max(125, 'Age must be between 0 and 125'),
  patientGender: z.enum(PATIENT_GENDERS),
  patientPhone: z
    .string()
    .trim()
    .min(8, 'Enter a valid mobile number')
    .max(20, 'Phone number is too long')
    .regex(/^[+\d\s\-()]{8,20}$/, 'Enter a valid phone number'),
  patientEmail: z
    .string()
    .trim()
    .max(160, 'Email must be under 160 characters')
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email address'),
  appointmentType: z.enum(APPOINTMENT_TYPES),
  reason: z.string().trim().max(500, 'Reason must be under 500 characters'),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  phone: z
    .string()
    .trim()
    .min(8, 'Enter a valid phone number')
    .max(20)
    .regex(/^[+\d\s\-()]{8,20}$/, 'Enter a valid phone number'),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email address'),
  subject: z.string().trim().min(2, 'Subject is required').max(160),
  message: z.string().trim().min(5, 'Please share a brief message').max(1200),
});

export function generateBookingId(year?: number, seedRandom?: () => number): string {
  const istYear = year ?? getISTYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = seedRandom ?? (() => Math.random());
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(rand() * alphabet.length) % alphabet.length;
    code += alphabet[idx];
  }
  return `SIH-${istYear}-${code}`;
}

export function buildSlotLockId(doctorId: string, appointmentDate: string, timeSlot: string): string {
  const cleanDoc = doctorId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
  const cleanDate = appointmentDate.replace(/[^0-9-]/g, '');
  const cleanSlot = timeSlot.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `${cleanDoc}_${cleanDate}_${cleanSlot}`;
}

export function getISTDateString(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function getISTYear(date: Date = new Date()): number {
  return Number(getISTDateString(date).slice(0, 4));
}

export function getISTWeekday(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcMidday = new Date(Date.UTC(year, (month || 1) - 1, day || 1, 6, 30, 0));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
  }).format(utcMidday);
}

export function isDateBookable(dateStr: string, todayIST: string = getISTDateString()): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  return dateStr >= todayIST;
}

export function isDoctorAvailableOnDate(availableWeekdays: string[], dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  if (availableWeekdays.length === 0) return false;
  const weekday = getISTWeekday(dateStr);
  return availableWeekdays.some((d) => d.toLowerCase() === weekday.toLowerCase());
}

export function getAvailableSlots(
  configuredSlots: string[],
  activeLockSlots: string[]
): { slot: string; available: boolean }[] {
  const taken = new Set(activeLockSlots.map((s) => s.trim().toUpperCase()));
  return configuredSlots.map((slot) => ({
    slot,
    available: !taken.has(slot.trim().toUpperCase()),
  }));
}

export function getUpcomingDates(days: number = 14, startDateStr: string = getISTDateString()): string[] {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const results: string[] = [];
  for (let i = 0; i < days; i += 1) {
    const dt = new Date(Date.UTC(y, m - 1, d + i, 6, 30, 0));
    results.push(getISTDateString(dt));
  }
  return results;
}

export function isTerminalAppointmentStatus(status: AppointmentStatus): boolean {
  return status === 'Completed' || status === 'Cancelled';
}

export function filterDoctors<
  T extends { fullName: string; specialization: string; designation: string; departmentId: string; active: boolean }
>(doctors: T[], query: string, departmentId: string): T[] {
  const q = query.trim().toLowerCase();
  return doctors.filter((doc) => {
    if (!doc.active) return false;
    if (departmentId && departmentId !== 'all' && doc.departmentId !== departmentId) return false;
    if (!q) return true;
    return (
      doc.fullName.toLowerCase().includes(q) ||
      doc.specialization.toLowerCase().includes(q) ||
      doc.designation.toLowerCase().includes(q)
    );
  });
}

export function formatShortDate(dateStr: string, lang: 'en' | 'te' = 'en'): string {
  if (!DATE_REGEX.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day, 6, 30, 0));
  return new Intl.DateTimeFormat(lang === 'te' ? 'te-IN' : 'en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function summarizeAppointments<T extends { status: AppointmentStatus; appointmentDate: string }>(
  appointments: T[],
  todayIST: string = getISTDateString()
) {
  return {
    total: appointments.length,
    today: appointments.filter((a) => a.appointmentDate === todayIST).length,
    pending: appointments.filter((a) => a.status === 'Pending').length,
    confirmed: appointments.filter((a) => a.status === 'Confirmed').length,
    completed: appointments.filter((a) => a.status === 'Completed').length,
    cancelled: appointments.filter((a) => a.status === 'Cancelled').length,
  };
}
