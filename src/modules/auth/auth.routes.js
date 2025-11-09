import { Router } from 'express';
import * as authController from './auth.controller.js';
import { validateSchema } from '../../core/middleware/validate.middleware.js';
import { loginSchema, registerSchema } from './auth.validation.js';

const router = Router();

router.post('/register', validateSchema(registerSchema), authController.register);
router.post('/login', validateSchema(loginSchema), authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);

export const authRoutes = router