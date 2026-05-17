import express from 'express';
import { deleteMealPlan, listMealPlans, upsertMealPlan } from '../controllers/mealPlanController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { mealPlanQuerySchema, mealPlanSchema } from '../utils/validators.js';

const router = express.Router();

router.use(protect);

router.get('/', validate(mealPlanQuerySchema, 'query'), listMealPlans);
router.post('/', validate(mealPlanSchema), upsertMealPlan);
router.delete('/:id', deleteMealPlan);

export default router;
