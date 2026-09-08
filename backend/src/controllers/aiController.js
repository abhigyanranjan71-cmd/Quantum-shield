import { z } from 'zod';
import * as aiService from '../services/aiService.js';

export const explainSchema = z.object({
  assetName: z.string().default('Cryptographic Asset'),
  algorithm: z.string().min(1, 'Algorithm is required'),
  useCase: z.string().default('key_establishment'),
  sensitivity: z.string().default('High'),
  confidentialityYears: z.number().default(10),
  exposure: z.string().default('Internet-facing'),
  score: z.number().default(90),
  severity: z.string().default('Critical')
});

export async function explainFinding(req, res, next) {
  try {
    const result = await aiService.generateAIExplanation(req.body);
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
}
