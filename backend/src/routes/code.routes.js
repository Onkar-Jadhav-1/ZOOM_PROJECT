import express from 'express';
import { executeCode, savePDF, getUserPDFs } from '../controllers/code.controller.js';
import multer from 'multer';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/execute', executeCode);
router.post('/save-pdf', upload.single('pdf'), savePDF);
router.get('/user-pdfs/:username', getUserPDFs);

export default router;