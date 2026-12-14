export const splitTextIntoChunks = (
  text,
  chunkSize = 1000,
  overlap = 150
) => {
  if (typeof text !== "string" || !text.trim()) {
    return [];
  }

  if (chunkSize <= 0 || overlap >= chunkSize || overlap < 0) {
    throw new Error("Overlap must be smaller than chunk size");
  }

  const chunks = [];
  let start = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);

    const chunk = text.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end === text.length) break;

    start = end - overlap;
  }

  return chunks;
};