import { sql } from 'drizzle-orm';
import {
  pgTable,
  integer,
  uuid,
  varchar,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';

export const products = pgTable(
  'products',
  {
    id: uuid('id')
      .default(sql`uuidv7()`)
      .primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    stock: integer('stock').notNull().default(0),
    price: integer('price').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('products_name_idx').on(table.name),
    index('products_created_at_idx').on(table.createdAt),
  ],
);
