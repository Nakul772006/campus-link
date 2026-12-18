import { Router } from 'express';
import {
  deleteLink,
  getAllLinks,
  getStats,
  shortenLink,
} from '../controllers/linkController';

const router = Router();

router.post('/shorten', shortenLink);
router.get('/links', getAllLinks);
router.get('/stats', getStats);
router.delete('/links/:id', deleteLink);

export default router;
