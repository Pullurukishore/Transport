'use client';
import Link from 'next/link';
import { Truck, ArrowRight, Layers, ShieldCheck, BarChart3, Zap, Route, Package } from 'lucide-react';

export default function Home() {
  return (
    <div style={{ minHeight: '100vh', background: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px', textAlign: 'center' }}>
      <div>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '36px' }}>
          <div style={{ width: '52px', height: '52px', background: '#f97316', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Truck size={26} color="white" />
          </div>
          <h1 style={{ fontSize: '36px', fontWeight: 700, color: '#111' }}>Trans<span style={{ color: '#3b82f6' }}>Port</span></h1>
        </div>

        {/* Headline */}
        <h2 style={{ fontSize: '44px', fontWeight: 700, letterSpacing: '-1.5px', lineHeight: 1.15, maxWidth: '600px', margin: '0 auto 16px', color: '#111' }}>
          Transport Consolidation System
        </h2>
        <p style={{ fontSize: '16px', color: '#888', maxWidth: '480px', margin: '0 auto 40px', lineHeight: 1.7 }}>
          Centralize dispatch requests, consolidate intelligently, and optimize every trip with warehouse approval control.
        </p>

        {/* CTA */}
        <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#3b82f6', color: 'white', padding: '14px 32px', borderRadius: '10px', fontSize: '15px', fontWeight: 600, textDecoration: 'none' }}>
          Open Dashboard <ArrowRight size={18} />
        </Link>

        {/* Feature pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center', marginTop: '48px', maxWidth: '580px', margin: '48px auto 0' }}>
          {[
            { icon: Layers, label: 'Smart Consolidation' },
            { icon: ShieldCheck, label: 'Approval Workflow' },
            { icon: BarChart3, label: 'Cost Reports' },
            { icon: Zap, label: 'Real-time Tracking' },
            { icon: Route, label: 'Route Planning' },
            { icon: Package, label: 'Load Optimization' },
          ].map(f => (
            <div key={f.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: '#f7f7f8', border: '1px solid #e5e5e5', borderRadius: '20px', fontSize: '12px', color: '#555', fontWeight: 500 }}>
              <f.icon size={14} style={{ color: '#888' }} />
              {f.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
