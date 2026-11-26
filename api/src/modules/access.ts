import { AppError } from '../shared/errors.js';

/** Ownership rule: an operator manages their own trains (and the trips under them); admin manages all. */
export function assertCanManage(train: { operatorId: string } | null, user: Express.AuthUser) {
  if (!train) throw new AppError(404, 'Train not found', 'NOT_FOUND');
  if (user.role !== 'admin' && train.operatorId !== user.id) throw new AppError(403, 'You do not manage this train', 'FORBIDDEN');
}
