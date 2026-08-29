import { Router, Request, Response } from 'express';
import { runFutureRiskSimulation } from '../engine/simulatorEngine.js';

const router = Router();

// POST /api/simulator
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      algorithm = 'RSA-2048',
      keySize = 2048,
      sensitivity = 'high',
      lifetime = '10-20 years',
      confidentialityLifetime,
      exposure = 'internal',
      exposureLevel
    } = req.body;

    const simulationInput = {
      algorithm,
      keySize: Number(keySize) || 2048,
      sensitivity: (sensitivity || 'high').toString(),
      lifetime: (confidentialityLifetime || lifetime || '10-20 years').toString(),
      exposure: (exposureLevel || exposure || 'internal').toString()
    };

    const result = runFutureRiskSimulation(simulationInput);

    res.json({
      success: true,
      data: result
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'SIMULATION_ERROR', message: err.message || 'Failed to execute future risk simulation.' }
    });
  }
});

export default router;
