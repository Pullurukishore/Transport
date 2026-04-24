'use client';
import React, { useState } from 'react';
import { useTransport } from '../store/TransportContext';
import { useRouter } from 'next/navigation';
import { Truck, Lock, Mail, ArrowRight, ShieldCheck, Zap, BarChart3, Users } from 'lucide-react';
import { useToast } from '../components/Toast';

export default function LoginPage() {
  const { login } = useTransport();
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [focusedInput, setFocusedInput] = useState<'email'|'password'|null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Email and password required');
      return;
    }
    setLoading(true);
    try {
      await login({ email, password });
      toast.success('Authentication secure. Entering terminal.');
      router.push('/dashboard');
    } catch (err) {
      toast.error('Access Denied: Invalid credentials');
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-body)', position: 'relative', overflow: 'hidden', fontFamily: 'var(--font-inter)' }}>
      
      {/* Immersive Background Lighting */}
      <div style={{ position: 'absolute', top: '10%', left: '15%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 60%)', filter: 'blur(80px)', pointerEvents: 'none', animation: 'pulse-slow 8s infinite alternate' }} />
      <div style={{ position: 'absolute', bottom: '10%', right: '15%', width: '35vw', height: '35vw', background: 'radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 60%)', filter: 'blur(80px)', pointerEvents: 'none', animation: 'pulse-slow 10s infinite alternate-reverse' }} />

      {/* Main Split Container */}
      <div className="slide-up main-split" style={{ display: 'flex', width: '100vw', minHeight: '100vh', background: 'var(--bg-primary)', overflow: 'hidden' }}>
        
        {/* Left Panel: Brand & Value Prop */}
        <div style={{ flex: 1, padding: '80px', display: 'flex', flexDirection: 'column', position: 'relative', background: 'url("https://images.unsplash.com/photo-1586528116311-ad8ed7c1590f?auto=format&fit=crop&w=2000&q=80") center/cover no-repeat' }}>
          
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(15,23,42,0.5) 100%)' }}></div>
          
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '12px', marginBottom: 'auto' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 16px rgba(59,130,246,0.3)' }}>
              <Truck size={24} color="white" />
            </div>
            <span style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.5px', color: '#ffffff' }}>TransPort<span style={{ color: '#3b82f6' }}>.</span></span>
          </div>

          <div style={{ position: 'relative', zIndex: 1, marginTop: '40px', marginBottom: '40px' }}>
            <h1 style={{ fontSize: '48px', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-1px', color: '#ffffff', marginBottom: '24px' }}>
              The central nervous system for your <br />
              <span style={{ background: 'linear-gradient(135deg, #60a5fa 0%, #c084fc 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Logistics Network.</span>
            </h1>
            <p style={{ fontSize: '18px', lineHeight: 1.6, color: 'rgba(255,255,255,0.7)', maxWidth: '440px' }}>
              Consolidate requests, optimize shipping lanes, and gain absolute clarity over physical supply chain operations.
            </p>
          </div>

          <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '24px', marginTop: 'auto' }}>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#93c5fd', backdropFilter: 'blur(10px)' }}><Zap size={18} /></div>
              <div>
                <div style={{ fontWeight: 600, color: '#ffffff', fontSize: '15px' }}>Intelligent Dispatching</div>
                <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)' }}>Automated vehicle assignment algorithms</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#86efac', backdropFilter: 'blur(10px)' }}><BarChart3 size={18} /></div>
              <div>
                <div style={{ fontWeight: 600, color: '#ffffff', fontSize: '15px' }}>Real-time Execution Tracking</div>
                <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)' }}>Monitor delivery milestones & SLA penalties</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Auth Engine */}
        <div style={{ width: '560px', padding: '80px', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: 'var(--bg-primary)', position: 'relative', borderLeft: '1px solid var(--border)' }}>
          
          <div style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '28px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', letterSpacing: '-0.5px' }}>Authorize Access</h2>
            <p style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>Welcome back. Please authenticate to continue.</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Dynamic Email Field */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: focusedInput === 'email' ? 'var(--accent-blue)' : 'var(--text-secondary)', marginBottom: '8px', transition: 'color 0.2s', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Corporate Email
              </label>
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Mail size={18} color={focusedInput === 'email' ? '#3b82f6' : 'var(--text-muted)'} style={{ transition: 'color 0.2s' }} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onFocus={() => setFocusedInput('email')}
                  onBlur={() => setFocusedInput(null)}
                  placeholder="name@company.com"
                  style={{ width: '100%', padding: '16px 16px 16px 48px', background: 'var(--bg-tertiary)', border: '1px solid', borderColor: focusedInput === 'email' ? '#3b82f6' : 'var(--border)', borderRadius: '14px', fontSize: '15px', color: 'var(--text-primary)', outline: 'none', transition: 'all 0.2s', boxShadow: focusedInput === 'email' ? '0 0 0 4px rgba(59,130,246,0.1)' : 'none' }}
                  required
                />
              </div>
            </div>

            {/* Dynamic Password Field */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: focusedInput === 'password' ? 'var(--accent-purple)' : 'var(--text-secondary)', marginBottom: '8px', transition: 'color 0.2s', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Access Key
              </label>
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Lock size={18} color={focusedInput === 'password' ? '#a855f7' : 'var(--text-muted)'} style={{ transition: 'color 0.2s' }} />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={() => setFocusedInput('password')}
                  onBlur={() => setFocusedInput(null)}
                  placeholder="••••••••••••"
                  style={{ width: '100%', padding: '16px 16px 16px 48px', background: 'var(--bg-tertiary)', border: '1px solid', borderColor: focusedInput === 'password' ? '#a855f7' : 'var(--border)', borderRadius: '14px', fontSize: '15px', color: 'var(--text-primary)', outline: 'none', transition: 'all 0.2s', boxShadow: focusedInput === 'password' ? '0 0 0 4px rgba(168,85,247,0.1)' : 'none' }}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="premium-btn"
              style={{ marginTop: '12px', background: 'linear-gradient(135deg, #111827 0%, #1f2937 100%)', color: 'white', padding: '18px', border: 'none', borderRadius: '14px', fontSize: '15px', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', transition: 'transform 0.2s, box-shadow 0.2s', WebkitFontSmoothing: 'antialiased' }}
            >
              {loading ? (
                <>
                  <span style={{ width: '20px', height: '20px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                  Authenticating...
                </>
              ) : (
                <>Establish Secure Session <ArrowRight size={18} /></>
              )}
            </button>
          </form>

          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            <ShieldCheck size={14} style={{ color: 'var(--accent-green)' }} /> AES-256 Transport Encryption Active
          </div>

        </div>

      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse-slow { 
          0% { transform: scale(1); opacity: 0.5; }
          100% { transform: scale(1.1); opacity: 0.8; }
        }
        @media (max-width: 900px) {
          .slide-up { flex-direction: column !important; min-height: auto !important; }
          .slide-up > div:first-child { display: none !important; }
          .slide-up > div:last-child { width: 100% !important; padding: 40px 24px !important; }
        }
      `}</style>
    </div>
  );
}
