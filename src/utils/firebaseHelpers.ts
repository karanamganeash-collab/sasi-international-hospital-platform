export function getFirebaseErrorMessage(error: unknown, fallback: string): string {
  const raw =
    error && typeof error === 'object' && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : error instanceof Error
      ? error.message
      : String(error ?? '');

  if (raw.includes('auth/popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
  }
  if (raw.includes('auth/popup-closed-by-user') || raw.includes('auth/cancelled-popup-request')) {
    return 'Sign-in was cancelled before finishing. Please try again.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'This domain is not yet authorized in Firebase Authentication. Add it under Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Network error while contacting Firebase Authentication. Check your internet connection and retry.';
  }
  if (raw.includes('SLOT_ALREADY_TAKEN')) {
    return 'That time slot was just booked by another patient. Please choose another available slot.';
  }
  if (raw.includes('Quota exceeded') || raw.includes('resource-exhausted')) {
    return 'Firebase Firestore daily quota has been reached. Quota resets daily at midnight Pacific time.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Firestore permission denied. Verify you are signed in with a verified Google account and authorized role.';
  }
  if (raw.includes('failed-precondition')) {
    return 'Firestore requires an index or configuration update for this query.';
  }
  return fallback;
}

export function isRecordFromAdminSeed(
  remoteDocs: { id: string }[],
  seedDocs: { id: string }[]
): { seededCount: number; totalSeedCount: number; isFullySeeded: boolean } {
  const remoteIds = new Set(remoteDocs.map((d) => d.id));
  const seededCount = seedDocs.filter((s) => remoteIds.has(s.id)).length;
  return {
    seededCount,
    totalSeedCount: seedDocs.length,
    isFullySeeded: seededCount >= seedDocs.length,
  };
}
