import { Router } from 'express';
import * as userController from './user.controller.js';
import { authenticate } from '../../core/middleware/auth.middleware.js';
import { validateSchema } from '../../core/middleware/validate.middleware.js';
import { updateUserSchema } from './user.validation.js';

const router = Router();

// Get current user profile
router.get('/me', authenticate, userController.getCurrentUser);

// Update current user profile
router.patch('/me', 
    authenticate, 
    validateSchema(updateUserSchema),
    userController.updateCurrentUser
);

// Get user by ID (Admin only)
router.get('/:id', 
    authenticate, 
    userController.getUserById
);

// Get all users (Admin only)
router.get('/', 
    authenticate, 
    userController.getAllUsers
);

export const userRoutes = router;