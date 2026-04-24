'use client';
import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// ─── Types ──────────────────────────────────────────────
export interface Route {
  id: string;
  name: string;
  source: string;
  destination: string;
  priceJson: string;
  prices: Record<string, number>;
}

export interface Transporter {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  vehicles: Vehicle[];
  persons: TransporterPerson[];
  users: User[];
}

export interface TransporterPerson {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  transporterId: string;
}

export interface VehicleType {
  id: string;
  label: string;
  capacity: number;
}

export interface Vehicle {
  id: string;
  number: string;
  make?: string;
  model?: string;
  driverName?: string;
  driverPhone?: string;
  transporterId: string;
  transporter: Transporter;
  vehicleTypeId: string;
  vehicleType: VehicleType;
}

export interface Vendor {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  location: string;
  contact: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  transporterId?: string;
}

export type RequestStatus = 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'CONSOLIDATED' | 'VALIDATED' | 'EXCEPTION' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type TripStatus = 'CONSOLIDATED' | 'VALIDATED' | 'EXCEPTION' | 'APPROVED' | 'DISPATCHED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface DispatchRequest {
  id: string;
  requestNumber: string;
  requestType: 'PICKUP' | 'DELIVERY';
  userId: string;
  user: User;
  vendorId: string;
  vendor: Vendor;
  transporterId: string;
  transporter: Transporter;
  routeId: string;
  route: Route;
  vehicleTypeId: string;
  vehicleType: VehicleType;
  weight: number;
  overDimensional: boolean;
  notes?: string;
  status: RequestStatus;
  rejectedReason?: string;
  createdAt: string;
}

export interface TripStop {
  id: string;
  requestId: string;
  request: DispatchRequest;
  sequence: number;
  delivery?: DeliveryRecord;
}

export interface ExceptionRecord {
  id: string;
  tripId: string;
  type: 'PRIORITY' | 'UNDERUTILIZATION';
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  trip?: Trip;
}

export interface PenaltyRecord {
  id: string;
  tripId: string;
  amount: number;
  reason: string;
  proofImage?: string;
  addedBy?: string;
}

