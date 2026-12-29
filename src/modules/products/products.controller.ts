import type { NextFunction, Request, Response } from 'express';
import { productsService } from './products.service.js';
import type {
  CreateProductPayload,
  ProductIdParams,
  QueryProductParams,
  UpdateProductPayload,
} from './products.validation.js';

const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await productsService.create(
      req.body as CreateProductPayload,
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as ProductIdParams;
    const result = await productsService.getById(id);

    res.status(200).json({
      success: true,
      message: 'Product fetched successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as unknown as QueryProductParams;
    const { records, meta } = await productsService.getAll(query);

    res.status(200).json({
      success: true,
      message: 'Products fetched successfully.',
      data: records,
      meta,
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as ProductIdParams;
    const result = await productsService.update(
      id,
      req.body as UpdateProductPayload,
    );

    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as ProductIdParams;
    const result = await productsService.deleteById(id);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const productsController = {
  create,
  getById,
  getAll,
  update,
  deleteById,
};
