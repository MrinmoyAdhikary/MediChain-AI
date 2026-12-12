import crypto from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import Patient from '../models/Patient.js';

const scrypt = promisify(crypto.scrypt);
const TOKEN_DURATION = '7d';

function publicPatient(patient) {
  return {
    id: patient._id.toString(),
    patientId: patient.patientId,
    firstName: patient.firstName,
    lastName: patient.lastName,
    name: `${patient.firstName} ${patient.lastName}`,
    email: patient.email,
  };
}

function createToken(patient) {
  if (!process.env.JWT_SECRET) {
    throw new Error('Server JWT_SECRET is not configured.');
  }
  return jwt.sign({ sub: patient._id.toString(), role: 'patient' }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_DURATION,
  });
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await scrypt(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

async function passwordMatches(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derivedKey = await scrypt(password, salt, 64);
  return crypto.timingSafeEqual(derivedKey, Buffer.from(key, 'hex'));
}

function validateRegistration(body) {
  const fields = ['firstName', 'lastName', 'phone', 'email', 'dateOfBirth', 'gender', 'password'];
  if (fields.some((field) => !String(body[field] || '').trim())) return 'Please complete every field.';
  if (!/^\S+@\S+\.\S+$/.test(body.email)) return 'Please enter a valid email address.';
  if (body.password.length < 8) return 'Password must contain at least 8 characters.';
  if (Number.isNaN(new Date(body.dateOfBirth).getTime())) return 'Please enter a valid date of birth.';
  return null;
}

export async function registerPatient(req, res, next) {
  try {
    if (!process.env.JWT_SECRET) {
      res.status(500);
      throw new Error('Server JWT_SECRET is not configured.');
    }
    const message = validateRegistration(req.body || {});
    if (message) {
      res.status(400);
      throw new Error(message);
    }

    const { firstName, lastName, phone, email, dateOfBirth, gender, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    if (await Patient.exists({ email: normalizedEmail })) {
      res.status(409);
      throw new Error('An account already exists for this email address.');
    }

    const patient = await Patient.create({
      patientId: `MC-${crypto.randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`,
      firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim(),
      email: normalizedEmail, dateOfBirth, gender, passwordHash: await hashPassword(password),
    });
    return res.status(201).json({ token: createToken(patient), patient: publicPatient(patient), expiresIn: TOKEN_DURATION });
  } catch (error) {
    return next(error);
  }
}

export async function loginPatient(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      res.status(400);
      throw new Error('Email and password are required.');
    }
    const patient = await Patient.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!patient || !(await passwordMatches(password, patient.passwordHash))) {
      res.status(401);
      throw new Error('Incorrect email or password.');
    }
    return res.json({ token: createToken(patient), patient: publicPatient(patient), expiresIn: TOKEN_DURATION });
  } catch (error) {
    return next(error);
  }
}

export function getAuthenticatedPatient(req, res) {
  return res.json({ patient: publicPatient(req.patient) });
}
