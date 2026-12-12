import { Router } from 'express';
import { getHealth } from '../controllers/healthController.js';
import scanRoutes from './scanRoutes.js';
import authRoutes from './authRoutes.js';

const router = Router();

router.get('/health', getHealth);
router.use('/auth', authRoutes);
router.use('/scans', scanRoutes);

// Future module routes:
// router.use('/patients', patientRoutes);
// router.use('/doctors', doctorRoutes);

export default router;
