"use server";
import "pdf-parse/worker";
import { CanvasFactory } from "pdf-parse/worker";
import { getData } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";
import * as cheerio from "cheerio";
import { db, sql } from "@/lib/db/config";
import { documents } from "@/lib/db/schema";
import { count } from "drizzle-orm";
import { generateEmbeddings } from "@/lib/rag/embeddings";
import { textSplitter } from "@/lib/rag/chunking";

export async function processPdfFile(formData: FormData) {
  try {
    const file = formData.get("pdf") as File | null;

    if (!file) {
      return {
        success: false,
        error: "No PDF file provided",
      };
    }

    // Convert File to Buffer and extract text
    const bytes = await file.arrayBuffer();
    PDFParse.setWorker(getData())
    const parser = new PDFParse({ data: bytes, CanvasFactory });
    const data = await parser.getText();
    await parser.destroy();

    if (!data.text || data.text.trim().length === 0) {
      return {
        success: false,
        error: "No text found in PDF",
      };
    }

    // Chunk the text
    const chunks = await textSplitter.splitText(data.text);

    // Generate embeddings
    const embeddings = await generateEmbeddings(chunks);

    // Store in database
    const records = chunks.map((chunk: string, index: number) => ({
      content: chunk,
      embedding: embeddings[index],
    }));

    await db.insert(documents).values(records);

    // Force Postgres to update table statistics and flush the HNSW index so
    // the new vectors are immediately searchable. Without this, Neon's
    // serverless compute may return stale index data on the very next query.
    await sql`ANALYZE documents`;

    // Verify the rows are readable before reporting success — catches any
    // Neon cold-start / replication lag that could cause the first chat
    // query to see zero results.
    const [{ value: totalRows }] = await db.select({ value: count() }).from(documents);
    if (totalRows === 0) {
      return { success: false, error: "Data was inserted but is not yet readable — please try again in a moment." };
    }

    return {
      success: true,
      message: `Created ${records.length} searchable chunks (${totalRows} total in knowledge base)`,
    };
  } catch (error) {
    console.error("PDF processing error:", error);
    return {
      success: false,
      error: "Failed to process PDF",
    };
  }
}

export async function processUrl(url: string) {
  try {
    // Validate URL
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return { success: false, error: "Only http/https URLs are supported." };
    }

    // Fetch the page with a browser-like User-Agent to avoid bot blocks
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; RAGBot/1.0; +https://github.com/your/repo)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Failed to fetch URL: ${response.status} ${response.statusText}`,
      };
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) {
      return {
        success: false,
        error: `URL does not return HTML (got: ${contentType}). Only web pages are supported.`,
      };
    }

    const html = await response.text();

    // Extract readable text with cheerio — strip scripts, styles, navs, etc.
    const $ = cheerio.load(html);
    $("script, style, nav, footer, header, noscript, iframe, svg").remove();

    // Grab page title for metadata
    const title = $("title").text().trim() || parsed.hostname;

    // Prefer <main> / <article> / <body> fallback
    const bodyText =
      ($("main").text() || $("article").text() || $("body").text())
        .replace(/\s+/g, " ")
        .trim();

    if (!bodyText || bodyText.length < 100) {
      return {
        success: false,
        error: "Could not extract meaningful text from the page.",
      };
    }

    // Prepend the source URL so the model can cite it
    const fullText = `Source: ${url}\nTitle: ${title}\n\n${bodyText}`;

    // Chunk → embed → store (same pipeline as PDF)
    const chunks = await textSplitter.splitText(fullText);
    const embeddings = await generateEmbeddings(chunks);

    const records = chunks.map((chunk: string, i: number) => ({
      content: chunk,
      embedding: embeddings[i],
      metadata: JSON.stringify({ source: url, title }),
    }));

    await db.insert(documents).values(records);

    // Same post-insert flush as processPdfFile to ensure immediate searchability.
    await sql`ANALYZE documents`;

    return {
      chunks: records.length,
      message: `Indexed "${title}" — ${records.length} searchable chunks stored.`,
    };
  } catch (error) {
    console.error("URL processing error:", error);
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: `Failed to process URL: ${msg}` };
  }
}