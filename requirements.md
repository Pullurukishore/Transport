# 📋 FINAL REQUIREMENTS DOCUMENT

**Project:** Transport Trip Consolidation & Cost Control System
**Version:** 2.0 — Final
**Date:** April 2026

---

## 🎯 1. Objective

To implement a centralized transport management system that:

- **Controls** trip requests raised by Purchase & Warehouse teams
- **Consolidates** multiple requests into optimized trips (transporter-driven)
- **Validates** vehicle capacity (no overload, no underutilization without approval)
- **Tracks** cost, penalties, and proof of delivery
- **Reports** actionable KPIs for vendor, transporter, and cost analysis

> **One-Liner:** _"The system allows purchase and warehouse to raise trip requests, enables the transport team to consolidate them into optimized trips with validation and approval control, and ensures full tracking of cost, utilization, and delivery proof."_

---

## ⚠️ 2. Current Challenges (Why This System Is Needed)

| # | Problem | Impact |
|---|---------|--------|
| 1 | Multiple purchase users booking trucks independently | No visibility, duplicate bookings |
| 2 | No consolidation of same-route requests | Underutilized trucks, higher cost |
| 3 | Warehouse incharge has no approval control | Uncontrolled dispatch |
| 4 | No delivery tracking or proof | Vendor disputes, claim issues |
| 5 | No cost visibility per trip | Cannot measure savings |

---

## 👥 3. User Roles & Permissions

### 🟢 Purchase Team
| Action | Details |
|--------|---------|
| Create Trip Request | Select vendor, transporter, route, vehicle type, weight, pick/deliver, notes |
| View Own Requests | Track status of their submitted requests |
| ❌ Cannot | Book trucks directly, consolidate trips, or approve |

### 🟡 Warehouse Manager
| Action | Details |
|--------|---------|
| Create Out-Trip Requests | Same fields as purchase (for warehouse-originated shipments) |
| Approve Exceptions | When consolidation < 4 requests (priority approval) |
| Approve Underutilization | When vehicle utilization < 80% |
| Monitor Reports | Vendor-wise, transporter-wise, cost, utilization dashboards |

### 🔵 Transport Team
| Action | Details |
|--------|---------|
| View Incoming Requests | See all new requests from Purchase & Warehouse |
| Accept / Reject Requests | Take ownership or decline |
| Consolidate Trips | Group 4+ requests into 1 actual trip |
| Assign Vehicle | Select vehicle type & vehicle number |
| Execute Trip | Dispatch vehicle to vendors for pickup/delivery |
| Close Trip | Upload delivery proof, images, and close |
| Request Priority Approval | When < 4 requests need to move urgently |

### 🟣 Vendors (Passive)
| Action | Details |
|--------|---------|
| Receive Goods | Pickup or delivery at their location |
| View Reports | Delivery history for claim/verification |

---

## ⚙️ 4. Master Data Requirements

### 📍 4.1 Route Master
| Field | Description |
|-------|-------------|
| Route Name | e.g., "Plant → Vendor Zone A" |
| Source | Starting location |
| Destination | End location |
| Price per Vehicle Type | Rate card (1T = ₹X, 3T = ₹Y, 5T = ₹Z) |

### 🚚 4.2 Vehicle Master
| Field | Description |
|-------|-------------|
| Vehicle Type | 1 Ton, 3 Ton, 5 Ton, 10 Ton, etc. |
| Capacity (Tons) | Max load capacity |
| Vehicle Number | Registration plate (assigned at dispatch) |

### 🏢 4.3 Transporter Master
| Field | Description |
|-------|-------------|
| Company Name | Transport company |
| Contact Person | Name & phone |
| Assigned Routes | Routes this transporter operates |

### 📦 4.4 Vendor Master
| Field | Description |
|-------|-------------|
| Vendor Name | Company name |
| Vendor Code | Reference ID |
| Location / Address | For route mapping |

---

## 📦 5. Trip Request Module

### 5.1 Request Creation (by Purchase Team or Warehouse)

**Fields:**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| Request Type | Dropdown | ✅ | **Pickup** or **Delivery** |
| Vendor | Dropdown (from master) | ✅ | Which vendor to pick/deliver |
| Transporter | Dropdown (from master) | ✅ | Which transport company |
| Route | Dropdown (from master) | ✅ | Auto-populates cost |
| Vehicle Type | Dropdown | ✅ | 1T / 3T / 5T / 10T |
| Weight (Tons) | Number | ✅ | Actual load for this request |
| Over-Dimensional | Toggle (Yes/No) | Optional | Flags special handling |
| Notes / Remarks | Text | Optional | Special instructions |
| Requested By | Auto-filled | ✅ | Logged-in user |
| Request Date | Auto-filled | ✅ | System timestamp |

