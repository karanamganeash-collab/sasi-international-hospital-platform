import test from 'node:test';
import assert from 'node:assert/strict';
import { getFirebaseErrorMessage, isRecordFromAdminSeed } from './firebaseHelpers';

test('getFirebaseErrorMessage maps popup blocked and unauthorized domain errors clearly', () => {
  assert.match(getFirebaseErrorMessage({ code: 'auth/popup-blocked' }, 'fallback'), /popup was blocked/i);
  assert.match(getFirebaseErrorMessage({ code: 'auth/unauthorized-domain' }, 'fallback'), /Authorized domains/i);
  assert.match(getFirebaseErrorMessage({ code: 'auth/popup-closed-by-user' }, 'fallback'), /cancelled/i);
});

test('getFirebaseErrorMessage maps Firestore quota, slot conflict, and permission errors', () => {
  assert.match(getFirebaseErrorMessage(new Error('SLOT_ALREADY_TAKEN'), 'fallback'), /just booked/i);
  assert.match(getFirebaseErrorMessage(new Error('Quota exceeded.'), 'fallback'), /daily quota/i);
  assert.match(getFirebaseErrorMessage(new Error('Missing or insufficient permissions'), 'fallback'), /permission denied/i);
  assert.equal(getFirebaseErrorMessage(new Error('unknown error'), 'Custom fallback'), 'Custom fallback');
});

test('isRecordFromAdminSeed reports exact seed completeness', () => {
  const seed = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.deepEqual(isRecordFromAdminSeed([], seed), {
    seededCount: 0,
    totalSeedCount: 3,
    isFullySeeded: false,
  });
  assert.deepEqual(isRecordFromAdminSeed([{ id: 'a' }], seed), {
    seededCount: 1,
    totalSeedCount: 3,
    isFullySeeded: false,
  });
  assert.deepEqual(isRecordFromAdminSeed([{ id: 'a' }, { id: 'b' }, { id: 'c' }], seed), {
    seededCount: 3,
    totalSeedCount: 3,
    isFullySeeded: true,
  });
});
