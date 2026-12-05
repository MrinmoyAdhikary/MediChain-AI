import mongoose from 'mongoose';

/**
 * Return API health status including MongoDB connectivity.
 */
export function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'medichain-server',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
}
