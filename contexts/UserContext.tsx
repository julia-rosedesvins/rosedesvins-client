"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { userService, UserProfile, UserLoginUser } from '@/services/user.service';
import { toast } from 'react-hot-toast';

export type UserLoginResult =
  | { status: 'authenticated' }
  | { status: 'requiresTwoFactor'; challengeId: string }
  | { status: 'failed'; message?: string };

interface UserContextType {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  mustChangePassword: boolean;
  login: (email: string, password: string) => Promise<UserLoginResult>;
  verifyLogin2fa: (challengeId: string, code: string) => Promise<boolean>;
  resendLogin2fa: (challengeId: string) => Promise<string | null>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  updatePasswordChanged: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

interface UserProviderProps {
  children: ReactNode;
}

const toUserProfile = (loginUser: UserLoginUser): UserProfile => ({
  _id: loginUser.id,
  id: loginUser.id,
  firstName: loginUser.firstName,
  lastName: loginUser.lastName,
  email: loginUser.email,
  role: loginUser.role,
  domainName: loginUser.domainName,
  accountStatus: 'approved',
  mustChangePassword: loginUser.mustChangePassword,
});

export const UserProvider = ({ children }: UserProviderProps) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const isAuthenticated = user !== null;
  const mustChangePassword = user?.mustChangePassword || false;

  const login = async (email: string, password: string): Promise<UserLoginResult> => {
    try {
      const response = await userService.login({ email, password });
      const data = response?.data;

      // Prefer challengeId as the 2FA signal so the OTP step shows even if flags differ
      if (data?.challengeId && (data.requiresTwoFactor || !data.user)) {
        return {
          status: 'requiresTwoFactor',
          challengeId: String(data.challengeId),
        };
      }

      if (response.success && data?.user) {
        setUser(toUserProfile(data.user));
        toast.success('Connexion réussie');
        return { status: 'authenticated' };
      }

      const message = response.message || 'Erreur de connexion';
      toast.error(message);
      return { status: 'failed', message };
    } catch (error: any) {
      console.error('Login error:', error);
      const message = error.message || error.response?.data?.message || 'Erreur de connexion';
      toast.error(message);
      return { status: 'failed', message };
    }
  };

  const verifyLogin2fa = async (challengeId: string, code: string): Promise<boolean> => {
    try {
      const response = await userService.verifyLogin2fa({ challengeId, code });
      if (response.success && response.data?.user) {
        setUser(toUserProfile(response.data.user));
        toast.success('Connexion réussie');
        return true;
      }
      toast.error(response.message || 'Code invalide');
      return false;
    } catch (error: any) {
      console.error('Verify 2FA error:', error);
      toast.error(error.message || 'Code invalide');
      return false;
    }
  };

  const resendLogin2fa = async (challengeId: string): Promise<string | null> => {
    try {
      const response = await userService.resendLogin2fa({ challengeId });
      if (response.success && response.data?.challengeId) {
        toast.success('Nouveau code envoyé');
        return response.data.challengeId;
      }
      toast.error(response.message || 'Impossible de renvoyer le code');
      return null;
    } catch (error: any) {
      console.error('Resend 2FA error:', error);
      toast.error(error.message || 'Impossible de renvoyer le code');
      return null;
    }
  };

  const logout = async () => {
    try {
      await userService.logout();
      toast.success('Déconnexion réussie');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Erreur lors de la déconnexion');
    } finally {
      setUser(null);
      router.push('/login');
    }
  };

  const checkAuth = async () => {
    try {
      setIsLoading(true);
      const response = await userService.getProfile();
      if (response.success && response.data) {
        setUser(response.data);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const updatePasswordChanged = async () => {
    await checkAuth();
  };

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated && pathname === '/login') {
        router.push('/dashboard');
      }

      if (!isAuthenticated && pathname.startsWith('/dashboard')) {
        router.push('/login');
      }
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  const value: UserContextType = {
    user,
    isLoading,
    isAuthenticated,
    mustChangePassword,
    login,
    verifyLogin2fa,
    resendLogin2fa,
    logout,
    checkAuth,
    updatePasswordChanged,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};
