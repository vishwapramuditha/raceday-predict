import jsPDF from 'jspdf';
import { PredictionResult } from './predictor';

export function generatePDFReport(
    raceName: string,
    circuitName: string,
    year: number,
    predictions: PredictionResult[]
) {
    const doc = new jsPDF();

    // Header
    doc.setFillColor(220, 38, 38);
    doc.rect(0, 0, 210, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('RACEDAY PREDICT', 105, 15, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('AI-Powered F1 Race Prediction Report', 105, 25, { align: 'center' });

    // Race Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`${raceName} Grand Prix ${year}`, 20, 55);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text(`Circuit: ${circuitName}`, 20, 62);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 68);

    // Podium Predictions
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('Podium Predictions', 20, 80);

    const podium = predictions.slice(0, 3);
    let yPos = 90;

    podium.forEach((p, i) => {
        const medals = ['1st', '2nd', '3rd'];
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text(`${medals[i]} Place: ${p.driver.full_name}`, 25, yPos);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`${p.driver.team_name} - ${p.winProbability.toFixed(1)}% Win Probability`, 25, yPos + 5);

        doc.setTextColor(0, 0, 0);
        yPos += 15;
    });

    // Full Field Table Header
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Full Field Analysis', 20, yPos + 10);

    yPos += 20;

    // Table Header
    doc.setFillColor(220, 38, 38);
    doc.rect(15, yPos - 5, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');

    doc.text('Pos', 20, yPos);
    doc.text('Driver', 35, yPos);
    doc.text('Team', 85, yPos);
    doc.text('Win %', 130, yPos);
    doc.text('Quali', 150, yPos);
    doc.text('FP Pace', 165, yPos);

    yPos += 8;

    // Table Rows
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');

    predictions.slice(0, 15).forEach((p, i) => {
        if (yPos > 270) {
            doc.addPage();
            yPos = 20;
        }

        // Alternating row colors
        if (i % 2 === 0) {
            doc.setFillColor(245, 245, 245);
            doc.rect(15, yPos - 4, 180, 7, 'F');
        }

        doc.setFontSize(9);
        doc.text(`P${i + 1}`, 20, yPos);
        doc.text(p.driver.full_name.substring(0, 20), 35, yPos);
        doc.text(p.driver.team_name.substring(0, 20), 85, yPos);
        doc.text(`${p.winProbability.toFixed(1)}%`, 130, yPos);
        doc.text(p.stats.qualiPos ? `P${p.stats.qualiPos}` : '-', 150, yPos);
        doc.text(p.stats.fpPace ? `${p.stats.fpPace.toFixed(3)}s` : '-', 165, yPos);

        yPos += 7;
    });

    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
            `Page ${i} of ${pageCount} | RaceDay Predict ${new Date().getFullYear()}`,
            105,
            290,
            { align: 'center' }
        );
    }

    // Save
    doc.save(`${raceName}_GP_${year}_Prediction_Report.pdf`);
}
