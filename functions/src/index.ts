import {onRequest} from "firebase-functions/v2/https";
import {setGlobalOptions} from "firebase-functions/v2";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import * as PDFDocument from "pdfkit";
import * as fs from "fs";

setGlobalOptions({
  maxInstances: 1,
});

admin.initializeApp();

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

export const generatePdf = onRequest(async (request, response) => {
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
    const filePath = `/tmp/${fileName}`;

    const writeStream = fs.createWriteStream(filePath);
    const doc = new PDFDocument({autoFirstPage: false});
    doc.pipe(writeStream);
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

    writeStream.on("finish", () => {
      response.setHeader("Content-Type", "application/pdf");
      response.setHeader(
        "Content-Disposition",
        `attachment; filename=${fileName}`
      );
      response.setHeader(
        "Access-Control-Expose-Headers",
        "Content-Disposition"
      );

      response.setHeader("Access-Control-Allow-Origin", "*");
      response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
      response.setHeader(
        "Access-Control-Allow-Headers",
        "Origin, X-Requested-With, Content-Type, Accept, Authorization"
      );

      response.sendFile(filePath);
      logger.info(`Successfully generating PDF - ${fileName}`);
    });
  } catch (error) {
    logger.error("Error generating PDF", error);
  }
});
