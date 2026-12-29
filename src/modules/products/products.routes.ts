import express from 'express';
import { productsController } from './products.controller.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  productIdSchema,
  queryProductSchema,
  createProductSchema,
  updateProductSchema,
} from './products.validation.js';
const router = express.Router();

router.get(
  '/',
  validate(queryProductSchema, 'query'),
  productsController.getAll,
);

router.get(
  '/:id',
  validate(productIdSchema, 'params'),
  productsController.getById,
);

router.post(
  '/',
  validate(createProductSchema, 'body'),
  productsController.create,
);

router.patch(
  '/:id',
  validate(productIdSchema, 'params'),
  validate(updateProductSchema, 'body'),
  productsController.update,
);

router.delete(
  '/:id',
  validate(productIdSchema, 'params'),
  productsController.deleteById,
);

export default router;
