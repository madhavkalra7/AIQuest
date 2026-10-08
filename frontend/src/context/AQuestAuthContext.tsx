import { API_URL } from '../utils/api';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';

interface AuthContextType {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: any;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  isGuest: boolean;
  loginGuest: (username: string, role: string) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAQuestAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAQuestAuth must be used within an AQuestAuthProvider');
  }
  return context;
};

// 1. Clerk Authenticator Loader (Activated when keys exist)
const ClerkAuthLoader = ({ children }: { children: React.ReactNode }) => {
  // IMPORTANT: All hooks must be called unconditionally at the top
  const { isLoaded: isAuthLoaded, isSignedIn, getToken, signOut } = useAuth();
  const { isLoaded: isUserLoaded, user } = useUser();
  const [timeoutActive, setTimeoutActive] = useState(false);
  const [dbSynced, setDbSynced] = useState(false);
  const [adminSession, setAdminSession] = useState<any>(() => {
    try {
      const str = localStorage.getItem('aiquest_admin_session');
      return str ? JSON.parse(str) : null;
    } catch { return null; }
  });

  // If Clerk takes too long (e.g. offline, blocked, or invalid keys), trigger fallback
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isAuthLoaded || !isUserLoaded) {
        console.warn('Clerk auth timeout. Falling back to Guest Mode.');
        setTimeoutActive(true);
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [isAuthLoaded, isUserLoaded]);

  // If a real Clerk user is signed in, clear stale admin session from another account
  useEffect(() => {
    if (isAuthLoaded && isUserLoaded && isSignedIn && user) {
      const adminStr = localStorage.getItem('aiquest_admin_session');
      if (adminStr) {
        try {
          const stored = JSON.parse(adminStr);
          const clerkEmail = user.emailAddresses?.[0]?.emailAddress;
          if (stored.email !== clerkEmail) {
            localStorage.removeItem('aiquest_admin_session');
            setAdminSession(null);
          }
        } catch { localStorage.removeItem('aiquest_admin_session'); }
      }
    }
  }, [isAuthLoaded, isUserLoaded, isSignedIn, user]);

  // Set synced true if fully loaded and not signed in
  useEffect(() => {
    if (isAuthLoaded && isUserLoaded && !isSignedIn) {
      setDbSynced(true);
    }
  }, [isAuthLoaded, isUserLoaded, isSignedIn]);

  // Automatically sync signed-in Clerk user details with local MongoDB database
  useEffect(() => {
    if (isAuthLoaded && isUserLoaded && isSignedIn && user) {
      const syncProfile = async () => {
        try {
          const guestQuests = JSON.parse(localStorage.getItem('aiquest_completed_quests') || '[]');
          const selectedRole = localStorage.getItem('aiquest_user_role') || 'student';
          const selectedAvatar = localStorage.getItem('aiquest_user_avatar') || 'BOT-X11';
          const selectedParentEmail = localStorage.getItem('aiquest_user_parent_email') || '';

          const response = await fetch(`${API_URL}/api/auth/sync`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              clerkId: user.id,
              email: user.emailAddresses[0]?.emailAddress,
              username: user.username || user.firstName || 'AI_Student',
              role: selectedRole,
              avatar: selectedAvatar,
              parentEmail: selectedParentEmail,
              completedQuests: guestQuests
            })
          });
          if (response.ok) {
            setDbSynced(true);
          } else {
            console.error('Clerk profile auto-sync returned non-OK response');
            setDbSynced(true);
          }
        } catch (err) {
          console.error('Failed to auto-sync Clerk profile with MongoDB:', err);
          setDbSynced(true);
        }
      };
      syncProfile();
    }
  }, [isAuthLoaded, isUserLoaded, isSignedIn, user]);

  // Fallback to mock guest profile on timeout
  if (timeoutActive) {
    return <MockAuthLoader>{children}</MockAuthLoader>;
  }

  // Admin session: Only activate when NO real Clerk user is signed in
  // This prevents the admin session from polluting madhavkalra2005@gmail.com's dashboard
  if (adminSession && isAuthLoaded && isUserLoaded && !isSignedIn) {
    const contextValue: AuthContextType = {
      isLoaded: true,
      isSignedIn: true,
      user: {
        id: 'admin_123',
        emailAddresses: [{ emailAddress: adminSession.email }],
        username: 'MADHAVKALRA',
        email: adminSession.email,
        role: 'parent-teacher'
      },
      getToken: async () => adminSession.token,
      signOut: async () => {
        localStorage.removeItem('aiquest_admin_session');
        setAdminSession(null);
        window.location.href = '/';
      },
      isGuest: false,
      loginGuest: () => {}
    };
    return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
  }

  const contextValue: AuthContextType = {
    isLoaded: isAuthLoaded && isUserLoaded && dbSynced,
    isSignedIn: !!isSignedIn,
    user: user || null,
    getToken: async () => {
      try {
        return await getToken();
      } catch {
        return null;
      }
    },
    signOut: async () => {
      setDbSynced(false);
      await signOut();
    },
    isGuest: false,
    loginGuest: () => {}
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

// 2. Mock Authenticator Loader (Active when keys are missing or clerk fails)
const MockAuthLoader = ({ children }: { children: React.ReactNode }) => {
  const [guestUser, setGuestUser] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const cached = localStorage.getItem('aiquest_guest_user');
    if (cached) {
      setGuestUser(JSON.parse(cached));
    }
    setLoaded(true);
  }, []);

  const loginGuest = (username: string, role: string) => {
    const profile = {
      id: 'guest_123',
      emailAddresses: [{ emailAddress: `${username.toLowerCase()}@aiquest.com` }],
      username: username.toUpperCase(),
      role
    };
    setGuestUser(profile);
    localStorage.setItem('aiquest_guest_user', JSON.stringify(profile));
    localStorage.setItem('aiquest_user_role', role);
  };

  const contextValue: AuthContextType = {
    isLoaded: loaded,
    isSignedIn: !!guestUser,
    user: guestUser,
    getToken: async () => 'mock_token',
    signOut: async () => {
      setGuestUser(null);
      localStorage.removeItem('aiquest_guest_user');
    },
    isGuest: true,
    loginGuest
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

// 3. Main Auth Provider Switcher
export const AQuestAuthProvider = ({ children }: { children: React.ReactNode }) => {
  const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';
  
  // Use Clerk if a key is provided and is not a placeholder
  const useClerk = publishableKey && 
                    !publishableKey.includes('your_clerk') && 
                    publishableKey !== 'pk_test_c2VjdXJlLWFyY2FkZS01MS5jbGVyay5hY2NvdW50cy5kZXYk'; // check for default dummy placeholder

  if (useClerk) {
    return <ClerkAuthLoader>{children}</ClerkAuthLoader>;
  } else {
    return <MockAuthLoader>{children}</MockAuthLoader>;
  }
};
