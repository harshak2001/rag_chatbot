CREATE TABLE "documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"content" text NOT NULL,
	"embedding" vector(1536) NOT NULL,
	"metadata" text
);
--> statement-breakpoint
CREATE INDEX "embedding_vector_index" ON "documents" USING hnsw ("embedding" vector_cosine_ops);