**On Submit:**
- System generates **Request ID** (e.g., `REQ-20260410-001`)
- Status set to: **🟡 Requested**
- Request appears in Transport Team's inbox

---

## 🔄 6. Complete Process Flow (End-to-End)

```
┌──────────────────────────────────────────────────────────────────────┐
│                        COMPLETE PROCESS FLOW                        │
└──────────────────────────────────────────────────────────────────────┘

  STEP 1: REQUEST CREATION
  ────────────────────────
  Purchase/Warehouse team creates trip request
  ↓ Selects: Vendor, Transporter, Route, Vehicle Type, Weight, Pick/Deliver
  ↓ Status: REQUESTED
  ↓
  ────────────────────────────────────────────
  STEP 2: TRANSPORT TEAM RECEIVES REQUEST
  ────────────────────────
  Transport team sees all incoming requests
  ↓
  ├── ACCEPT → Status: ACCEPTED
  └── REJECT → Status: REJECTED (with reason)
  ↓
  ────────────────────────────────────────────
  STEP 3: CONSOLIDATION (CORE LOGIC)
  ────────────────────────
  Transport team selects multiple ACCEPTED requests
  ↓ Groups by: Same route / transporter / time window
  ↓ Minimum: 4 requests per consolidated trip
  ↓
  ├── ✅ 4+ requests → Create Consolidated Trip
  │   ↓ Status: CONSOLIDATED
  │
  └── ⚠️ < 4 requests (urgent) → Raise PRIORITY REQUEST
      ↓ Goes to Warehouse Manager
      ├── APPROVED → Proceed with < 4
      └── REJECTED → Wait for more requests
  ↓
  ────────────────────────────────────────────
  STEP 4: VEHICLE ASSIGNMENT & VALIDATION
  ────────────────────────
  Transport team assigns vehicle type + vehicle number
  ↓
  System automatically validates:
  ├── Total Weight vs Vehicle Capacity
  │   ├── ❌ OVERLOAD → BLOCKED (cannot proceed)
  │   └── ✅ Within capacity → Continue
  │
  └── Utilization Check (load / capacity × 100)
      ├── ✅ ≥ 80% → VALIDATED
      └── ⚠️ < 80% → UNDERUTILIZATION EXCEPTION
          ↓ Warehouse Manager approval required
          ├── APPROVED → Proceed
          └── REJECTED → Re-consolidate
  ↓
  Status: VALIDATED / APPROVED
  ↓
  ────────────────────────────────────────────
  STEP 5: DISPATCH
  ────────────────────────
  Vehicle dispatched to vendor locations
  ↓ Pickup or delivery as per request type
  ↓ Status: IN PROGRESS
  ↓
  ────────────────────────────────────────────
  STEP 6: TRIP CLOSURE
  ────────────────────────
  Transport team must upload:
  ├── 📸 Delivery images
  ├── 📄 Proof of delivery document
  └── 📝 Remarks (if any)
  ↓
  Status: COMPLETED ✅
  ↓
  ────────────────────────────────────────────
  STEP 7: COST & REPORTING
  ────────────────────────
  System auto-calculates:
  ├── Trip cost (from route + vehicle type master)
  ├── Penalties (if any, with proof)
  └── Final trip cost
  ↓
  Reports generated for all stakeholders
```

---

## 🔄 7. Status Flow

| Status | Set By | Trigger |
|--------|--------|---------|
| 🟡 **Requested** | System | Purchase/Warehouse creates request |
| 🟢 **Accepted** | Transport Team | Transport accepts the request |
| 🔴 **Rejected** | Transport Team | Transport rejects (with reason) |
| 🔵 **Consolidated** | Transport Team | Grouped into an actual trip |
| ✅ **Validated** | System | Load validation passed |
| ⚠️ **Exception** | System | Underutilization or priority request raised |
| 🟢 **Approved** | Warehouse Manager | Exception/priority approved |
| 🚛 **In Progress** | Transport Team | Vehicle dispatched |
| ✅ **Completed** | Transport Team | Proof uploaded, trip closed |

---

## 🧠 8. Load Validation Logic (CRITICAL)

### 8.1 Calculation

```
Total Requested Load  = Sum of weight from all consolidated requests
Vehicle Capacity      = From Vehicle Master (based on assigned type)
Utilization %         = (Total Requested Load / Vehicle Capacity) × 100
```

### 8.2 Rules

