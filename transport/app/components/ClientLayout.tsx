'use client';
import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import { TransportProvider } from '../store/TransportContext';
import { ToastProvider } from './Toast';
import AuthWrapper from './AuthWrapper';
import { PanelLeftOpen } from 'lucide-react';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublicPage = pathname === '/' || pathname === '/login';
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const v = window.localStorage.getItem('tp_sidebar_collapsed');
      if (v === '1') setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('tp_sidebar_collapsed', collapsed ? '1' : '0');
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <TransportProvider>
      <AuthWrapper>
        <ToastProvider>
          {isPublicPage ? (
            children
          ) : (
            <div className="app-layout">
              {mobileOpen && <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
              <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
              <button
                type="button"
                className="sidebar-mobile-toggle"
                onClick={() => setMobileOpen(true)}
                aria-label="Open sidebar"
                title="Menu"
              >
                <PanelLeftOpen size={18} />
              </button>
              <main className={`main-content fade-in ${collapsed ? 'sidebar-collapsed' : ''}`}>
                {children}
              </main>
            </div>
          )}
        </ToastProvider>
      </AuthWrapper>
    </TransportProvider>
  );
}
