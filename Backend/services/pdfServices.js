
import { PDFParse } from "pdf-parse";
import { readFile } from "fs/promises";

export const extractPDFText = async (filePath) => {

    let parser;

    try {
        const pdfBuffer = await readFile(filePath);

        const pdfHeader = pdfBuffer.subarray(0, 5).toString();

        if (pdfHeader !== "%PDF-") {
            throw new Error("Invalid PDF file");
        }

        parser = new PDFParse({
            data: pdfBuffer
        });

        const result = await parser.getText();

        const extractedText = result.text
            .replace(/\r\n/g, "\n")
            .replace(/[ \t]+/g, " ")
            .trim();

        if (!extractedText) {
            throw new Error(
                "No readable text found. This PDF may be scanned."
            );
        }

        return {
            text: extractedText,
            totalPages: result.total
        };

    }
    finally {

        if (parser) {
            await parser.destroy();
        }

    }

};