| Scenario | Condition | Action |
|----------|-----------|--------|
| ❌ **Overload** | Load > Capacity | **BLOCK** — Cannot proceed. Must re-assign vehicle |
| ✅ **Optimal** | Utilization ≥ 80% | **PASS** — Trip validated automatically |
| ⚠️ **Underutilized** | Utilization < 80% | **EXCEPTION** — Requires Warehouse Manager approval |

### 8.3 Exception Workflow

1. System raises exception alert → sent to Warehouse Manager
2. Warehouse Manager reviews:
   - **Approve** → Trip proceeds (with recorded justification)
   - **Reject** → Transport team must re-consolidate (add more requests or change vehicle)

---

## ⚠️ 9. Priority Request Flow

**When:** Transport team has fewer than 4 requests but urgently needs to dispatch

| Step | Action |
|------|--------|
| 1 | Transport team raises **Priority Request** with justification |
| 2 | Notification sent to Warehouse Manager |
| 3 | Warehouse Manager reviews urgency |
| 4a | **Approves** → Trip allowed with < 4 requests |
| 4b | **Rejects** → Transport must wait for more requests |

---

## 💰 10. Cost Calculation

### 10.1 Auto Cost

- When transport team selects **Route + Vehicle Type**, system auto-fetches price from Route Master
- Cost displayed before trip confirmation

### 10.2 Penalty & Additional Charges

| Field | Details |
|-------|---------|
| Penalty Amount | Manual entry per trip |
| Penalty Reason | Text remarks |
| Penalty Proof | Image upload (damage, delay, etc.) |
| Additional Charges | Any extra costs |

**Final Trip Cost = Base Cost (from master) + Penalties + Additional Charges**

---

## 📊 11. Reporting Requirements

### 📈 11.1 Dashboard (Warehouse Manager)

| Widget | Data |
|--------|------|
| Total Requests Today | Count |
| Pending Consolidation | Requests waiting to be grouped |
| Active Trips | In-progress trips |
| Completed Today | Closed trips |
| Exceptions Pending | Awaiting approval |

### 📦 11.2 Vendor-wise Report
- Total trips per vendor
- Total cost per vendor
- Delivery history with dates
- Claim-ready format

### 🚚 11.3 Transporter-wise Report
- Trips handled
- Revenue generated
- On-time performance
- Rejection rate

### 👤 11.4 Employee-wise Report
- Requests created per user
- Cost contribution
- Department breakdown

### 📊 11.5 Consolidation Report
- Total requests vs actual trips created
- Average requests per trip
- Utilization % per trip
- Exception cases & outcomes

### 💰 11.6 Cost Reports
- Cost per trip
- Cost per route
- Penalty summary
- Cost savings from consolidation (requests × individual cost vs consolidated cost)

---

## 🔐 12. Business Rules (MANDATORY)

| # | Rule | Enforcement |
|---|------|-------------|
| 1 | Minimum **4 requests per trip** | System blocks consolidation if < 4 (unless priority-approved) |
| 2 | **No overload allowed** | System blocks if load > vehicle capacity |
| 3 | **Underutilization requires approval** | Exception sent to Warehouse Manager if < 80% |
| 4 | **Vehicle must be assigned before dispatch** | System blocks dispatch without vehicle number |
| 5 | **Trip cannot close without proof upload** | System requires delivery images before marking complete |
| 6 | **No direct truck booking** | Purchase team cannot book — must go through consolidation |
| 7 | **Rejected requests need reason** | Transport team must provide reason when rejecting |

---

## 🧠 13. Key KPIs to Track

| KPI | Formula | Target |
|-----|---------|--------|
| Vehicle Utilization % | Load / Capacity × 100 | ≥ 80% |
| Consolidation Ratio | Requests / Actual Trips | ≥ 4:1 |
| Cost per Trip | Total cost / trips | Decreasing trend |
| Cost Savings | (Individual costs) − (Consolidated cost) | Positive |
| Exception Rate | Exceptions / Total trips × 100 | < 15% |
| Transporter Acceptance Rate | Accepted / Total requests × 100 | ≥ 90% |
| Avg Closure Time | Trip start to completion | Decreasing trend |

---

## 🏗️ 14. System Architecture (Recommended)

### Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | Next.js (React) with TypeScript |
| Backend | Node.js with Express |
| Database | MongoDB |
| File Storage | Local / Cloud (for delivery proof images) |
| Authentication | Role-based access control |

### Module Breakdown

