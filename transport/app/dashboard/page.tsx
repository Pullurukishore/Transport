'use client';
import React, { useEffect, useState } from 'react';
import { useTransport } from '../store/TransportContext';
import Link from 'next/link';
import {
  ClipboardList, Truck, PackageCheck, AlertTriangle, BarChart3,
  TrendingUp, ArrowRight, PlusCircle, Activity, Users, MapPin, ShieldCheck, Brain, ArrowUpRight
} from 'lucide-react';

export default function Dashboard() {
  const { stats, requests, trips, fetchStats, fetchRequests, fetchTrips } = useTransport();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchStats();
    fetchRequests();
    fetchTrips();
  }, [fetchStats, fetchRequests, fetchTrips]);

  if (!mounted) return null; // Avoid hydration mismatch

  const kpis = stats?.kpis;
  const pipeline = stats?.pipeline;

  const statCards = [
    { label: 'New Requests', value: kpis?.requestedCount || 0, icon: ClipboardList, cardBg: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', iconBg: 'rgba(255,255,255,0.2)', color: '#ffffff' },
    { label: 'Accepted', value: kpis?.acceptedCount || 0, icon: PackageCheck, cardBg: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', iconBg: 'rgba(255,255,255,0.2)', color: '#ffffff' },
    { label: 'Active Trips', value: kpis?.inProgressTrips || 0, icon: Truck, cardBg: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', iconBg: 'rgba(255,255,255,0.2)', color: '#ffffff' },
    { label: 'Completed', value: kpis?.completedTrips || 0, icon: ShieldCheck, cardBg: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)', iconBg: 'rgba(255,255,255,0.2)', color: '#ffffff' },
    { label: 'Exceptions', value: kpis?.pendingExceptions || 0, icon: AlertTriangle, cardBg: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', iconBg: 'rgba(255,255,255,0.2)', color: '#ffffff' },
    { label: 'Avg Utilization', value: `${kpis?.avgUtilization || 0}%`, icon: Activity, cardBg: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)', iconBg: 'rgba(255,255,255,0.2)', color: '#ffffff' },
  ];

  const pipelineSteps = [
    { label: 'Requested', count: pipeline?.requested || 0, color: '#3b82f6' },
    { label: 'Accepted', count: pipeline?.accepted || 0, color: '#8b5cf6' },
    { label: 'Consolidated', count: pipeline?.consolidated || 0, color: '#06b6d4' },
    { label: 'Exception', count: pipeline?.exception || 0, color: '#ef4444' },
    { label: 'Approved', count: pipeline?.approved || 0, color: '#f59e0b' },
    { label: 'In Progress', count: pipeline?.inProgress || 0, color: '#f97316' },
    { label: 'Completed', count: pipeline?.completed || 0, color: '#22c55e' },
  ];

  const recentRequests = requests.slice(0, 5);
  const activeTrips = trips.filter(t => t.status !== 'COMPLETED' && t.status !== 'CANCELLED').slice(0, 5);

  const quickActions = [
    { href: '/requests/new', icon: PlusCircle, label: 'Create Request', color: 'var(--accent-blue)', bg: 'rgba(59, 130, 246, 0.1)' },
    { href: '/requests', icon: ClipboardList, label: 'All Requests', color: 'var(--accent-purple)', bg: 'rgba(139, 92, 246, 0.1)' },
    { href: '/pool', icon: Users, label: 'Transport Inbox', color: 'var(--accent-cyan)', bg: 'rgba(6, 182, 212, 0.1)' },
    { href: '/planning', icon: Brain, label: 'Consolidation', color: 'var(--accent-orange)', bg: 'rgba(249, 115, 22, 0.1)' },
    { href: '/approval', icon: ShieldCheck, label: 'Approvals', color: 'var(--accent-green)', bg: 'rgba(34, 197, 94, 0.1)' },
    { href: '/reports', icon: BarChart3, label: 'Metrics', color: 'var(--text-primary)', bg: 'rgba(15, 23, 42, 0.05)' },
  ];

  return (
    <div className="slide-up" style={{ animation: 'fadeInUp 0.6s ease-out forwards', opacity: 0 }}>
      {/* Dynamic Keyframes for Inline Use */}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseGlow {
          0% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4); }
          70% { box-shadow: 0 0 0 6px rgba(59, 130, 246, 0); }
          100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
        }
        .hover-card-transform { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .hover-card-transform:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); border-color: rgba(59,130,246,0.3); }
        .stat-card-modern {
          position: relative; overflow: hidden; background: var(--bg-card);
          border: 1px solid var(--border); border-radius: var(--radius-xl);
          padding: 24px; transition: all 0.3s ease;
          box-shadow: 0 2px 10px rgba(0,0,0,0.02);
        }
        .stat-card-modern:hover {
          transform: translateY(-5px); box-shadow: 0 10px 25px rgba(0,0,0,0.05);
          border-color: var(--border-medium);
        }
        .pipeline-track {
          display: flex; align-items: center; justify-content: space-between;
          background: var(--bg-card); padding: 24px 32px; border-radius: var(--radius-xl);
          border: 1px solid var(--border); position: relative; overflow-x: auto;
          box-shadow: 0 2px 10px rgba(0,0,0,0.02);
        }
        .pipeline-node {
          display: flex; flex-direction: column; align-items: center; position: relative; z-index: 2; min-width: 100px;
        }
        .pipeline-circle {
          width: 48px; height: 48px; border-radius: 50%; background: var(--bg-primary);
          display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700;
          border: 3px solid var(--bg-card); box-shadow: 0 4px 10px rgba(0,0,0,0.08); transition: transform 0.3s ease;
        }
        .pipeline-node:hover .pipeline-circle { transform: scale(1.1); }
        .pipeline-line {
          position: absolute; top: 48px; left: 50px; right: 50px; height: 3px;
          background: linear-gradient(90deg, var(--border-medium) 0%, var(--border-light) 100%); z-index: 1;
        }
        .premium-btn {
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          color: white !important; font-weight: 600; text-shadow: 0 1px 2px rgba(0,0,0,0.1);
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3); border: none;
        }
        .premium-btn:hover {
          box-shadow: 0 6px 16px rgba(59, 130, 246, 0.4); transform: translateY(-1px);
        }
        .table-row-hover { transition: background 0.2s ease; }
        .table-row-hover:hover { background: var(--bg-card-hover); }
        @media (max-width: 1024px) {
           .grid-layout-auto { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Header */}
      <div className="page-header" style={{ alignItems: 'center', background: 'linear-gradient(to right, rgba(59,130,246,0.05), transparent)', padding: '24px', borderRadius: '16px', border: '1px solid rgba(59,130,246,0.1)' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '28px', margin: 0 }}>
            Overview <span style={{ fontSize: '12px', padding: '4px 10px', background: 'rgba(34,197,94,0.1)', color: '#16a34a', borderRadius: '20px', fontWeight: 700, letterSpacing: '0.5px' }}>LIVE</span>
          </h1>
          <p style={{ marginTop: '8px', fontSize: '15px', margin: '4px 0 0 0', color: 'var(--text-tertiary)' }}>Transportation command center & consolidated metrics.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link href="/requests/new" className="btn premium-btn" style={{ padding: '12px 24px', borderRadius: '12px', fontSize: '14px', animation: 'pulseGlow 2s infinite' }}>
            <PlusCircle size={18} /> Compose Request
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '16px', marginBottom: '32px' }}>
        {statCards.map((card, i) => (
          <div key={card.label} className="stat-card-modern" style={{ animationDelay: `${i * 0.05}s`, background: card.cardBg, color: card.color, border: 'none', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: card.iconBg, color: card.color }}>
                <card.icon size={22} strokeWidth={2.5} />
              </div>
            </div>
            <div style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '-1px', color: card.color, lineHeight: 1, marginBottom: '6px' }}>
              {card.value}
            </div>
            <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.9)', fontWeight: 500 }}>{card.label}</div>
            
            {/* Decorative background element */}
            <div style={{ position: 'absolute', right: '-10px', bottom: '-10px', opacity: 0.15, transform: 'scale(2.5) rotate(-15deg)', pointerEvents: 'none', color: '#fff' }}>
              <card.icon size={64} />
            </div>
          </div>
        ))}
      </div>

      {/* Workflow Pipeline */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="var(--accent-blue)" /> Active Pipeline Status
          </h3>
        </div>
        
        <div className="pipeline-track">
          {/* Connecting Line */}
          <div className="pipeline-line"></div>
          
          {pipelineSteps.map((step, idx) => (
            <div key={step.label} className="pipeline-node">
              <div className="pipeline-circle" style={{ color: step.count > 0 ? '#fff' : 'var(--text-secondary)', background: step.count > 0 ? step.color : 'var(--bg-tertiary)' }}>
                {step.count}
              </div>
              <div style={{ marginTop: '12px', fontSize: '13px', fontWeight: 600, color: step.count > 0 ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {step.label}
              </div>
              {step.count > 0 && <div style={{ marginTop: '6px', width: '24px', height: '4px', borderRadius: '2px', background: step.color }}></div>}
            </div>
          ))}
        </div>
      </div>

      {/* Two Column: Recent Requests + Active Trips */}
      <div className="grid-layout-auto" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px' }}>
        {/* Recent Requests */}
        <div className="card hover-card-transform" style={{ padding: '0', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card)', borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)', margin: 0 }}>
              <ClipboardList size={18} style={{ color: 'var(--accent-blue)' }} /> Recent Requests
            </h3>
            <Link href="/requests" className="btn btn-ghost btn-sm" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent-blue)', padding: '4px 8px' }}>View All <ArrowRight size={14} /></Link>
          </div>
          <div style={{ flex: 1 }}>
            {recentRequests.length === 0 ? (
              <div style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'center' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <ClipboardList size={28} color="var(--accent-blue)" />
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '15px', fontWeight: 500, margin: 0 }}>No requests active across the network.</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px', margin: '4px 0 0 0' }}>New requests will populate here.</p>
              </div>
            ) : (
              recentRequests.map((req, i) => (
                <div key={req.id} className="table-row-hover" style={{ padding: '16px 24px', borderBottom: i !== recentRequests.length - 1 ? '1px solid var(--border-light)' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(15,23,42,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <PackageCheck size={18} color="var(--text-secondary)" />
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {req.requestNumber}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                        {req.vendor?.name} &bull; {req.requestType} &bull; <span style={{ color: 'var(--text-secondary)' }}>{req.weight}T</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <span className={`badge badge-${req.status.toLowerCase().replace('_', '-')}`} style={{ padding: '6px 12px', fontSize: '12px' }}>
                      {req.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Active Trips */}
        <div className="card hover-card-transform" style={{ padding: '0', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card)', borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)', margin: 0 }}>
              <Truck size={18} style={{ color: 'var(--accent-purple)' }} /> Fleet in Motion
            </h3>
            <Link href="/planning" className="btn btn-ghost btn-sm" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent-purple)', padding: '4px 8px' }}>Live Map <ArrowUpRight size={14} /></Link>
          </div>
          <div style={{ flex: 1 }}>
            {activeTrips.length === 0 ? (
              <div style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'center' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(139,92,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Truck size={28} color="var(--accent-purple)" />
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '15px', fontWeight: 500, margin: 0 }}>Currently no active trips.</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px', margin: '4px 0 0 0' }}>Consolidate requests to build new trips.</p>
              </div>
            ) : (
              activeTrips.map((trip, i) => (
                <div key={trip.id} className="table-row-hover" style={{ padding: '16px 24px', borderBottom: i !== activeTrips.length - 1 ? '1px solid var(--border-light)' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(139,92,246,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <MapPin size={18} color="var(--accent-purple)" />
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{trip.tripNumber}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {trip.route?.name || 'Local Route'} <span style={{ width: '4px', height: '4px', background: 'var(--border-medium)', borderRadius: '50%' }}></span> {trip.vehicleType?.label}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '70px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px', fontWeight: 600 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Util</span>
                        <span style={{ color: (trip.utilization || 0) > 80 ? 'var(--accent-green)' : 'var(--text-primary)' }}>{trip.utilization || 0}%</span>
                      </div>
                      <div style={{ height: '6px', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${trip.utilization || 0}%`, background: (trip.utilization || 0) > 80 ? 'var(--accent-green)' : 'var(--accent-blue)', borderRadius: '3px', transition: 'width 1s ease-out' }} />
                      </div>
                    </div>
                    <span className={`badge badge-${trip.status.toLowerCase().replace('_', '-')}`} style={{ minWidth: '76px', justifyContent: 'center' }}>{trip.status.replace('_', ' ')}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions Matrix */}
      <div style={{ marginTop: '32px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Brain size={18} color="var(--accent-orange)" /> Command Center Quick Access
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px' }}>
          {quickActions.map((action) => (
            <Link key={action.href} href={action.href} className="card hover-card-transform" style={{ padding: '16px', textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: '16px', border: '1px solid var(--border)', borderRadius: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: action.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <action.icon size={20} style={{ color: action.color }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{action.label}</span>
                <ArrowRight size={16} style={{ color: 'var(--text-muted)' }} />
              </div>
            </Link>
          ))}
        </div>
      </div>
      
      {/* Footer minimal spacer */}
      <div style={{ height: '40px' }}></div>
    </div>
  );
}
