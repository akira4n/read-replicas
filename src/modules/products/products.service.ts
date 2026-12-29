import {
  productsRepository,
  type UpdateProduct,
} from './products.repository.js';
import type {
  CreateProductPayload,
  QueryProductParams,
  UpdateProductPayload,
} from './products.validation.js';
import { type HttpError } from '../../shared/errors/http-error.js';

const create = async (payload: CreateProductPayload) => {
  const product = await productsRepository.create(payload);

  if (!product) {
    const error: HttpError = new Error('Failed to create product.');
    error.status = 500;
    throw error;
  }

  return product;
};

const getById = async (id: string) => {
  const product = await productsRepository.findById(id);

  if (!product) {
    const error: HttpError = new Error('Product not found.');
    error.status = 404;
    throw error;
  }

  return product;
};

const getAll = async ({ page, limit }: QueryProductParams) => {
  const offset = (page - 1) * limit;
  const { records, total } = await productsRepository.findAll(limit, offset);
  const totalPages = Math.ceil(total / limit);

  return {
    records,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

const update = async (id: string, payload: UpdateProductPayload) => {
  const product = await productsRepository.update(id, payload as UpdateProduct);

  if (!product) {
    const error: HttpError = new Error('Product not found.');
    error.status = 404;
    throw error;
  }

  return product;
};

const deleteById = async (id: string) => {
  const product = await productsRepository.deleteById(id);

  if (!product) {
    const error: HttpError = new Error('Product not found.');
    error.status = 404;
    throw error;
  }

  return product;
};

export const productsService = {
  create,
  getById,
  getAll,
  update,
  deleteById,
};