```
┌─────────────────────────────────────────────┐
│              SYSTEM MODULES                  │
├─────────────────────────────────────────────┤
│                                              │
│  📋 Master Data          📦 Requests         │
│  ├── Routes              ├── Create          │
│  ├── Vehicles            ├── View/Track      │
│  ├── Transporters        └── Status Updates  │
│  └── Vendors                                 │
│                                              │
│  🔄 Consolidation        🚛 Dispatch         │
│  ├── Group Requests      ├── Vehicle Assign  │
│  ├── Load Validation     ├── Trip Execution  │
│  └── Exception Handling  └── Trip Closure    │
│                                              │
│  ⚠️ Approvals            📊 Reports          │
│  ├── Priority Requests   ├── Vendor-wise     │
│  ├── Underutilization    ├── Transporter     │
│  └── Exception Review    ├── Cost Analysis   │
│                                              │
│  🔐 User Management      💰 Cost Engine      │
│  ├── Roles & Permissions ├── Auto Pricing    │
│  └── Login/Auth          ├── Penalties       │
│                          └── Final Billing   │
└─────────────────────────────────────────────┘
```

---

## 🗄️ 15. Database Schema (High-Level)

### Core Collections / Tables

| Collection | Key Fields |
|-----------|------------|
| `routes` | name, source, destination, prices[] (by vehicle type) |
| `vehicles` | type, capacity, number |
| `transporters` | name, contact, assignedRoutes[] |
| `vendors` | name, code, location |
| `users` | name, email, role, department |
| `requests` | requestId, type (pick/deliver), vendor, transporter, route, vehicleType, weight, overDimensional, notes, status, createdBy, createdAt |
| `trips` | tripId, requests[] (linked request IDs), transporter, route, vehicle, totalLoad, capacity, utilization%, status, cost, penalties[], deliveryProof[], closedAt |
| `exceptions` | tripId, type (priority/underutilization), reason, approvedBy, status |
| `penalties` | tripId, amount, reason, proof (image), addedBy |

---

## 📱 16. Screen / Page List

| # | Page | Role | Purpose |
|---|------|------|---------|
| 1 | **Login** | All | Authentication |
| 2 | **Dashboard** | All | Role-specific overview |
| 3 | **New Request** | Purchase / Warehouse | Create trip request form |
| 4 | **Request List** | All | View & filter all requests |
| 5 | **Request Detail** | All | Full request info + status timeline |
| 6 | **Consolidation** | Transport | Select & group requests into trips |
| 7 | **Trip List** | All | View all consolidated trips |
| 8 | **Trip Detail** | All | Trip info, load validation, proof |
| 9 | **Approvals** | Warehouse Manager | Pending exceptions & priorities |
| 10 | **Dispatch** | Transport | Assign vehicle, initiate dispatch |
| 11 | **Trip Closure** | Transport | Upload proof, close trip |
| 12 | **Reports** | Warehouse Manager | All reports & KPI dashboards |
| 13 | **Master Data** | Admin | Manage routes, vehicles, transporters, vendors |

---

## 🚀 17. Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Master data setup (Routes, Vehicles, Transporters, Vendors)
- [ ] User management & role-based access
- [ ] Request creation module

### Phase 2: Core Logic (Week 3-4)
- [ ] Transport team request inbox
- [ ] Accept/Reject workflow
- [ ] Consolidation engine (grouping, min 4 rule)
- [ ] Load validation logic

### Phase 3: Approval & Dispatch (Week 5-6)
- [ ] Exception workflow (underutilization, priority)
- [ ] Warehouse Manager approval screens
- [ ] Vehicle assignment & dispatch

### Phase 4: Closure & Cost (Week 7-8)
- [ ] Trip closure with proof upload
- [ ] Cost calculation engine
- [ ] Penalty management

### Phase 5: Reporting & Polish (Week 9-10)
- [ ] All reports (vendor, transporter, employee, cost, consolidation)
- [ ] Dashboard with KPIs
- [ ] Testing & bug fixes
- [ ] User training

---

## 🏆 18. Success Criteria

| Metric | Target |
|--------|--------|
| Truck usage reduction | 30–50% fewer individual trips |
| Manual coordination | Eliminated — system-driven |
| Dispatch visibility | 100% real-time tracking |
| Vendor disputes | Reduced via delivery proof |
| Cost savings | Measurable per month |
| Approval compliance | 100% — no uncontrolled dispatch |

---

## 🏁 Final Summary

> **"This system ensures that every trip request goes through a structured workflow — from creation by Purchase/Warehouse, to consolidation by the Transport team (minimum 4 per trip), to load validation and approval by the Warehouse Manager, to dispatch execution with vehicle tracking, and finally to closure with delivery proof. Every step is controlled, validated, and reported."**
