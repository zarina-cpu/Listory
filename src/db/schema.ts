import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp("updated_at", { withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

export const lists = pgTable(
  "lists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    template: text("template").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    /** Unused since all lists share one colour; kept so older rows stay valid. */
    color: text("color").notNull().default(""),
    icon: text("icon").notNull(),
    position: integer("position").notNull().default(0),
    createdAt,
    updatedAt,
  },
  (t) => [index("lists_user_position_idx").on(t.userId, t.position)],
);

export const items = pgTable(
  "items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listId: uuid("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    title: text("title").notNull(),
    /** Replaced by `item_notes`; kept so notes written before that are never lost. */
    note: text("note").notNull().default(""),
    done: boolean("done").notNull().default(false),
    position: integer("position").notNull().default(0),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    /** AES-256-GCM ciphertext, never returned by list endpoints. */
    secret: text("secret"),
    createdAt,
    updatedAt,
  },
  (t) => [index("items_list_position_idx").on(t.listId, t.position)],
);

export const itemNotes = pgTable(
  "item_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    text: text("text").notNull(),
    createdAt,
    updatedAt,
  },
  (t) => [index("item_notes_item_idx").on(t.itemId)],
);

export const itemImages = pgTable(
  "item_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    key: text("key").notNull(),
    /** When it was last chosen as the main photo; the latest choice comes first. */
    mainAt: timestamp("main_at", { withTimezone: true }),
    createdAt,
  },
  (t) => [index("item_images_item_idx").on(t.itemId)],
);

export const habitChecks = pgTable(
  "habit_checks",
  {
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    day: date("day").notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.day] })],
);