export interface Trip {
  id: string;
  tripNumber: string;
  transporterId: string;
  transporter: Transporter;
  routeId: string;
  route: Route;
  vehicleTypeId: string;
  vehicleType: VehicleType;
  vehicleId?: string;
  vehicle?: Vehicle;
  totalWeight: number;
  vehicleCapacity: number;
  utilization: number;
  estimatedCost: number;
  actualCost?: number;
  status: TripStatus;
  stops: TripStop[];
  exceptions: ExceptionRecord[];
  penalties: PenaltyRecord[];
  approvedBy?: string;
  approvedAt?: string;
  dispatchedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface DeliveryRecord {
  id: string;
  tripStopId: string;
  vendorId: string;
  vendor: Vendor;
  deliveredQty: number;
  deliveredAt: string;
  receivedBy: string;
  proofImage?: string;
  notes?: string;
}

export interface DashboardStats {
  kpis: {
    totalRequests: number;
    requestedCount: number;
    acceptedCount: number;
    totalTrips: number;
    completedTrips: number;
    inProgressTrips: number;
    totalDeliveries: number;
    totalVendors: number;
    avgUtilization: number;
    pendingExceptions: number;
    totalEstimatedCost: number;
    totalActualCost: number;
  };
  pipeline: {
    requested: number;
    accepted: number;
    consolidated: number;
    validated: number;
    exception: number;
    approved: number;
    inProgress: number;
    completed: number;
  };
}

interface TransportContextType {
  // Master Data
  routes: Route[];
  transporters: Transporter[];
  vehicleTypes: VehicleType[];
  vehicles: Vehicle[];
  vendors: Vendor[];
  users: User[];
  // Authentication
  currentUser: User | null;
  login: (credentials: Record<string, unknown>) => Promise<User>;
  logout: () => void;
  // Core Data
  requests: DispatchRequest[];
  trips: Trip[];
  exceptions: ExceptionRecord[];
  stats: DashboardStats | null;
  loading: boolean;
  // Master Data Actions
  fetchRoutes: () => Promise<void>;
  fetchTransporters: () => Promise<void>;
  fetchVehicleTypes: () => Promise<void>;
  createVehicleType: (data: Record<string, unknown>) => Promise<void>;
  updateVehicleType: (id: string, data: Record<string, unknown>) => Promise<void>;
  deleteVehicleType: (id: string) => Promise<void>;
  fetchVehicles: (transporterId?: string) => Promise<void>;
  createVehicle: (data: Record<string, unknown>) => Promise<void>;
  updateVehicle: (id: string, data: Record<string, unknown>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
  createPerson: (data: Record<string, unknown>) => Promise<void>;
  updatePerson: (id: string, data: Record<string, unknown>) => Promise<void>;
  deletePerson: (id: string) => Promise<void>;
  fetchVendors: () => Promise<void>;
  fetchUsers: () => Promise<void>;
  createUser: (data: Record<string, unknown>) => Promise<void>;
  updateUser: (id: string, data: Record<string, unknown>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  // Request Actions
  fetchRequests: (filters?: Record<string, string>) => Promise<void>;
  createRequest: (data: Record<string, unknown>) => Promise<DispatchRequest>;
  updateRequest: (id: string, data: Record<string, unknown>) => Promise<void>;
  deleteRequest: (id: string) => Promise<void>;
  acceptRequest: (id: string) => Promise<void>;
  rejectRequest: (id: string, reason: string) => Promise<void>;
  // Trip Actions
  fetchTrips: (filters?: Record<string, string>) => Promise<void>;
  consolidateRequests: (requestIds: string[]) => Promise<{ trip: Trip; validation: Record<string, unknown> }>;
  approveTrip: (tripId: string) => Promise<void>;
  rejectTrip: (tripId: string, reason: string) => Promise<void>;
  assignVehicle: (tripId: string, vehicleId: string) => Promise<void>;
  dispatchTrip: (tripId: string) => Promise<void>;
  completeTrip: (tripId: string) => Promise<void>;
  // Exception Actions
  fetchExceptions: (status?: string) => Promise<void>;
  approveException: (id: string, notes?: string) => Promise<void>;
  rejectException: (id: string, notes?: string) => Promise<void>;
  // Delivery Actions
  recordDelivery: (data: Record<string, unknown>) => Promise<void>;
  // Penalty Actions
  addPenalty: (data: Record<string, unknown>) => Promise<void>;
  // Dashboard
  fetchStats: () => Promise<void>;
}

// ─── API Helper ─────────────────────────────────────────
async function api(path: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'API Error');
  }
  return res.json();
}

// ─── Context ────────────────────────────────────────────
const TransportContext = createContext<TransportContextType | undefined>(undefined);

export function TransportProvider({ children }: { children: ReactNode }) {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [transporters, setTransporters] = useState<Transporter[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [requests, setRequests] = useState<DispatchRequest[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [exceptions, setExceptions] = useState<ExceptionRecord[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('tp_user');
      if (saved) setCurrentUser(JSON.parse(saved));
    } catch {}
  }, []);

  const login = useCallback(async (data: Record<string, unknown>) => {
    const user = await api('/users/login', { method: 'POST', body: JSON.stringify(data) });
    setCurrentUser(user);
    window.localStorage.setItem('tp_user', JSON.stringify(user));
    return user;
  }, []);

  const logout = useCallback(() => {
    setCurrentUser(null);
    window.localStorage.removeItem('tp_user');
  }, []);

  // ─── Master Data Fetch ────────────────────────────────
  const fetchRoutes = useCallback(async () => {
    const data = await api('/routes');
    setRoutes(data);
  }, []);

  const fetchTransporters = useCallback(async () => {
    const data = await api('/transporters');
    setTransporters(data);
  }, []);

  const fetchVehicleTypes = useCallback(async () => {
    const data = await api('/vehicle-types');
    setVehicleTypes(data);
  }, []);

  const createVehicleType = useCallback(async (data: Record<string, unknown>) => {
    await api('/vehicle-types', { method: 'POST', body: JSON.stringify(data) });
    await fetchVehicleTypes();
  }, [fetchVehicleTypes]);

  const updateVehicleType = useCallback(async (id: string, data: Record<string, unknown>) => {
    await api(`/vehicle-types/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    await fetchVehicleTypes();
  }, [fetchVehicleTypes]);

  const deleteVehicleType = useCallback(async (id: string) => {
    await api(`/vehicle-types/${id}`, { method: 'DELETE' });
    await fetchVehicleTypes();
  }, [fetchVehicleTypes]);

  const fetchVehicles = useCallback(async (transporterId?: string) => {
    const query = transporterId ? `?transporterId=${transporterId}` : '';
    const data = await api(`/vehicles${query}`);
    setVehicles(data);
  }, []);

  const createVehicle = useCallback(async (data: Record<string, unknown>) => {
    await api('/vehicles', { method: 'POST', body: JSON.stringify(data) });
    await fetchVehicles();
    await fetchTransporters();
  }, [fetchVehicles, fetchTransporters]);

  const updateVehicle = useCallback(async (id: string, data: Record<string, unknown>) => {
    await api(`/vehicles/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    await fetchVehicles();
    await fetchTransporters();
  }, [fetchVehicles, fetchTransporters]);

  const deleteVehicle = useCallback(async (id: string) => {
    await api(`/vehicles/${id}`, { method: 'DELETE' });
    await fetchVehicles();
    await fetchTransporters();
  }, [fetchVehicles, fetchTransporters]);

  const createPerson = useCallback(async (data: Record<string, unknown>) => {
    await api('/transporter-persons', { method: 'POST', body: JSON.stringify(data) });
    await fetchTransporters();
  }, [fetchTransporters]);

  const updatePerson = useCallback(async (id: string, data: Record<string, unknown>) => {
    await api(`/transporter-persons/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    await fetchTransporters();
  }, [fetchTransporters]);

  const deletePerson = useCallback(async (id: string) => {
    await api(`/transporter-persons/${id}`, { method: 'DELETE' });
    await fetchTransporters();
  }, [fetchTransporters]);

  const fetchVendors = useCallback(async () => {
    const data = await api('/vendors');
    setVendors(data);
  }, []);

  const fetchUsers = useCallback(async () => {
    const data = await api('/users');
    setUsers(data);
  }, []);

  const createUser = useCallback(async (data: Record<string, unknown>) => {
    await api('/users', { method: 'POST', body: JSON.stringify(data) });
    await fetchUsers();
  }, [fetchUsers]);

  const updateUser = useCallback(async (id: string, data: Record<string, unknown>) => {
    await api(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    await fetchUsers();
  }, [fetchUsers]);

  const deleteUser = useCallback(async (id: string) => {
    await api(`/users/${id}`, { method: 'DELETE' });
    await fetchUsers();
  }, [fetchUsers]);

  // ─── Request Actions ──────────────────────────────────
  const fetchRequests = useCallback(async (filters?: Record<string, string>) => {
    const params = new URLSearchParams(filters || {}).toString();
    const data = await api(`/requests${params ? `?${params}` : ''}`);
    setRequests(data);
  }, []);

  const createRequest = useCallback(async (data: Record<string, unknown>) => {
    const result = await api('/requests', { method: 'POST', body: JSON.stringify(data) });
    await fetchRequests();
    return result;
  }, [fetchRequests]);

  const updateRequest = useCallback(async (id: string, data: Record<string, unknown>) => {
    await api(`/requests/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    await fetchRequests();
  }, [fetchRequests]);

  const deleteRequest = useCallback(async (id: string) => {
    await api(`/requests/${id}`, { method: 'DELETE' });
    await fetchRequests();
  }, [fetchRequests]);

  const acceptRequest = useCallback(async (id: string) => {
    await api(`/requests/${id}/accept`, { method: 'POST' });
    await fetchRequests();
  }, [fetchRequests]);

  const rejectRequest = useCallback(async (id: string, reason: string) => {
    await api(`/requests/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });
    await fetchRequests();
  }, [fetchRequests]);

  // ─── Trip Actions ─────────────────────────────────────
  const fetchTrips = useCallback(async (filters?: Record<string, string>) => {
    const params = new URLSearchParams(filters || {}).toString();
    const data = await api(`/trips${params ? `?${params}` : ''}`);
    setTrips(data);
  }, []);

  const consolidateRequests = useCallback(async (requestIds: string[]) => {
    const result = await api('/trips/consolidate', { method: 'POST', body: JSON.stringify({ requestIds }) });
    await fetchTrips();
    await fetchRequests();
    return result;
  }, [fetchTrips, fetchRequests]);

  const approveTrip = useCallback(async (tripId: string) => {
    await api(`/trips/${tripId}/approve`, { method: 'POST', body: JSON.stringify({ approvedBy: 'Warehouse Manager' }) });
    await fetchTrips();
    await fetchRequests();
  }, [fetchTrips, fetchRequests]);

  const rejectTrip = useCallback(async (tripId: string, reason: string) => {
    await api(`/trips/${tripId}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });
    await fetchTrips();
    await fetchRequests();
  }, [fetchTrips, fetchRequests]);

  const assignVehicle = useCallback(async (tripId: string, vehicleId: string) => {
    await api(`/trips/${tripId}/assign-vehicle`, { method: 'POST', body: JSON.stringify({ vehicleId }) });
    await fetchTrips();
  }, [fetchTrips]);

  const dispatchTrip = useCallback(async (tripId: string) => {
    await api(`/trips/${tripId}/dispatch`, { method: 'POST' });
    await fetchTrips();
    await fetchRequests();
  }, [fetchTrips, fetchRequests]);

  const completeTrip = useCallback(async (tripId: string) => {
    await api(`/trips/${tripId}/complete`, { method: 'POST' });
    await fetchTrips();
    await fetchRequests();
  }, [fetchTrips, fetchRequests]);

  // ─── Exception Actions ────────────────────────────────
  const fetchExceptions = useCallback(async (status?: string) => {
    const query = status ? `?status=${status}` : '';
    const data = await api(`/exceptions${query}`);
    setExceptions(data);
  }, []);

  const approveException = useCallback(async (id: string, notes?: string) => {
    await api(`/exceptions/${id}/approve`, { method: 'POST', body: JSON.stringify({ reviewNotes: notes }) });
    await fetchExceptions();
    await fetchTrips();
    await fetchRequests();
  }, [fetchExceptions, fetchTrips, fetchRequests]);

  const rejectException = useCallback(async (id: string, notes?: string) => {
    await api(`/exceptions/${id}/reject`, { method: 'POST', body: JSON.stringify({ reviewNotes: notes }) });
    await fetchExceptions();
    await fetchTrips();
    await fetchRequests();
  }, [fetchExceptions, fetchTrips, fetchRequests]);

  // ─── Delivery Actions ─────────────────────────────────
  const recordDelivery = useCallback(async (data: Record<string, unknown>) => {
    await api('/deliveries', { method: 'POST', body: JSON.stringify(data) });
    await fetchTrips();
  }, [fetchTrips]);

  // ─── Penalty Actions ──────────────────────────────────
  const addPenalty = useCallback(async (data: Record<string, unknown>) => {
    await api('/penalties', { method: 'POST', body: JSON.stringify(data) });
    await fetchTrips();
  }, [fetchTrips]);

  // ─── Dashboard ────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    const data = await api('/dashboard/stats');
    setStats(data);
  }, []);

