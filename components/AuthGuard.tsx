'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isAuthenticated && !token) {
      router.push('/login');
    }
  }, [mounted, isAuthenticated, token, router]);

  if (!mounted) {
    return null;
  }

  if (!isAuthenticated && !token) {
    return null;
  }

  return <>{children}</>;
}

