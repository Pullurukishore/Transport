'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { useTransport } from '../../store/TransportContext';
import { useToast } from '../../components/Toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Send, Truck, MapPin, Package, Weight, FileText, AlertCircle, IndianRupee, User, CheckCircle, Info } from 'lucide-react';
import Link from 'next/link';

interface FormErrors {
  vendorId?: string;
  transporterId?: string;
  routeId?: string;
  vehicleTypeId?: string;
  weight?: string;
  userId?: string;
}

export default function NewRequest() {
  const { 
    vendors, transporters, routes, vehicleTypes, users, requests,
    createRequest, updateRequest, loading: masterLoading 
  } = useTransport();
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [estimatedCost, setEstimatedCost] = useState<number | null>(null);

  const [form, setForm] = useState({
    requestType: 'PICKUP',
    vendorId: '',
    transporterId: '',
    routeId: '',
    vehicleTypeId: '',
    weight: '',
    overDimensional: false,
    notes: '',
    userId: '',
  });

  // Populate form if in edit mode
  useEffect(() => {
    if (editId && requests.length > 0) {
      const editReq = requests.find(r => r.id === editId);
      if (editReq) {
        setForm({
          requestType: editReq.requestType,
          vendorId: editReq.vendorId,
          transporterId: editReq.transporterId,
          routeId: editReq.routeId,
          vehicleTypeId: editReq.vehicleTypeId,
          weight: String(editReq.weight),
          overDimensional: editReq.overDimensional,
          notes: editReq.notes || '',
          userId: editReq.userId || '',
        });
      }
    }
  }, [editId, requests]);

  // Set default user (first purchase user) if not editing
  useEffect(() => {
    if (!editId) {
      const purchaseUser = users.find(u => u.role === 'PURCHASE');
      if (purchaseUser && !form.userId) {
        setForm(prev => ({ ...prev, userId: purchaseUser.id }));
      }
    }
  }, [users, form.userId, editId]);

  // Calculate estimated cost when route and vehicle type change
  useEffect(() => {
    if (form.routeId && form.vehicleTypeId) {
      const route = routes.find(r => r.id === form.routeId);
      const vt = vehicleTypes.find(v => v.id === form.vehicleTypeId);
      if (route && vt) {
        let prices: Record<string, number> = {};
        if (route.prices && typeof route.prices === 'object') {
          prices = route.prices;
        } else {
          try {
            prices = JSON.parse(route.priceJson || '{}') as Record<string, number>;
          } catch {
            prices = {};
          }
        }
        const price = prices[vt.label] || 0;
        setEstimatedCost(price);
      }
    } else {
      setEstimatedCost(null);
    }
  }, [form.routeId, form.vehicleTypeId, routes, vehicleTypes]);

  // Get selected vehicle capacity for weight validation
  const selectedVehicleCapacity = useMemo(() => {
    const vt = vehicleTypes.find(v => v.id === form.vehicleTypeId);
    return vt?.capacity || 0;
  }, [vehicleTypes, form.vehicleTypeId]);

  // Get selected route details
  const selectedRoute = useMemo(() => {
    return routes.find(r => r.id === form.routeId);
  }, [routes, form.routeId]);

  const validateField = (field: string, value: string): string | undefined => {
    switch (field) {
      case 'vendorId':
        if (!value) return 'Please select a vendor';
        break;
      case 'transporterId':
        if (!value) return 'Please select a transporter';
        break;
      case 'routeId':
        if (!value) return 'Please select a route';
        break;
      case 'vehicleTypeId':
        if (!value) return 'Please select a vehicle type';
        break;
      case 'weight':
        if (!value) return 'Weight is required';
        const num = parseFloat(value);
        if (isNaN(num) || num <= 0) return 'Weight must be greater than 0';
        if (selectedVehicleCapacity && num > selectedVehicleCapacity) {
          return `Weight exceeds vehicle capacity (${selectedVehicleCapacity}T)`;
        }
        break;
      case 'userId':
        if (!value) return 'Please select a user';
        break;
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {
      vendorId: validateField('vendorId', form.vendorId),
      transporterId: validateField('transporterId', form.transporterId),
      routeId: validateField('routeId', form.routeId),
      vehicleTypeId: validateField('vehicleTypeId', form.vehicleTypeId),
      weight: validateField('weight', form.weight),
      userId: validateField('userId', form.userId),
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const value = form[field as keyof typeof form];
    setErrors(prev => ({ ...prev, [field]: validateField(field, typeof value === 'string' ? value : '') }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the form errors');
      return;
    }
    setLoading(true);
    try {
      if (editId) {
        await updateRequest(editId, {
          ...form,
          weight: parseFloat(form.weight),
        });
        toast.success('Request updated successfully');
      } else {
        await createRequest({
          ...form,
          weight: parseFloat(form.weight),
        });
        toast.success('Request created successfully');
      }
      router.push('/requests');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  const getSelectClass = (field: string) => {
    const hasError = touched[field] && errors[field as keyof FormErrors];
    return `form-select ${hasError ? 'error' : ''}`;
  };

  const getInputClass = (field: string) => {
    const hasError = touched[field] && errors[field as keyof FormErrors];
    return `form-input ${hasError ? 'error' : ''}`;
  };

  // Calculate form completion percentage
  const completionPercentage = useMemo(() => {
    const requiredFields = ['vendorId', 'transporterId', 'routeId', 'vehicleTypeId', 'weight', 'userId'];
    const filledFields = requiredFields.filter(field => form[field as keyof typeof form]);
    return Math.round((filledFields.length / requiredFields.length) * 100);
  }, [form]);

  const canSubmit = completionPercentage === 100 && !loading && !masterLoading;

  return (
    <div className="slide-up">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <Link href="/requests" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '13px', textDecoration: 'none', marginBottom: '8px' }}>
            <ArrowLeft size={14} /> Back to Requests
          </Link>
          <h1>{editId ? 'Edit Shipment Request' : 'New Trip Request'}</h1>
          <p>{editId ? `Refining operational details for dispatch orchestration.` : 'Create a pickup or delivery request for consolidation'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ boxShadow: 'var(--shadow-md)' }}>
          {masterLoading && (
            <div style={{ marginBottom: '20px', padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', color: 'var(--text-muted)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.25)', borderTopColor: 'var(--text-muted)', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} aria-label="Loading master data" />
              Loading vendors, routes, users...
            </div>
          )}

          {/* Progress Indicator */}
          <div style={{ marginBottom: '24px', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Form Completion</span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: completionPercentage === 100 ? 'var(--accent-green)' : 'var(--accent-blue)' }}>{completionPercentage}%</span>
            </div>
            <div style={{ height: '6px', background: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{ 
                height: '100%', 
                width: `${completionPercentage}%`, 
                background: completionPercentage === 100 ? 'var(--accent-green)' : 'var(--accent-blue)',
                transition: 'width 0.3s ease',
              }} />
            </div>
          </div>

          {/* Request Type */}
          <div style={{ marginBottom: '24px' }}>
            <label className="form-label">
              <Package size={12} style={{ display: 'inline', marginRight: '4px' }} />
              Request Type *
            </label>
            <div style={{ display: 'flex', gap: '12px' }}>
              {['PICKUP', 'DELIVERY'].map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, requestType: type }))}
                  className={form.requestType === type ? 'btn btn-primary' : 'btn btn-outline'}
                  style={{ 
                    flex: 1, 
                    padding: '14px 16px',
                    background: form.requestType === type 
                      ? (type === 'PICKUP' ? 'linear-gradient(135deg, #4f8fff 0%, #3b82f6 100%)' : 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)')
                      : undefined,
                    borderColor: form.requestType === type ? 'transparent' : undefined,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    {type === 'PICKUP' ? <Truck size={16} /> : <MapPin size={16} />}
                    {type === 'PICKUP' ? 'Pickup from Vendor' : 'Deliver to Vendor'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2" style={{ gap: '20px' }}>
            {/* Vendor */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                <MapPin size={12} style={{ display: 'inline', marginRight: '4px' }} />
                Vendor *
              </label>
              <select 
                className={getSelectClass('vendorId')} 
                value={form.vendorId} 
                onChange={e => { setForm(prev => ({ ...prev, vendorId: e.target.value })); if (touched.vendorId) setErrors(prev => ({ ...prev, vendorId: validateField('vendorId', e.target.value) })); }}
                onBlur={() => handleBlur('vendorId')}
                aria-label="Vendor"
              >
                <option value="">Select Vendor</option>
                {vendors.map(v => (
                  <option key={v.id} value={v.id}>{v.name}  {v.city}</option>
                ))}
              </select>
              {touched.vendorId && errors.vendorId && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.vendorId}</div>}
            </div>

            {/* Transporter */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                <Truck size={12} style={{ display: 'inline', marginRight: '4px' }} />
                Transporter *
              </label>
              <select 
                className={getSelectClass('transporterId')} 
                value={form.transporterId} 
                onChange={e => { setForm(prev => ({ ...prev, transporterId: e.target.value })); if (touched.transporterId) setErrors(prev => ({ ...prev, transporterId: validateField('transporterId', e.target.value) })); }}
                onBlur={() => handleBlur('transporterId')}
                aria-label="Transporter"
              >
                <option value="">Select Transporter</option>
                {transporters.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              {touched.transporterId && errors.transporterId && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.transporterId}</div>}
            </div>

            {/* Route */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                <MapPin size={12} style={{ display: 'inline', marginRight: '4px' }} />
                Route *
              </label>
              <select 
                className={getSelectClass('routeId')} 
                value={form.routeId} 
                onChange={e => { setForm(prev => ({ ...prev, routeId: e.target.value })); if (touched.routeId) setErrors(prev => ({ ...prev, routeId: validateField('routeId', e.target.value) })); }}
                onBlur={() => handleBlur('routeId')}
                aria-label="Route"
              >
                <option value="">Select Route</option>
                {routes.map(r => (
                  <option key={r.id} value={r.id}>{r.name} ({r.source}  {r.destination})</option>
                ))}
              </select>
              {touched.routeId && errors.routeId && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.routeId}</div>}
              {selectedRoute && (
                <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Info size={12} />
                  {selectedRoute.source}  {selectedRoute.destination}
                </div>
              )}
            </div>

            {/* Vehicle Type */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                <Truck size={12} style={{ display: 'inline', marginRight: '4px' }} />
                Vehicle Type *
              </label>
              <select 
                className={getSelectClass('vehicleTypeId')} 
                value={form.vehicleTypeId} 
                onChange={e => { setForm(prev => ({ ...prev, vehicleTypeId: e.target.value })); if (touched.vehicleTypeId) setErrors(prev => ({ ...prev, vehicleTypeId: validateField('vehicleTypeId', e.target.value) })); }}
                onBlur={() => handleBlur('vehicleTypeId')}
                aria-label="Vehicle type"
              >
                <option value="">Select Vehicle Type</option>
                {vehicleTypes.map(v => (
                  <option key={v.id} value={v.id}>{v.label} ({v.capacity} Ton)</option>
                ))}
              </select>
              {touched.vehicleTypeId && errors.vehicleTypeId && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.vehicleTypeId}</div>}
            </div>

            {/* Weight */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                <Weight size={12} style={{ display: 'inline', marginRight: '4px' }} />
                Weight (Tons) *
              </label>
              <input
                type="number"
                className={getInputClass('weight')}
                placeholder={selectedVehicleCapacity ? `Max: ${selectedVehicleCapacity}T` : 'e.g. 2.5'}
                step="0.1"
                min="0.1"
                max={selectedVehicleCapacity || undefined}
                value={form.weight}
                onChange={e => { setForm(prev => ({ ...prev, weight: e.target.value })); if (touched.weight) setErrors(prev => ({ ...prev, weight: validateField('weight', e.target.value) })); }}
                onBlur={() => handleBlur('weight')}
                inputMode="decimal"
                aria-label="Weight in tons"
              />
              {touched.weight && errors.weight && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.weight}</div>}
              {selectedVehicleCapacity > 0 && !errors.weight && (
                <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Info size={12} />
                  Vehicle capacity: {selectedVehicleCapacity}T
                </div>
              )}
            </div>

            {/* Created By */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <User size={12} style={{ display: 'inline', marginRight: '4px' }} />
                  Created By * 
                </div>
                <span style={{ fontSize: '10px', color: 'var(--accent-blue)', textTransform: 'none', background: 'rgba(59,130,246,0.1)', padding: '2px 6px', borderRadius: '4px' }}>Only Purchase or Warehouse can create</span>
              </label>
              <select 
                className={getSelectClass('userId')} 
                value={form.userId} 
                onChange={e => { setForm(prev => ({ ...prev, userId: e.target.value })); if (touched.userId) setErrors(prev => ({ ...prev, userId: validateField('userId', e.target.value) })); }}
                onBlur={() => handleBlur('userId')}
                aria-label="Created by user"
              >
                <option value="">Select User</option>
                {users.filter(u => u.role === 'PURCHASE' || u.role === 'WAREHOUSE').map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role === 'PURCHASE' ? 'Purchase Person' : 'Warehouse Manager'})</option>
                ))}
              </select>
              {touched.userId && errors.userId && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.userId}</div>}
            </div>
          </div>

          {/* Over-dimensional */}
          <div className="form-group" style={{ marginTop: '20px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px', 
              cursor: 'pointer', 
              fontSize: '14px', 
              color: 'var(--text-secondary)',
              padding: '12px 16px',
              background: form.overDimensional ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-tertiary)',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${form.overDimensional ? 'rgba(245, 158, 11, 0.2)' : 'var(--border)'}`,
              transition: 'all 0.2s ease',
            }}>
              <input
                type="checkbox"
                checked={form.overDimensional}
                onChange={e => setForm(prev => ({ ...prev, overDimensional: e.target.checked }))}
                style={{ width: '18px', height: '18px', accentColor: 'var(--accent-amber)' }}
                aria-label="Over-dimensional load"
              />
              <AlertTriangle size={16} style={{ color: form.overDimensional ? 'var(--accent-amber)' : 'var(--text-muted)' }} />
              <span style={{ fontWeight: 500 }}>Over-Dimensional Load</span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>(special handling required)</span>
            </label>
          </div>

          {/* Notes */}
          <div className="form-group" style={{ marginTop: '20px' }}>
            <label className="form-label">
              <FileText size={12} style={{ display: 'inline', marginRight: '4px' }} />
              Notes / Remarks
            </label>
            <textarea 
              className="form-textarea" 
              placeholder="Special instructions, material details, delivery preferences..." 
              value={form.notes} 
              onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
              style={{ minHeight: '100px' }}
              aria-label="Notes"
            />
          </div>

          {/* Estimated Cost */}
          {estimatedCost !== null && estimatedCost > 0 && (
            <div style={{ 
              padding: '20px', 
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(16, 185, 129, 0.04) 100%)', 
              border: '1px solid rgba(16, 185, 129, 0.2)', 
              borderRadius: 'var(--radius-md)', 
              marginTop: '20px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '12px', color: 'var(--accent-green)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>
                    Estimated Cost
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <IndianRupee size={24} />
                    {estimatedCost.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Based on {selectedRoute?.name || 'selected route'}  selected vehicle type
                  </div>
                </div>
                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle size={28} style={{ color: 'var(--accent-green)' }} />
                </div>
              </div>
            </div>
          )}

          {/* Submit */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '28px', paddingTop: '20px', borderTop: '1px solid var(--border-light)', justifyContent: 'flex-end' }}>
            <Link href="/requests" className="btn btn-outline">Cancel</Link>
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={!canSubmit}
              style={{ minWidth: '160px' }}
            >
              {loading ? (
                <>
                  <span style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                  {editId ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                <>
                  <Send size={16} /> {editId ? 'Update Request' : 'Create Request'}
                </>
              )}
            </button>
          </div>

          {completionPercentage < 100 && (
            <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
              <Info size={12} />
              Complete all required fields to enable “{editId ? 'Update' : 'Create'} Request”.
            </div>
          )}
        </div>
      </form>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function AlertTriangle({ size, style }: { size: number; style?: React.CSSProperties }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
      <line x1="12" x2="12" y1="9" y2="13"/>
      <line x1="12" x2="12.01" y1="17" y2="17"/>
    </svg>
  );
}
