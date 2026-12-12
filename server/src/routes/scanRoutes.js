import { Router } from 'express';
import { analyzeScan, getCurrentPortalData } from '../controllers/scanController.js';
import { requirePatientAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requirePatientAuth);
router.get('/current', getCurrentPortalData);
router.post('/analyze', analyzeScan);

export default router;
