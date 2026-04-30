// Imports PostgreSQL column/table helpers from Drizzle ORM.
import { serial, text, vector, index, pgTable } from "drizzle-orm/pg-core";
// Auto-incrementing integer column type.
// Text/varchar-like column type.
// pgvector column type for storing embeddings.
// Index builder helper.
// Table definition helper for PostgreSQL.

// Defines the "documents" table and its schema.
export const documents = pgTable(
  // Physical table name in Postgres.
  "documents",
  {
    // Primary key: auto-incrementing document ID.
    id: serial("id").primaryKey(),
    // Raw document text/content to be searched or displayed.
    content: text("content").notNull(),
    // 1536-dim embedding vector used by the retrieval pipeline.
    embedding: vector("embedding", { dimensions: 1536 }).notNull(),
    // Optional metadata JSON/string payload (stored as text).
    metadata: text("metadata")
  },
  // Defines extra table-level objects such as indexes.
  (table) => [
    // HNSW vector index for fast similarity search using cosine distance.
    index("embedding_vector_index").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops")
    )
  ]
);

// Type for inserting new rows into the documents table.
export type InsertDocument = typeof documents.$inferInsert;
// Type representing a selected row from the documents table.
export type Document = typeof documents.$inferSelect;
