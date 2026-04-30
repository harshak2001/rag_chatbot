import { InferenceClient } from "@huggingface/inference";

const HF_MODEL = "BAAI/bge-small-en-v1.5";
const TARGET_DIMENSIONS = 1536;

const hfApiKey =
    process.env.HUGGINGFACE_API_KEY ?? process.env.HF_TOKEN ?? process.env.HUGGINGFACEHUB_API_TOKEN;

const client = new InferenceClient(hfApiKey);

function toEmbeddingVector(output: unknown): number[] {
    if (Array.isArray(output) && output.every((value) => typeof value === "number")) {
        return output;
    }

    if (
        Array.isArray(output) &&
        output.length > 0 &&
        Array.isArray(output[0]) &&
        (output[0] as unknown[]).every((value) => typeof value === "number")
    ) {
        return output[0] as number[];
    }

    throw new Error("Unexpected Hugging Face embedding response shape");
}

function l2Normalize(vector: number[]): number[] {
    const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));

    if (!Number.isFinite(norm) || norm === 0) {
        return vector;
    }

    return vector.map((value) => value / norm);
}

function toTargetDimensions(vector: number[], targetDimensions: number): number[] {
    if (vector.length === targetDimensions) {
        return l2Normalize(vector);
    }

    if (vector.length > targetDimensions) {
        return l2Normalize(vector.slice(0, targetDimensions));
    }

    const resized = new Array<number>(targetDimensions);
    for (let index = 0; index < targetDimensions; index++) {
        resized[index] = vector[index % vector.length];
    }

    return l2Normalize(resized);
}


// Generates one embedding vector for a single text input.
export async function generateEmbedding(text: string) {
    if (!hfApiKey) {
        throw new Error("Missing Hugging Face API token. Set HUGGINGFACE_API_KEY or HF_TOKEN.");
    }

    // Normalizes line breaks to spaces so semantic meaning is preserved in one line.
    const input = text.replace(/\n/g, " "); // Replace newlines with spaces for better embedding quality.

    const output = await client.featureExtraction({
        model: HF_MODEL,
        inputs: input,
    });

    // Returns the numeric embedding array.
    return toTargetDimensions(toEmbeddingVector(output), TARGET_DIMENSIONS);
}

// Generates embedding vectors for multiple text inputs in one request.
export async function generateEmbeddings(texts: string[]) {
    if (!hfApiKey) {
        throw new Error("Missing Hugging Face API token. Set HUGGINGFACE_API_KEY or HF_TOKEN.");
    }

    // Normalizes each text by replacing newlines with spaces.
    const inputs = texts.map((text) => text.replace(/\n/g, " ")); // Replace newlines with spaces for better embedding quality.

    const embeddings = await Promise.all(
        inputs.map(async (input) => {
            const output = await client.featureExtraction({
                model: HF_MODEL,
                inputs: input,
            });

            return toTargetDimensions(toEmbeddingVector(output), TARGET_DIMENSIONS);
        })
    );

    // Returns an array of embedding vectors.
    return embeddings;
}