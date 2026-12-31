import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOKING_ID_REGEX,
  SAFE_ID_REGEX,
  buildSlotLockId,
  filterDoctors,
  generateBookingId,
  getAvailableSlots,
  getISTWeekday,
  getUpcomingDates,
  isDateBookable,
  isDoctorAvailableOnDate,
  isTerminalAppointmentStatus,
  patientDetailsSchema,
  summarizeAppointments,
} from './bookingLogic';

test('generateBookingId creates valid SIH-YYYY-XXXXXX format', () => {
  const id = generateBookingId(2026, () => 0.25);
  assert.match(id, BOOKING_ID_REGEX);
  assert.equal(id.startsWith('SIH-2026-'), true);
});

test('buildSlotLockId sanitizes doctorId, date, and slot into safe Firestore ID', () => {
  const lockId = buildSlotLockId('dr-sasi-rao', '2026-12-31', '10:30 AM');
  assert.equal(lockId, 'dr-sasi-rao_2026-12-31_1030AM');
  assert.match(lockId, SAFE_ID_REGEX);
});

test('getAvailableSlots marks locked slots unavailable and keeps open slots available', () => {
  const slots = getAvailableSlots(['09:30 AM', '10:00 AM', '10:30 AM'], ['10:00 AM']);
  assert.deepEqual(slots, [
    { slot: '09:30 AM', available: true },
    { slot: '10:00 AM', available: false },
    { slot: '10:30 AM', available: true },
  ]);
});

test('isDateBookable rejects past dates and invalid strings', () => {
  assert.equal(isDateBookable('2026-12-30', '2026-12-31'), false);
  assert.equal(isDateBookable('2026-12-31', '2026-12-31'), true);
  assert.equal(isDateBookable('2027-01-05', '2026-12-31'), true);
  assert.equal(isDateBookable('invalid', '2026-12-31'), false);
});

test('isDoctorAvailableOnDate checks IST weekday accurately', () => {
  assert.equal(getISTWeekday('2026-12-31'), 'Thursday');
  assert.equal(isDoctorAvailableOnDate(['Monday', 'Thursday'], '2026-12-31'), true);
  assert.equal(isDoctorAvailableOnDate(['Monday', 'Wednesday'], '2026-12-31'), false);
});

test('getUpcomingDates returns exact sequence starting on startDate', () => {
  const dates = getUpcomingDates(3, '2026-12-30');
  assert.deepEqual(dates, ['2026-12-30', '2026-12-31', '2027-01-01']);
});

test('isTerminalAppointmentStatus locks Completed and Cancelled only', () => {
  assert.equal(isTerminalAppointmentStatus('Pending'), false);
  assert.equal(isTerminalAppointmentStatus('Confirmed'), false);
  assert.equal(isTerminalAppointmentStatus('Completed'), true);
  assert.equal(isTerminalAppointmentStatus('Cancelled'), true);
});

test('patientDetailsSchema rejects missing fields and bad phone numbers', () => {
  const bad = patientDetailsSchema.safeParse({
    patientName: 'A',
    patientAge: -2,
    patientGender: 'Female',
    patientPhone: '123',
    patientEmail: 'not-an-email',
    appointmentType: 'In-Person',
    reason: '',
  });
  assert.equal(bad.success, false);

  const good = patientDetailsSchema.safeParse({
    patientName: 'Lakshmi Devi',
    patientAge: 42,
    patientGender: 'Female',
    patientPhone: '+91 90594 74225',
    patientEmail: '',
    appointmentType: 'In-Person',
    reason: 'Routine consultation',
  });
  assert.equal(good.success, true);
});

test('filterDoctors filters active records by query and department', () => {
  const list = [
    { fullName: 'Dr. S. Sasi Bhushana Rao Sasapu', specialization: 'General', designation: 'Managing Director', departmentId: '', active: true },
    { fullName: 'Dr. N. V. Sujatha', specialization: 'Paediatrics', designation: 'Consultant', departmentId: 'paediatrics', active: true },
    { fullName: 'Dr. Inactive', specialization: 'Cardiology', designation: 'Consultant', departmentId: 'cardiology', active: false },
  ];
  assert.equal(filterDoctors(list, 'sujatha', 'all').length, 1);
  assert.equal(filterDoctors(list, '', 'paediatrics').length, 1);
  assert.equal(filterDoctors(list, '', 'cardiology').length, 0);
});

test('summarizeAppointments counts each status and today accurately', () => {
  const counts = summarizeAppointments(
    [
      { status: 'Pending', appointmentDate: '2026-12-31' },
      { status: 'Confirmed', appointmentDate: '2026-12-31' },
      { status: 'Completed', appointmentDate: '2026-12-30' },
      { status: 'Cancelled', appointmentDate: '2026-12-29' },
    ],
    '2026-12-31'
  );
  assert.deepEqual(counts, { total: 4, today: 2, pending: 1, confirmed: 1, completed: 1, cancelled: 1 });
});
