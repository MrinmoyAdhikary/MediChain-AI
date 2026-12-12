import jwt from 'jsonwebtoken';
import Patient from '../models/Patient.js';

export async function requirePatientAuth(req, res, next) {
  try {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      res.status(401);
      throw new Error('Authentication is required.');
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'patient') {
      res.status(403);
      throw new Error('Patient access is required.');
    }

    const patient = await Patient.findById(payload.sub).lean();
    if (!patient) {
      res.status(401);
      throw new Error('This account no longer exists.');
    }

    req.patient = patient;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      res.status(401);
      return next(new Error('Your session has expired. Please sign in again.'));
    }
    return next(error);
  }
}
