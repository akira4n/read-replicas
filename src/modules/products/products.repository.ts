import { db } from '../../infrastructure/database/index.js';
import { eq, count, desc } from 'drizzle-orm';
import { products } from '../../infrastructure/database/schema/product.schema.js';

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type UpdateProduct = Partial<NewProduct>;

const create = async (data: NewProduct) => {
  const [record] = await db.insert(products).values(data).returning();

  return record;
};

const findById = async (id: string) => {
  const [record] = await db.select().from(products).where(eq(products.id, id));

  return record ?? null;
};

const findAll = async (limit: number, offset: number) => {
  const [records, [totalResult]] = await Promise.all([
    db
      .select()
      .from(products)
      .orderBy(desc(products.createdAt), desc(products.id))
      .limit(limit)
      .offset(offset),
    db.select({ count: count() }).from(products),
  ]);

  return {
    records,
    total: totalResult?.count ?? 0,
  };
};

const update = async (id: string, data: UpdateProduct) => {
  const [record] = await db
    .update(products)
    .set(data)
    .where(eq(products.id, id))
    .returning();

  return record ?? null;
};

const deleteById = async (id: string) => {
  const [record] = await db
    .delete(products)
    .where(eq(products.id, id))
    .returning();

  return record ?? null;
};

export const productsRepository = {
  create,
  findById,
  findAll,
  update,
  deleteById,
};
