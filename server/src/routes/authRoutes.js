import { Router } from 'express';
import { getAuthenticatedPatient, loginPatient, registerPatient } from '../controllers/authController.js';
import { requirePatientAuth } from '../middleware/authMiddleware.js';

const router = Router();
router.post('/register', registerPatient);
router.post('/login', loginPatient);
router.get('/me', requirePatientAuth, getAuthenticatedPatient);

export default router;
