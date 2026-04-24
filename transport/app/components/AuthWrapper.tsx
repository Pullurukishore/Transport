'use client';
import React, { useEffect } from 'react';
import { useTransport } from '../store/TransportContext';
import { useRouter, usePathname } from 'next/navigation';

export default function AuthWrapper({ children }: { children: React.ReactNode }) {
  const { currentUser } = useTransport();
  const router = useRouter();
  const pathname = usePathname();
  const isPublicPage = pathname === '/' || pathname === '/login';

  useEffect(() => {
    if (!currentUser && !isPublicPage) {
      router.push('/login');
    }
  }, [currentUser, isPublicPage, router]);

  useEffect(() => {
    if (currentUser && pathname === '/login') {
      router.push('/dashboard');
    }
  }, [currentUser, pathname, router]);

  if (!currentUser && !isPublicPage) {
    return null;
  }

  return <>{children}</>;
}
