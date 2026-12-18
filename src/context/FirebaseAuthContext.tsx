import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { BLUEPRINT_LIMITS, HEAD_NURSE_ADMIN_EMAIL } from '../constants/indicators';
import { auth, db, googleProvider, handleFirestoreError } from '../lib/firebase';
import { OperationType, UserProfile } from '../types/icu';

interface FirebaseAuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  updateProfileInfo: (displayName: string, position: string) => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

function sanitizeText(input: string, maxLen: number, fallback: string): string {
  const trimmed = input.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadOrBootstrapProfile = useCallback(async (firebaseUser: User) => {
    const emailLower = (firebaseUser.email ?? '').toLowerCase();
    const isBootstrappedAdmin =
      firebaseUser.emailVerified && emailLower === HEAD_NURSE_ADMIN_EMAIL;

    let adminFlag = isBootstrappedAdmin;
    if (!adminFlag) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (adminSnap.exists()) {
          adminFlag = true;
        }
      } catch {
        // Non-admin users without admin doc simply remain standard nurses
      }
    }
    setIsAdmin(adminFlag);

    const userDocPath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const defaultName = sanitizeText(
          firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'พยาบาลแผนก ICU',
          BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
          'พยาบาลแผนก ICU'
        );
        const defaultPosition = adminFlag
          ? 'หัวหน้าพยาบาลแผนกผู้ป่วยวิกฤต'
          : 'พยาบาลวิชาชีพ แผนกผู้ป่วยวิกฤต';
        const defaultDepartment = 'แผนกผู้ป่วยวิกฤต (ICU) รพ.ราชธานีหนองแค';

        const newProfilePayload = {
          uid: firebaseUser.uid,
          displayName: defaultName,
          position: defaultPosition,
          department: defaultDepartment,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfilePayload);
        setProfile({
          uid: firebaseUser.uid,
          displayName: defaultName,
          position: defaultPosition,
          department: defaultDepartment,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userDocPath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        try {
          await loadOrBootstrapProfile(nextUser);
        } catch (err) {
          setAuthError(
            err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลผู้ใช้งานได้'
          );
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadOrBootstrapProfile]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateProfileInfo = useCallback(
    async (displayName: string, position: string) => {
      if (!user) return;
      const cleanName = sanitizeText(displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'พยาบาลแผนก ICU');
      const cleanPosition = sanitizeText(
        position,
        BLUEPRINT_LIMITS.POSITION_MAX,
        'พยาบาลวิชาชีพ แผนกผู้ป่วยวิกฤต'
      );
      const userDocPath = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: cleanName,
          position: cleanPosition,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? { ...prev, displayName: cleanName, position: cleanPosition }
            : {
                uid: user.uid,
                displayName: cleanName,
                position: cleanPosition,
                department: 'แผนกผู้ป่วยวิกฤต (ICU) รพ.ราชธานีหนองแค',
              }
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userDocPath);
      }
    },
    [user]
  );

  return (
    <FirebaseAuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        signingIn,
        authError,
        signInWithGoogle,
        logOut,
        updateProfileInfo,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  }
  return ctx;
}
