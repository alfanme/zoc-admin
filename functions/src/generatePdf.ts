import {onRequest} from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as PDFDocument from "pdfkit";
import {admin} from "./firebase";
import {isLoggedIn} from "./requireLogin";

interface Content {
    recipientName: string;
    recipientPhone: string;
    recipientAddress: string;
    senderName: string;
    senderPhone: string;
    senderDetails?: string;
}

/**
 * Converts millimeters (mm) to points.
 *
 * @param {number} mm - The value in millimeters to be converted.
 * @return {number} The converted value in points.
 */
function mmToPoints(mm: number): number {
  const conversionFactor = 2.83464567; // Conversion factor from mm to points
  const points = mm * conversionFactor;
  return points;
}

export const generatePdf = onRequest({
  maxInstances: 1,
}, async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.setHeader(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );

  // Browsers send this check, without the login, before the real request.
  if (request.method === "OPTIONS") {
    response.status(204).send("");
    return;
  }

  if (!await isLoggedIn(request)) {
    response.status(401).send("Login required");
    return;
  }

  try {
    const firestore = admin.firestore();
    const querySnapshots = await firestore.collection("terpilih").get();

    const contents: Content[] = [];

    querySnapshots.docs.forEach((doc) => {
      const data = doc.data();

      contents.push(
        ...Array<Content>(data.jumlah).fill({
          recipientName: data.penerima.nama,
          recipientPhone: data.penerima.hp,
          recipientAddress: data.penerima.alamat,
          senderName: data.pengirim.nama,
          senderPhone: data.pengirim.hp,
          senderDetails: data.pengirim.keterangan,
        })
      );
    });

    const titleFontSize = 8;
    const contentFontSize = 10;
    const pageWidth = mmToPoints(76);
    const pageHeight = mmToPoints(76);
    const margin = mmToPoints(4);
    const bothMargins = 2 * margin;
    const borderWidth = 1;
    const lineGap = 2;
    const boldFont = "Helvetica-Bold";
    const regularFont = "Helvetica";

    const fileName = `${new Date().getTime()}-zoc-admin.pdf`;

    const doc = new PDFDocument({autoFirstPage: false});
    const chunks: Buffer[] = [];
    const finished = new Promise<void>((resolve, reject) => {
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", resolve);
      doc.on("error", reject);
    });
    doc.lineGap(lineGap);

    contents.forEach((content) => {
      const recipientContent = `${content.recipientName}
            HP. ${content.recipientPhone}
            ${content.recipientAddress}`.replace(/^( *)/gm, "")
        .toUpperCase();

      const senderContent =`${content.senderName}
            ${content.senderPhone}
            ${content.senderDetails ?? ""}`.replace(/^( *)/gm, "")
        .toUpperCase();

      const titleHeight = doc.font(boldFont)
        .fontSize(titleFontSize)
        .heightOfString("TITLE", {
          width: pageWidth - bothMargins,
        });

      const lineHeight = doc.currentLineHeight();

      const recipientContentHeight = doc.font(regularFont)
        .fontSize(contentFontSize)
        .heightOfString(recipientContent, {
          width: pageWidth - bothMargins,
        });

      const senderContentHeight = doc.font(regularFont)
        .fontSize(contentFontSize)
        .heightOfString(senderContent, {
          width: pageWidth - bothMargins,
        });


      const contentHeight =
        titleHeight +
        recipientContentHeight +
        lineHeight +
        titleHeight +
        senderContentHeight +
        bothMargins +
        borderWidth;

      doc.addPage({size: [pageWidth, pageHeight], margin});

      doc.rect(
        margin / 2,
        margin / 2,
        pageWidth - margin,
        contentHeight - margin
      )
        .lineWidth(borderWidth)
        .stroke("black");

      doc.font(boldFont).fontSize(titleFontSize).text("PENERIMA");
      doc.font(regularFont).fontSize(contentFontSize).text(recipientContent);
      doc.moveDown();
      doc.font(boldFont).fontSize(titleFontSize).text("PENGIRIM");
      doc.font(regularFont).fontSize(contentFontSize).text(senderContent);
    });

    doc.end();
    await finished;

    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Cache-Control", "no-store");
    response.setHeader(
      "Content-Disposition",
      `attachment; filename=${fileName}`
    );
    response.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
    response.send(Buffer.concat(chunks));
    logger.info(`Successfully generating PDF - ${fileName}`);
  } catch (error) {
    logger.error("Error generating PDF", error);
    response.status(500).send("Could not generate the PDF");
  }
});
