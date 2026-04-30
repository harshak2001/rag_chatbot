// src/lib/rag/search.ts
import { cosineDistance, desc, gt, sql, count } from "drizzle-orm";
import { db } from "../db/config";
import { documents } from "../db/schema";
import { generateEmbedding } from "./embeddings";

/**
 * Run a single vector similarity search against the documents table.
 */
async function vectorSearch(query: string, limit: number, threshold?: number) {
  // BGE models retrieve better with this instruction prefix on the query side.
  const retrievalQuery = `Represent this sentence for searching relevant passages: ${query}`;
  const embedding = await generateEmbedding(retrievalQuery);

  const similarity = sql<number>`1 - (${cosineDistance(
    documents.embedding,
    embedding,
  )})`;

  const base = db
    .select({ id: documents.id, content: documents.content, similarity })
    .from(documents)
    .orderBy(desc(similarity))
    .limit(limit);

  if (typeof threshold === "number") {
    const withThreshold = await db
      .select({ id: documents.id, content: documents.content, similarity })
      .from(documents)
      .where(gt(similarity, threshold))
      .orderBy(desc(similarity))
      .limit(limit);

    // If threshold yields enough results, use them; otherwise fall back to top-k.
    if (withThreshold.length >= Math.min(3, limit)) {
      return withThreshold;
    }
  }

  // Always await the base query so we return rows, not a query builder.
  return base;
}

/**
 * Search for similar documents using one or more queries.
 * Multiple queries are merged and de-duplicated by id so broad topics
 * (e.g. "summarise all hands") still get comprehensive coverage.
 */
export async function searchDocuments(
  query: string,
  limit: number = 12,
  threshold?: number,
  extraQueries?: string[],
  _isRetry = false,
) {
  const allQueries = [query, ...(extraQueries ?? [])];

  // Run all queries in parallel.
  const resultSets = await Promise.all(
    allQueries.map((q) => vectorSearch(q, limit, threshold)),
  );

  // Merge and de-duplicate by document id, keeping highest similarity score.
  const seen = new Map<
    number,
    { id: number; content: string; similarity: number }
  >();
  for (const set of resultSets) {
    for (const row of set) {
      const existing = seen.get(row.id);
      if (!existing || row.similarity > existing.similarity) {
        seen.set(
          row.id,
          row as { id: number; content: string; similarity: number },
        );
      }
    }
  }

  // Return merged results sorted by similarity, capped at limit.
  const results = [...seen.values()]
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);

  // If no results came back, check whether the table actually has rows.
  // If it does, the HNSW index may still be warming up after a fresh insert —
  // wait briefly and retry once before giving up.
  if (results.length === 0 && !_isRetry) {
    const [{ value: rowCount }] = await db
      .select({ value: count() })
      .from(documents);
    if (rowCount > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      return searchDocuments(query, limit, threshold, extraQueries, true);
    }
  }

  return results;
}
