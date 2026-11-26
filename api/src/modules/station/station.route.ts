import { Router } from 'express';
import { sendResponse } from '../../shared/response.js';
import { optStr } from '../../shared/validate.js';
import { stationService } from './station.service.js';

/** Public list; admin CRUD lives under /admin/stations. */
export const stationRouter = Router();

stationRouter.get('/', async (req, res) => {
  sendResponse(res, { data: await stationService.list(optStr(req.query.q, 'Search', { max: 60 })) });
});
