package com.example.pmajay.services;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;

import com.example.pmajay.dto.ReportResponseDTO;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReportPdfService {

    private final Font titleFont =
            FontFactory.getFont(
                    FontFactory.HELVETICA_BOLD,
                    20,
                    new Color(30, 64, 175)
            );

    private final Font headingFont =
            FontFactory.getFont(
                    FontFactory.HELVETICA_BOLD,
                    13,
                    new Color(30, 64, 175)
            );

    private final Font normalFont =
            FontFactory.getFont(
                    FontFactory.HELVETICA,
                    11
            );


    public byte[] generatePdf(ReportResponseDTO report) {

        ByteArrayOutputStream output =
                new ByteArrayOutputStream();

        Document document = new Document(
                PageSize.A4,
                40, 40, 40, 40
        );

        try {

            PdfWriter.getInstance(document, output);

            document.open();


            // Report heading

            Paragraph title = new Paragraph(
                    "DIGI-SAMPARK SETU",
                    titleFont
            );

            title.setAlignment(Element.ALIGN_CENTER);

            document.add(title);

            Paragraph subtitle = new Paragraph(
                    report.getTitle(),
                    headingFont
            );

            subtitle.setAlignment(Element.ALIGN_CENTER);
            subtitle.setSpacingAfter(15);

            document.add(subtitle);


            // Report information

            addHeading(document, "Report Information");

            PdfPTable reportTable = createTable();

            addRow(reportTable, "Report ID",
                    report.getId());

            addRow(reportTable, "Report Type",
                    report.getReportType());

            addRow(reportTable, "Submission Date",
                    report.getSubmissionDate());

            addRow(reportTable, "Verification Status",
                    report.getStatus());

            document.add(reportTable);


            // Project information

            addHeading(document, "Project Information");

            PdfPTable projectTable = createTable();

            addRow(projectTable, "Scheme",
                    report.getSchemeName());

            addRow(projectTable, "Project",
                    report.getProjectName());

            addRow(projectTable, "Agency",
                    report.getAgencyName());

            addRow(projectTable, "State / UT",
                    report.getStateName());

            addRow(projectTable, "Location",
                    report.getLocation());

            addRow(projectTable, "Start Date",
                    report.getStartDate());

            addRow(projectTable, "Expected End Date",
                    report.getExpectedEndDate());

            addRow(projectTable, "Project Status",
                    report.getProjectStatus());

            document.add(projectTable);


            // Financial details

            addHeading(document, "Financial Summary");

            PdfPTable financialTable = createTable();

            addRow(financialTable, "Allocated Amount",
                    formatAmount(report.getAllocatedAmount()));

            addRow(financialTable, "Utilized Amount",
                    formatAmount(report.getUtilizedAmount()));

            addRow(financialTable, "Unutilized Amount",
                    formatAmount(report.getRemainingAmount()));

            addRow(financialTable, "Financial Progress",
                    report.getFinancialProgressPercentage() + "%");

            document.add(financialTable);

            document.add(new Paragraph(
                    "Unutilized amount is calculated before pending claims.",
                    normalFont
            ));


            // Physical progress

            addHeading(document, "Physical Progress");

            document.add(new Paragraph(
                    "Approved Progress: " +
                            report.getPhysicalProgressPercentage() + "%",
                    normalFont
            ));

            addHeading(document, "Work Completed");

            document.add(new Paragraph(
                    value(report.getWorkCompleted()),
                    normalFont
            ));

            addHeading(document, "Challenges / Delays");

            document.add(new Paragraph(
                    value(report.getChallenges()),
                    normalFont
            ));

            addHeading(document, "Additional Details");

            document.add(new Paragraph(
                    value(report.getDetails()),
                    normalFont
            ));


            // Verification information

            addHeading(document, "State Verification");

            PdfPTable verificationTable = createTable();

            addRow(verificationTable, "Status",
                    report.getStatus());

            addRow(verificationTable, "Reviewed By",
                    report.getReviewedBy());

            addRow(verificationTable, "Reviewed Date",
                    report.getReviewedDate());

            addRow(verificationTable, "Remarks",
                    report.getRemarks());

            document.add(verificationTable);


            // Footer

            Paragraph footer = new Paragraph(
                    "System-generated report based on saved project records.",
                    normalFont
            );

            footer.setAlignment(Element.ALIGN_CENTER);
            footer.setSpacingBefore(20);

            document.add(footer);

        } catch (Exception e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to generate report PDF",
                    e
            );

        } finally {

            if (document.isOpen()) {

                document.close();
            }
        }

        return output.toByteArray();
    }


    // Create common table

    private PdfPTable createTable() {

        PdfPTable table = new PdfPTable(2);

        table.setWidthPercentage(100);
        table.setSpacingAfter(8);

        return table;
    }


    // Add table row

    private void addRow(
            PdfPTable table,
            String label,
            Object value
    ) {

        PdfPCell labelCell = new PdfPCell(
                new Phrase(label, normalFont)
        );

        labelCell.setBackgroundColor(
                new Color(239, 246, 255)
        );

        labelCell.setPadding(7);

        PdfPCell valueCell = new PdfPCell(
                new Phrase(value(value), normalFont)
        );

        valueCell.setPadding(7);

        table.addCell(labelCell);
        table.addCell(valueCell);
    }


    // Add section heading

    private void addHeading(
            Document document,
            String text
    ) throws DocumentException {

        Paragraph heading = new Paragraph(
                text,
                headingFont
        );

        heading.setSpacingBefore(12);
        heading.setSpacingAfter(6);

        document.add(heading);
    }


    // Handle null values

    private String value(Object object) {

        return object == null
                ? "Not available"
                : object.toString();
    }


    // Format financial values

    private String formatAmount(BigDecimal amount) {

        return amount == null
                ? "INR 0.00"
                : "INR " + amount.toPlainString();
    }

}