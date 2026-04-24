const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/dashboard/stats
  router.get('/stats', async (req, res) => {
    try {
      const [
        totalRequests,
        requestedCount,
        acceptedCount,
        totalTrips,
        consolidatedTrips,
        validatedTrips,
        exceptionTrips,
        approvedTrips,
        inProgressTrips,
        completedTrips,
        totalDeliveries,
        totalVendors,
        pendingExceptions,
      ] = await Promise.all([
        prisma.dispatchRequest.count(),
        prisma.dispatchRequest.count({ where: { status: 'REQUESTED' } }),
        prisma.dispatchRequest.count({ where: { status: 'ACCEPTED' } }),
        prisma.trip.count(),
        prisma.trip.count({ where: { status: 'CONSOLIDATED' } }),
        prisma.trip.count({ where: { status: 'VALIDATED' } }),
        prisma.trip.count({ where: { status: 'EXCEPTION' } }),
        prisma.trip.count({ where: { status: 'APPROVED' } }),
        prisma.trip.count({ where: { status: 'IN_PROGRESS' } }),
        prisma.trip.count({ where: { status: 'COMPLETED' } }),
        prisma.delivery.count(),
        prisma.vendor.count({ where: { isActive: true } }),
        prisma.exception.count({ where: { status: 'PENDING' } }),
      ]);

      // Average utilization
      const tripsWithUtil = await prisma.trip.findMany({
        where: { utilization: { not: null } },
        select: { utilization: true },
      });
      const avgUtilization = tripsWithUtil.length > 0
        ? Math.round(tripsWithUtil.reduce((sum, t) => sum + t.utilization, 0) / tripsWithUtil.length)
        : 0;

      // Total cost
      const completedTripsData = await prisma.trip.findMany({
        where: { status: 'COMPLETED' },
        select: { estimatedCost: true, actualCost: true },
      });
      const totalEstimatedCost = completedTripsData.reduce((s, t) => s + (t.estimatedCost || 0), 0);
      const totalActualCost = completedTripsData.reduce((s, t) => s + (t.actualCost || 0), 0);

      res.json({
        kpis: {
          totalRequests,
          requestedCount,
          acceptedCount,
          totalTrips,
          completedTrips,
          inProgressTrips,
          totalDeliveries,
          totalVendors,
          avgUtilization,
          pendingExceptions,
          totalEstimatedCost,
          totalActualCost,
        },
        pipeline: {
          requested: requestedCount,
          accepted: acceptedCount,
          consolidated: consolidatedTrips,
          validated: validatedTrips,
          exception: exceptionTrips,
          approved: approvedTrips,
          inProgress: inProgressTrips,
          completed: completedTrips,
        },
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET /api/dashboard/recent
  router.get('/recent', async (req, res) => {
    try {
      const [recentRequests, recentTrips] = await Promise.all([
        prisma.dispatchRequest.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { vendor: true, transporter: true, route: true, vehicleType: true },
        }),
        prisma.trip.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            transporter: true,
            route: true,
            vehicleType: true,
            stops: { include: { request: { include: { vendor: true } } } },
          },
        }),
      ]);
      res.json({ recentRequests, recentTrips });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
