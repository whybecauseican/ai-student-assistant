import express from 'express';
import { verifyAuth } from '../middleware/verify-auth.js';
import { listBookmarks, createBookmark, deleteBookmark } from '../controllers/bookmark-controller.js';

const router = express.Router();

router.get('/', verifyAuth, listBookmarks);
router.post('/', verifyAuth, createBookmark);
router.delete('/:bookmarkId', verifyAuth, deleteBookmark);

export default router;

