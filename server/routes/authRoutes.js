import { Router } from 'express';
import {
  changePassword,
  getCurrentUser,
  login,
  register,
} from '../controllers/authController.js';

export function createAuthRouter(authMiddleware) {
  const router = Router();

  router.post('/register', register);
  router.post('/login', login);
  router.get('/me', authMiddleware, getCurrentUser);
  router.put('/password', authMiddleware, changePassword);

  return router;
}
