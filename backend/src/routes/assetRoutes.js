import { Router } from 'express';
import * as assetController from '../controllers/assetController.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', assetController.list);
router.post('/', requireRole(['ADMIN', 'SECURITY_ENGINEER']), validateBody(assetController.createAssetSchema), assetController.create);
router.get('/:id', assetController.getOne);
router.patch('/:id', requireRole(['ADMIN', 'SECURITY_ENGINEER']), validateBody(assetController.updateAssetSchema), assetController.update);
router.delete('/:id', requireRole(['ADMIN']), assetController.remove);
router.post('/import-csv', requireRole(['ADMIN', 'SECURITY_ENGINEER']), assetController.importCSV);

export default router;
