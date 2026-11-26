import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { writeLimiter } from '../../middlewares/rateLimit.js';
import { sendResponse } from '../../shared/response.js';
import { userService } from './user.service.js';

export const userRouter = Router();
userRouter.use(requireAuth);

userRouter.get('/me', async (req, res) => sendResponse(res, { data: await userService.me(req.user!.id) }));

userRouter.patch('/me', writeLimiter, async (req, res) => {
  sendResponse(res, { message: 'Profile updated', data: await userService.updateMe(req.user!.id, req.body ?? {}) });
});
