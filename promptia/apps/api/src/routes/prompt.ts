import { Router, type Router as RouterType } from 'express';
import { generateOptions, generatePrompt } from '../services/prompt-service';
import { validateBody } from '../middleware/validation';
import { GenerateOptionsSchema, GeneratePromptSchema } from '../schemas/prompt';
import type { PromptCategory } from '@promptia/shared';

export const promptRouter: RouterType = Router();

/**
 * POST /api/prompt/options
 * Generate context options based on user input
 */
promptRouter.post(
  '/options',
  validateBody(GenerateOptionsSchema),
  async (req, res, next) => {
    try {
      const { input, category } = req.body;
      const result = await generateOptions(input, category as PromptCategory);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/prompt/generate
 * Generate optimized prompt based on input and selections
 */
promptRouter.post(
  '/generate',
  validateBody(GeneratePromptSchema),
  async (req, res, next) => {
    try {
      const { input, category, selections } = req.body;
      const result = await generatePrompt(
        input,
        category as PromptCategory,
        selections || {}
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);
