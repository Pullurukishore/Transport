'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTransport } from '../store/TransportContext';
import { useToast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, Filter, Check, X, ArrowUpDown, ArrowUp, ArrowDown, Package, Truck, MapPin, Weight, Clock, AlertTriangle, FileText, Eye, Pencil, Trash2, Calendar, User, Info, MoreHorizontal, ArrowRight } from 'lucide-react';

type SortField = 'requestNumber' | 'requestType' | 'vendor' | 'weight' | 'status' | 'createdAt';
type SortDirection = 'asc' | 'desc';

export default function RequestsPage() {
  const { requests, fetchRequests, acceptRequest, rejectRequest, deleteRequest } = useTransport();
  const router = useRouter();
  const toast = useToast();
  const [viewingRequest, setViewingRequest] = useState<any>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; requestId: string; requestNumber: string }>({
    isOpen: false,
    requestId: '',
    requestNumber: '',
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pageLoading, setPageLoading] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const rejectTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  
  // Sorting state
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  
  // Accept confirmation dialog
  const [acceptDialog, setAcceptDialog] = useState<{ isOpen: boolean; requestId: string; requestNumber: string }>({
    isOpen: false,
    requestId: '',
    requestNumber: '',
  });

  useEffect(() => {
    let active = true;
    (async () => {
      setPageLoading(true);
      setPageError(null);
      try {
        await fetchRequests(statusFilter ? { status: statusFilter } : undefined);
      } catch (err) {
        if (!active) return;
        const message = err instanceof Error ? err.message : 'Failed to load requests';
        setPageError(message);
        toast.error(message);
      } finally {
        if (active) setPageLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchRequests, statusFilter, toast]);

  const handleRetry = async () => {
    setPageLoading(true);
    setPageError(null);
    try {
      await fetchRequests(statusFilter ? { status: statusFilter } : undefined);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load requests';
      setPageError(message);
      toast.error(message);
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search), 200);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!rejectingId) return;
    rejectTextareaRef.current?.focus();
  }, [rejectingId]);

  useEffect(() => {
    if (!rejectingId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRejectingId(null);
        setRejectReason('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rejectingId]);

  // Stats calculation
  const stats = useMemo(() => {
    const requested = requests.filter(r => r.status === 'REQUESTED').length;
    const accepted = requests.filter(r => r.status === 'ACCEPTED').length;
    const inProgress = requests.filter(r => r.status === 'IN_PROGRESS' || r.status === 'APPROVED').length;
    const completed = requests.filter(r => r.status === 'COMPLETED').length;
    const totalWeight = requests.reduce((sum, r) => sum + (r.weight || 0), 0);
    
    return {
      total: requests.length,
      requested,
      accepted,
      inProgress,
      completed,
      totalWeight: Math.round(totalWeight * 10) / 10,
    };
  }, [requests]);

  const handleAccept = async () => {
    const { requestId } = acceptDialog;
    setActionLoading(requestId);
    try {
      await acceptRequest(requestId);
      toast.success('Request accepted successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to accept request');
    }
    setActionLoading(null);
    setAcceptDialog({ isOpen: false, requestId: '', requestNumber: '' });
  };

  const confirmAccept = (req: typeof requests[0]) => {
    setAcceptDialog({ isOpen: true, requestId: req.id, requestNumber: req.requestNumber || '' });
  };

  const handleReject = async () => {
    if (!rejectingId || !rejectReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }
    setActionLoading(rejectingId);
    try {
      await rejectRequest(rejectingId, rejectReason);
      setRejectingId(null);
      setRejectReason('');
      toast.success('Request rejected successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject request');
    }
    setActionLoading(null);
  };

  const handleDelete = async () => {
    const { requestId } = deleteDialog;
    setActionLoading(requestId);
    try {
      await deleteRequest(requestId);
      toast.success('Request deleted successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete request');
    }
    setActionLoading(null);
    setDeleteDialog({ isOpen: false, requestId: '', requestNumber: '' });
  };

  // Sorting logic
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown size={12} style={{ opacity: 0.4, marginLeft: '4px' }} />;
    return sortDirection === 'asc' 
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: 'var(--accent-blue)' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: 'var(--accent-blue)' }} />;
  };

  const filteredAndSorted = useMemo(() => {
    let filtered = requests;
    
    // Search filter
    if (debouncedSearch) {
      filtered = requests.filter(r =>
        (r.requestNumber || '').toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (r.vendor?.name || '').toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (r.transporter?.name || '').toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (r.route?.name || '').toLowerCase().includes(debouncedSearch.toLowerCase())
      );
    }
    
    return [...filtered].sort((a, b) => {
      let aVal: string | number = '';
      let bVal: string | number = '';
      
      switch (sortField) {
        case 'requestNumber':
          aVal = a.requestNumber || '';
          bVal = b.requestNumber || '';
          break;
        case 'requestType':
          aVal = a.requestType || '';
          bVal = b.requestType || '';
          break;
        case 'vendor':
          aVal = a.vendor?.name || '';
          bVal = b.vendor?.name || '';
          break;
        case 'weight':
          aVal = a.weight || 0;
          bVal = b.weight || 0;
          return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
        case 'status':
          aVal = a.status || '';
          bVal = b.status || '';
          break;
        case 'createdAt':
          aVal = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          bVal = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      const cmp = String(aVal).toLowerCase().localeCompare(String(bVal).toLowerCase());
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [requests, debouncedSearch, sortField, sortDirection]);

  const statuses = ['', 'REQUESTED', 'ACCEPTED', 'REJECTED', 'CONSOLIDATED', 'VALIDATED', 'EXCEPTION', 'APPROVED', 'IN_PROGRESS', 'COMPLETED'];

  const getStatusBadgeStyle = (status: string) => {
    const styles: Record<string, { bg: string; color: string }> = {
      REQUESTED: { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' },
      ACCEPTED: { bg: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' },
      REJECTED: { bg: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' },
      CONSOLIDATED: { bg: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' },
      VALIDATED: { bg: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4' },
      EXCEPTION: { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' },
      APPROVED: { bg: 'rgba(16, 185, 129, 0.1)', color: '#16a34a' },
      IN_PROGRESS: { bg: 'rgba(99, 102, 241, 0.1)', color: '#6366f1' },
      COMPLETED: { bg: 'rgba(34, 197, 94, 0.15)', color: '#16a34a' },
    };
    return styles[status] || { bg: 'var(--bg-tertiary)', color: 'var(--text-secondary)' };
  };

  const formatStatus = (status: string) => status.replace(/_/g, ' ');

  const formatDateTime = (iso: string | undefined) => {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleString(undefined, { year: '2-digit', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="slide-up">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1>Dispatch Requests</h1>
          <p>All trip requests from purchase & warehouse teams</p>
        </div>
        <Link href="/requests/new" className="btn btn-primary">
          <PlusCircle size={16} /> New Request
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}>
            <Package size={20} />
          </div>
          <div className="stat-card-value">{stats.total}</div>
          <div className="stat-card-label">Total Requests</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-amber)' }}>
            <Clock size={20} />
          </div>
          <div className="stat-card-value">{stats.requested}</div>
          <div className="stat-card-label">Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-green)' }}>
            <Check size={20} />
          </div>
          <div className="stat-card-value">{stats.accepted}</div>
          <div className="stat-card-label">Accepted</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent-purple)' }}>
            <Weight size={20} />
          </div>
          <div className="stat-card-value">{stats.totalWeight}T</div>
          <div className="stat-card-label">Total Weight</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Filter size={14} style={{ color: 'var(--text-muted)' }} />
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>STATUS:</span>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {statuses.map(s => (
            <button
              key={s || 'all'}
              onClick={() => setStatusFilter(s)}
              className={statusFilter === s ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div style={{ marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1', maxWidth: '400px' }}>
          <input 
            className="form-input" 
            placeholder="Search by request #, vendor, transporter, route..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            style={{ paddingLeft: '12px' }} 
            aria-label="Search requests"
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-tertiary)', fontSize: '12px' }}>
          <span>{filteredAndSorted.length} of {requests.length} requests</span>
          {pageLoading && (
            <span style={{ width: '12px', height: '12px', border: '2px solid rgba(255,255,255,0.25)', borderTopColor: 'var(--text-muted)', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} aria-label="Loading" />
          )}
        </div>
      </div>

      {pageError && (
        <div className="card" style={{ marginBottom: '16px', border: '1px solid rgba(239, 68, 68, 0.25)', background: 'rgba(239, 68, 68, 0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={16} style={{ color: '#ef4444' }} />
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>{pageError}</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={handleRetry} disabled={pageLoading}>
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('requestNumber')}>
                Request # <SortIcon field="requestNumber" />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('requestType')}>
                Type <SortIcon field="requestType" />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('vendor')}>
                Vendor <SortIcon field="vendor" />
              </th>
              <th>Transporter</th>
              <th>Route</th>
              <th>Vehicle</th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('weight')}>
                Weight <SortIcon field="weight" />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('status')}>
                Status <SortIcon field="status" />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('createdAt')}>
                Created <SortIcon field="createdAt" />
              </th>
              <th style={{ width: '140px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.length === 0 ? (
              <tr><td colSpan={10} style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                <Package size={28} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.3 }} />
                {debouncedSearch || statusFilter ? 'No matching requests found' : 'No requests yet. Click "New Request" to get started.'}
              </td></tr>
            ) : (
              filteredAndSorted.map(req => {
                const statusStyle = getStatusBadgeStyle(req.status);
                return (
                  <tr key={req.id}>
                    <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>{req.requestNumber || '-'}</td>
                    <td>
                      <span style={{ 
                        fontSize: '11px', 
                        padding: '4px 10px', 
                        borderRadius: '6px', 
                        background: req.requestType === 'PICKUP' ? 'rgba(79, 143, 255, 0.1)' : 'rgba(249, 115, 22, 0.1)', 
                        color: req.requestType === 'PICKUP' ? '#4f8fff' : '#f97316',
                        fontWeight: 600,
                      }}>
                        {req.requestType === 'PICKUP' ? ' Pickup' : ' Deliver'}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} style={{ color: 'var(--text-muted)' }} />
                        {req.vendor?.name || '-'}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Truck size={12} style={{ color: 'var(--text-muted)' }} />
                        {req.transporter?.name || '-'}
                      </span>
                    </td>
                    <td>{req.route?.name || '-'}</td>
                    <td>
                      <span style={{ 
                        fontSize: '11px', 
                        fontWeight: 600, 
                        background: 'var(--bg-tertiary)', 
                        padding: '4px 8px', 
                        borderRadius: '4px' 
                      }}>
                        {req.vehicleType?.label || '-'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{typeof req.weight === 'number' ? `${req.weight}T` : '-'}</td>
                    <td>
                      <span style={{ 
                        fontSize: '11px', 
                        fontWeight: 600, 
                        padding: '4px 10px', 
                        borderRadius: '6px',
                        background: statusStyle.bg,
                        color: statusStyle.color,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}>
                        {formatStatus(req.status)}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-tertiary)', fontSize: '12px', whiteSpace: 'nowrap' }}>{formatDateTime(req.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => setViewingRequest(req)} title="View Details"><Eye size={14} /></button>
                        
                        {req.status === 'REQUESTED' && (
                          <>
                             <button className="btn btn-ghost btn-sm text-blue" onClick={() => (window.location.href=`/requests/new?edit=${req.id}`)} title="Edit"><Pencil size={14} /></button>
                             <button className="btn btn-ghost btn-sm text-green" onClick={() => confirmAccept(req)} title="Accept"><Check size={14} /></button>
                             <button className="btn btn-ghost btn-sm text-amber" onClick={() => setRejectingId(req.id)} title="Reject"><X size={14} /></button>
                             <button className="btn btn-ghost btn-sm text-red" onClick={() => setDeleteDialog({ isOpen: true, requestId: req.id, requestNumber: req.requestNumber })} title="Delete"><Trash2 size={14} /></button>
                          </>
                        )}
                        
                        {req.status === 'REJECTED' && (
                          <button className="btn btn-ghost btn-sm text-red" onClick={() => setDeleteDialog({ isOpen: true, requestId: req.id, requestNumber: req.requestNumber })} title="Delete"><Trash2 size={14} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Reject Modal */}
      {rejectingId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9998 }} onClick={() => { setRejectingId(null); setRejectReason(''); }}>
          <div 
            className="card" 
            style={{ width: '440px', maxWidth: '90vw', boxShadow: '0 24px 48px rgba(0,0,0,0.2)' }}
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Reject request"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={20} style={{ color: '#ef4444' }} />
              </div>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '2px' }}>Reject Request</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Please provide a reason for rejection</p>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Rejection Reason *</label>
              <textarea 
                ref={rejectTextareaRef}
                className="form-textarea" 
                placeholder="Why is this request being rejected?" 
                value={rejectReason} 
                onChange={e => setRejectReason(e.target.value)}
                style={{ minHeight: '100px' }}
                aria-label="Rejection reason"
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button className="btn btn-outline" onClick={() => { setRejectingId(null); setRejectReason(''); }}>Cancel</button>
              <button 
                className="btn btn-danger" 
                onClick={handleReject} 
                disabled={!rejectReason.trim() || actionLoading === rejectingId}
              >
                {actionLoading === rejectingId ? (
                  <>
                    <span style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                    Rejecting...
                  </>
                ) : (
                  'Reject Request'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Accept Confirmation Dialog */}
      <ConfirmDialog
        isOpen={acceptDialog.isOpen}
        title="Accept Request"
        message={`Are you sure you want to accept request "${acceptDialog.requestNumber}"? This will proceed with the dispatch workflow.`}
        confirmLabel="Accept"
        variant="info"
        onConfirm={handleAccept}
        onCancel={() => setAcceptDialog({ isOpen: false, requestId: '', requestNumber: '' })}
        loading={actionLoading === acceptDialog.requestId}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Delete Request"
        message={`Are you sure you want to delete request "${deleteDialog.requestNumber}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, requestId: '', requestNumber: '' })}
        loading={actionLoading === deleteDialog.requestId}
      />

      {/* View Detail Slide-over */}
      {viewingRequest && (
        <div 
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'flex-end' }}
          onClick={() => setViewingRequest(null)}
        >
          <div 
            className="slide-in-right"
            style={{ width: '500px', height: '100%', background: '#fff', boxShadow: '-10px 0 30px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '24px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)', border: '1px solid var(--border-light)' }}>
                  <Package size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800 }}>{viewingRequest.requestNumber}</h2>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={12} /> Created {formatDateTime(viewingRequest.createdAt)}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setViewingRequest(null)} 
                style={{ width: '32px', height: '32px', borderRadius: '50%', border: 'none', background: 'var(--bg-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
              {/* Status Badge */}
              <div style={{ marginBottom: '32px' }}>
                <span style={{ 
                  fontSize: '12px', fontWeight: 700, padding: '6px 14px', borderRadius: '20px',
                  background: getStatusBadgeStyle(viewingRequest.status).bg,
                  color: getStatusBadgeStyle(viewingRequest.status).color,
                  display: 'inline-flex', alignItems: 'center', gap: '6px'
                }}>
                  <Info size={14} /> {viewingRequest.status}
                </span>
                {viewingRequest.status === 'REJECTED' && viewingRequest.rejectedReason && (
                   <div style={{ marginTop: '12px', padding: '12px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.1)', borderRadius: '8px', color: '#ef4444', fontSize: '13px' }}>
                     <strong>Rejection Reason:</strong> {viewingRequest.rejectedReason}
                   </div>
                )}
              </div>

              {/* Core Details */}
              <div style={{ display: 'grid', gap: '24px' }}>
                <section>
                  <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.05em' }}>Shipment Properties</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', background: 'var(--bg-tertiary)', padding: '20px', borderRadius: '16px' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Request Type</div>
                      <div style={{ fontWeight: 700 }}>{viewingRequest.requestType}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Weight Load</div>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Weight size={14} /> {viewingRequest.weight} Tons
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Vehicle Class</div>
                      <div style={{ fontWeight: 700 }}>{viewingRequest.vehicleType?.label}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Over Dimensional</div>
                      <div style={{ fontWeight: 700, color: viewingRequest.overDimensional ? '#ef4444' : 'inherit' }}>{viewingRequest.overDimensional ? 'YES' : 'NO'}</div>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.05em' }}>Route & Partners</h3>
                  <div style={{ border: '1px solid var(--border-light)', borderRadius: '16px', overflow: 'hidden' }}>
                    <div style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-light)' }}>
                       <MapPin size={18} style={{ color: 'var(--accent-blue)' }} />
                       <div>
                         <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Collection Point (Vendor)</div>
                         <div style={{ fontWeight: 700 }}>{viewingRequest.vendor?.name}</div>
                       </div>
                    </div>
                    <div style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-light)' }}>
                       <ArrowRight size={18} style={{ color: 'var(--text-muted)' }} />
                       <div>
                         <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Shipping Lane (Route)</div>
                         <div style={{ fontWeight: 700 }}>{viewingRequest.route?.name}</div>
                       </div>
                    </div>
                    <div style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                       <Truck size={18} style={{ color: 'var(--accent-purple)' }} />
                       <div>
                         <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Assigned Transporter</div>
                         <div style={{ fontWeight: 700 }}>{viewingRequest.transporter?.name}</div>
                       </div>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.05em' }}>Additional Context</h3>
                  <div style={{ padding: '16px', background: 'var(--bg-tertiary)', borderRadius: '12px', fontSize: '13px', fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                    {viewingRequest.notes || 'No specific notes provided for this shipment.'}
                  </div>
                </section>

                {viewingRequest.tripStop && viewingRequest.tripStop.trip && (
                  <section>
                    <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.05em' }}>Linked Trip</h3>
                    <div style={{ padding: '16px', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.1)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Truck size={16} style={{ color: 'var(--accent-blue)' }} />
                        <span style={{ fontWeight: 700 }}>{viewingRequest.tripStop.trip.tripNumber}</span>
                      </div>
                      <Link href={`/dashboard?trip=${viewingRequest.tripStop.trip.id}`} className="btn btn-ghost btn-sm text-blue">Track Trip <ArrowRight size={12} /></Link>
                    </div>
                  </section>
                )}
              </div>
            </div>

            <div style={{ padding: '24px', borderTop: '1px solid var(--border-light)', background: 'var(--bg-tertiary)', display: 'flex', gap: '12px' }}>
              {viewingRequest.status === 'REQUESTED' && (
                <>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => confirmAccept(viewingRequest)}>Accept Request</button>
                  <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setViewingRequest(null); setRejectingId(viewingRequest.id); }}>Reject</button>
                </>
              )}
               <button className="btn btn-outline" style={{ width: '100%' }} onClick={() => setViewingRequest(null)}>Close Overlay</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .slide-in-right { animation: slideInRight 0.3s ease-out; }
        @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
    </div>

  );
}
