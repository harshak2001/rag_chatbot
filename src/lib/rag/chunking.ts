import {RecursiveCharacterTextSplitter} from "@langchain/textsplitters";

// Function to split a long text into smaller chunks using LangChain's RecursiveCharacterTextSplitter.
export const textSplitter = new RecursiveCharacterTextSplitter({
    // Maximum number of characters in each chunk.
    chunkSize: 800,
    // Number of characters to overlap between chunks for better context retention.
    chunkOverlap: 120,
    // Separators to use when splitting text, in order of preference.
    separators: ["\n\n", "\n", " ", ""],
});