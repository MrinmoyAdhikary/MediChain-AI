/**
 * Return API health status.
 */
export function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'medichain-server',
    timestamp: new Date().toISOString(),
  });
}