  // ─── Initial Load ─────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchRoutes(),
      fetchTransporters(),
      fetchVehicleTypes(),
      fetchVendors(),
      fetchUsers(),
    ]).finally(() => setLoading(false));
  }, [fetchRoutes, fetchTransporters, fetchVehicleTypes, fetchVendors, fetchUsers]);

  return (
    <TransportContext.Provider value={{
      routes, transporters, vehicleTypes, vehicles, vendors, users,
      currentUser, login, logout,
      requests, trips, exceptions, stats, loading,
      fetchRoutes, fetchTransporters, fetchVehicleTypes, createVehicleType, updateVehicleType, deleteVehicleType,
      fetchVehicles, fetchVendors, fetchUsers, createUser,
      updateUser, deleteUser,
      createVehicle, updateVehicle, deleteVehicle, createPerson, updatePerson, deletePerson,
      fetchRequests, createRequest, updateRequest, deleteRequest, acceptRequest, rejectRequest,
      fetchTrips, consolidateRequests, approveTrip, rejectTrip, assignVehicle, dispatchTrip, completeTrip,
      fetchExceptions, approveException, rejectException,
      recordDelivery, addPenalty, fetchStats,
    }}>
      {children}
    </TransportContext.Provider>
  );
}

export function useTransport() {
  const context = useContext(TransportContext);
  if (!context) throw new Error('useTransport must be used within TransportProvider');
  return context;
}
