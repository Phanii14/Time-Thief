import { Router } from 'express';
import { fetchProfile, updateProfile } from '../controllers/profileController.js';

const router = Router();

router.get('/', fetchProfile);
router.put('/', updateProfile);

export default router;
