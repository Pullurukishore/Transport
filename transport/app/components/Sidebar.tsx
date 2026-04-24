'use client';
import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTransport } from '../store/TransportContext';
import {
  LayoutDashboard,
  ClipboardList,
  Layers,
  Brain,
  ShieldCheck,
  Truck,
  PackageCheck,
  MapPin,
  BarChart3,
  ChevronRight,
  Building2,
  Route,
  CarFront,
  Users,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';

const MASTER_ITEMS = [
  { href: '/masters/users', label: 'User & Roles', icon: Users },
  { href: '/masters/vendors', label: 'Vendors', icon: Building2 },
  { href: '/masters/transporters', label: 'Transporters', icon: Truck },
  { href: '/masters/routes', label: 'Routes', icon: Route },
  { href: '/masters/vehicle-types', label: 'Vehicle Types', icon: Truck },
];

type SidebarItem = { 
  href: string; 
  label: string; 
  icon: React.ComponentType<{ size?: number }>;
  count?: number;
  alert?: boolean;
};

export default function Sidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}) {
  const pathname = usePathname();
  const { stats, fetchStats, currentUser, logout } = useTransport();
  const role = currentUser?.role || 'PURCHASE';

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const pipeline = stats?.pipeline;

  const WORKFLOW_ITEMS: SidebarItem[] = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/requests', label: 'Dispatch Requests', icon: ClipboardList, count: pipeline?.requested || 0 },
    { href: '/pool', label: 'Transport Inbox', icon: Layers, count: pipeline?.accepted || 0 },
    { href: '/planning', label: 'Consolidation', icon: Brain },
    { href: '/approval', label: 'Approvals', icon: ShieldCheck, count: pipeline?.exception || 0, alert: (pipeline?.exception || 0) > 0 },
    { href: '/booking', label: 'Vehicle Assignment', icon: Truck, count: pipeline?.consolidated || 0 },
    { href: '/dispatch', label: 'Dispatch', icon: PackageCheck, count: pipeline?.approved || 0 },
    { href: '/delivery', label: 'Delivery & Close', icon: MapPin, count: pipeline?.inProgress || 0 },
    { href: '/reports', label: 'Reports', icon: BarChart3 },
  ].filter(item => {
    if (role === 'ADMIN') return true;
    if (role === 'PURCHASE') return ['/dashboard', '/requests'].includes(item.href);
    if (role === 'TRANSPORT') return ['/dashboard', '/pool', '/booking', '/dispatch', '/delivery'].includes(item.href);
    if (role === 'WAREHOUSE') return true;
    return false;
  });

  const ACTIVE_MASTER_ITEMS = MASTER_ITEMS.filter(item => {
    if (role === 'ADMIN' || role === 'WAREHOUSE') return true;
    return false;
  });

  const renderLink = (item: SidebarItem) => {
    const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`sidebar-link ${isActive ? 'active' : ''}`}
        title={collapsed ? item.label : undefined}
        aria-label={item.label}
        onClick={() => setMobileOpen(false)}
      >
        <Icon size={18} />
        <span className="sidebar-link-text">{item.label}</span>
        {item.count ? (
          <span className={`sidebar-badge ${item.alert ? 'alert' : ''}`}>
            {item.count}
          </span>
        ) : isActive ? (
          <ChevronRight size={14} className="sidebar-link-arrow" />
        ) : null}
      </Link>
    );
  };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Primary">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Truck size={22} />
        </div>
        <div className="sidebar-logo-content">
          <h1 className="sidebar-logo-text">TransPort</h1>
          <p className="sidebar-logo-sub">Consolidation System</p>
        </div>

        <div className="sidebar-actions">
          <button
            type="button"
            className="sidebar-action-btn"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            type="button"
            className="sidebar-action-btn sidebar-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            title="Close"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">WORKFLOW</div>
        {WORKFLOW_ITEMS.map(renderLink)}

        {ACTIVE_MASTER_ITEMS.length > 0 && (
          <>
            <div className="sidebar-section-label" style={{ marginTop: '16px' }}>MASTER DATA</div>
            {ACTIVE_MASTER_ITEMS.map(renderLink)}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user" style={{ cursor: 'pointer', transition: 'background 0.2s' }} onClick={() => { if(window.confirm('Are you sure you want to log out?')) logout(); }} title="Click to log out">
          <div className="sidebar-avatar">{currentUser?.name?.substring(0, 2).toUpperCase() || 'U'}</div>
          <div className="sidebar-user-meta">
            <div className="sidebar-username">{currentUser?.name || 'User'}</div>
            <div className="sidebar-role">{currentUser?.role || 'Access'}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
