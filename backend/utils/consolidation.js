/**
 * 🧠 Consolidation Engine
 * Groups dispatch requests into optimized trips based on:
 * - Same / nearby route
 * - Time window overlap
 * - Vehicle capacity constraints
 */

const VEHICLE_TYPES = [
  { type: '1T', capacity: 1, costPerKm: 15 },
  { type: '3T', capacity: 3, costPerKm: 25 },
  { type: '5T', capacity: 5, costPerKm: 35 },
  { type: '10T', capacity: 10, costPerKm: 50 },
];

// Time window buckets (hours)
const TIME_BUCKETS = [
  { label: '8AM-11AM', start: 8, end: 11 },
  { label: '11AM-2PM', start: 11, end: 14 },
  { label: '2PM-5PM', start: 14, end: 17 },
  { label: '5PM-8PM', start: 17, end: 20 },
];

/**
 * Parse time window string to bucket
 */
function getTimeBucket(timeWindow) {
  if (!timeWindow) return TIME_BUCKETS[1]; // default 11AM-2PM
  const found = TIME_BUCKETS.find(b => b.label === timeWindow);
  return found || TIME_BUCKETS[1];
}

/**
 * Select optimal vehicle type for a given total weight
 */
function selectVehicleType(totalWeight) {
  // Pick the smallest vehicle that fits the load
  for (const v of VEHICLE_TYPES) {
    if (v.capacity >= totalWeight) {
      return v;
    }
  }
  // If exceeds max, use largest
  return VEHICLE_TYPES[VEHICLE_TYPES.length - 1];
}

/**
 * Calculate estimated cost for a trip
 */
function estimateCost(vehicleType, numStops) {
  const vehicle = VEHICLE_TYPES.find(v => v.type === vehicleType);
  if (!vehicle) return 0;
  const avgDistancePerStop = 25; // km estimate
  return vehicle.costPerKm * avgDistancePerStop * numStops;
}

/**
 * Calculate cost savings from consolidation
 */
function calculateSavings(requests, consolidatedTrips) {
  // Cost if each request had a separate truck
  let individualCost = 0;
  requests.forEach(req => {
    const vehicle = selectVehicleType(req.quantity);
    individualCost += estimateCost(vehicle.type, 1);
  });

  // Cost of consolidated trips
  let consolidatedCost = 0;
  consolidatedTrips.forEach(trip => {
    consolidatedCost += estimateCost(trip.vehicleType, trip.stops.length);
  });

  return {
    individualCost,
    consolidatedCost,
    savings: individualCost - consolidatedCost,
    savingsPercent: ((individualCost - consolidatedCost) / individualCost * 100).toFixed(1),
  };
}

/**
 * Main consolidation function
 * Groups pending requests into optimized trip plans
 */
function consolidateRequests(requests) {
  if (!requests || requests.length === 0) return [];

  // Step 1: Group by route
  const routeGroups = {};
  requests.forEach(req => {
    const route = req.vendor?.route || req.route || 'Unknown';
    if (!routeGroups[route]) {
      routeGroups[route] = [];
    }
    routeGroups[route].push(req);
  });

  // Step 2: Within each route, group by time bucket
  const trips = [];
  let tripCounter = 1;

  Object.entries(routeGroups).forEach(([route, routeRequests]) => {
    // Sub-group by time window
    const timeGroups = {};
    routeRequests.forEach(req => {
      const bucket = getTimeBucket(req.timeWindow);
      const key = bucket.label;
      if (!timeGroups[key]) {
        timeGroups[key] = [];
      }
      timeGroups[key].push(req);
    });

    // Step 3: For each time group, create trips respecting capacity
    Object.entries(timeGroups).forEach(([timeWindow, timeRequests]) => {
      let currentTrip = [];
      let currentWeight = 0;

      // Sort by quantity descending for better bin packing
      const sorted = [...timeRequests].sort((a, b) => b.quantity - a.quantity);

      sorted.forEach(req => {
        const vehicle = selectVehicleType(currentWeight + req.quantity);

        if (currentWeight + req.quantity <= vehicle.capacity) {
          currentTrip.push(req);
          currentWeight += req.quantity;
        } else {
          // Finalize current trip and start new one
          if (currentTrip.length > 0) {
            const selectedVehicle = selectVehicleType(currentWeight);
            const utilization = (currentWeight / selectedVehicle.capacity * 100).toFixed(1);

            trips.push({
              tripNumber: `TRIP-${String(tripCounter).padStart(3, '0')}`,
              route,
              timeWindow,
              vehicleType: selectedVehicle.type,
              vehicleCapacity: selectedVehicle.capacity,
              totalWeight: currentWeight,
              utilization: parseFloat(utilization),
              estimatedCost: estimateCost(selectedVehicle.type, currentTrip.length),
              stops: currentTrip.map((r, i) => ({
                requestId: r.id,
                request: r,
                sequence: i + 1,
              })),
            });
            tripCounter++;
          }

          // Start new trip with current request
          currentTrip = [req];
          currentWeight = req.quantity;
        }
      });

      // Don't forget the last trip
      if (currentTrip.length > 0) {
        const selectedVehicle = selectVehicleType(currentWeight);
        const utilization = (currentWeight / selectedVehicle.capacity * 100).toFixed(1);

        trips.push({
          tripNumber: `TRIP-${String(tripCounter).padStart(3, '0')}`,
          route,
          timeWindow,
          vehicleType: selectedVehicle.type,
          vehicleCapacity: selectedVehicle.capacity,
          totalWeight: currentWeight,
          utilization: parseFloat(utilization),
          estimatedCost: estimateCost(selectedVehicle.type, currentTrip.length),
          stops: currentTrip.map((r, i) => ({
            requestId: r.id,
            request: r,
            sequence: i + 1,
          })),
        });
        tripCounter++;
      }
    });
  });

  return trips;
}

module.exports = {
  consolidateRequests,
  selectVehicleType,
  estimateCost,
  calculateSavings,
  VEHICLE_TYPES,
  TIME_BUCKETS,
};
