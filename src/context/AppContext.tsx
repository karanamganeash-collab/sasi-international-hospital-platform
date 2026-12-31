import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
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
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  checkIsAdminRecord,
  fetchApprovedTestimonials,
  fetchDepartments,
  fetchDoctors,
  fetchFacilities,
  fetchHospitalConfig,
  syncUserProfile,
} from '../lib/firestoreService';
import { Language, TRANSLATIONS } from '../lib/i18n';

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (typeof TRANSLATIONS)['en'] | (typeof TRANSLATIONS)['te'];
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signIn: () => Promise<User | null>;
  logout: () => Promise<void>;
  hospitalConfig: HospitalConfigRecord;
  departments: DepartmentRecord[];
  doctors: DoctorRecord[];
  facilities: FacilityRecord[];
  testimonials: TestimonialRecord[];
  dataLoading: boolean;
  catalogSyncedWithFirestore: boolean;
  refreshPublicData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_STORAGE_KEY = 'sih_preferred_lang';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'te' ? 'te' : 'en';
    } catch {
      return 'en';
    }
  });
  const langRef = useRef<Language>(lang);
  langRef.current = lang;

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hospitalConfig, setHospitalConfig] = useState<HospitalConfigRecord>(SEED_HOSPITAL_CONFIG);
  const [departments, setDepartments] = useState<DepartmentRecord[]>(SEED_DEPARTMENTS);
  const [doctors, setDoctors] = useState<DoctorRecord[]>(SEED_DOCTORS);
  const [facilities, setFacilities] = useState<FacilityRecord[]>(SEED_FACILITIES);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [catalogSyncedWithFirestore, setCatalogSyncedWithFirestore] = useState(false);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    langRef.current = next;
    document.documentElement.lang = next;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const refreshPublicData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [cfg, depts, docs, facs, testms] = await Promise.all([
        fetchHospitalConfig(),
        fetchDepartments(),
        fetchDoctors(),
        fetchFacilities(),
        fetchApprovedTestimonials(),
      ]);
      setHospitalConfig(cfg.data);
      setDepartments(depts.data);
      setDoctors(docs.data);
      setFacilities(facs.data);
      setTestimonials(testms);
      setCatalogSyncedWithFirestore(
        cfg.fromFirestore && depts.fromFirestore && docs.fromFirestore && facs.fromFirestore
      );
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  // Subscribe once so toggling language never re-triggers Firebase Auth state checks or extra Firestore reads.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const isBootstrapped =
          nextUser.emailVerified &&
          nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        if (isBootstrapped) {
          setIsAdmin(true);
        } else if (nextUser.emailVerified) {
          const fromDb = await checkIsAdminRecord(nextUser.uid);
          setIsAdmin(fromDb);
        } else {
          setIsAdmin(false);
        }
        if (nextUser.emailVerified) {
          syncUserProfile(
            nextUser.uid,
            nextUser.displayName || 'Patient',
            nextUser.email || '',
            langRef.current
          ).catch(() => {
            // non-blocking profile sync
          });
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signIn = useCallback(async () => {
    return signInWithGoogle();
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
  }, []);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: TRANSLATIONS[lang],
        user,
        authReady,
        isAdmin,
        signIn,
        logout,
        hospitalConfig,
        departments,
        doctors,
        facilities,
        testimonials,
        dataLoading,
        catalogSyncedWithFirestore,
        refreshPublicData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
