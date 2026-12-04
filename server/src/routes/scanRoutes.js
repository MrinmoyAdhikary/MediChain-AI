import { Router } from 'express';
import { analyzeScan, getCurrentPortalData } from '../controllers/scanController.js';

const router = Router();

router.get('/current', getCurrentPortalData);
router.post('/analyze', analyzeScan);

export default router;
