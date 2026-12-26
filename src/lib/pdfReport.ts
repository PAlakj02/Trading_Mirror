import { jsPDF } from 'jspdf';
import type { ArchetypeBadge, BiasKey } from '../engine/scoring';
import { biasInsightText } from '../engine/insightText';
import { LEARN_TOPICS } from '../content/learnTopics';

export interface PdfReportData {
  /** Optional display name; empty means none was given. */
  playerName: string;
  badge: ArchetypeBadge;
  /** e.g. "one trading session (9:30 AM – 4:00 PM)" */
  sessionLabel: string;
  tradeCount: number;
  finalValue: number;
  portfolioReturnPct: number;
  marketReturnPct: number;
  scores: { key: BiasKey; label: string; icon: string; value: number | null }[];
  trades: { time: string; side: 'buy' | 'sell'; qty: number; ticker: string; price: number }[];
}

const MARGIN = 48;
const PAGE_WIDTH = 595; // A4 in points, portrait
const PAGE_HEIGHT = 842;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function newCursor() {
  return { y: MARGIN };
}

function ensureSpace(doc: jsPDF, cursor: { y: number }, needed: number) {
  if (cursor.y + needed > PAGE_HEIGHT - MARGIN) {
    doc.addPage();
    cursor.y = MARGIN;
  }
}

function heading(doc: jsPDF, cursor: { y: number }, text: string, size = 16) {
  ensureSpace(doc, cursor, size + 10);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(size);
  doc.setTextColor(28, 27, 24);
  doc.text(text, MARGIN, cursor.y);
  cursor.y += size * 1.1;
}

function paragraph(doc: jsPDF, cursor: { y: number }, text: string, size = 10, color: [number, number, number] = [110, 106, 94]) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(size);
  doc.setTextColor(...color);
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH);
  lines.forEach((line: string) => {
    ensureSpace(doc, cursor, size + 4);
    doc.text(line, MARGIN, cursor.y);
    cursor.y += size + 4;
  });
}

function divider(doc: jsPDF, cursor: { y: number }) {
  ensureSpace(doc, cursor, 14);
  cursor.y += 4;
  doc.setDrawColor(227, 223, 210);
  doc.line(MARGIN, cursor.y, PAGE_WIDTH - MARGIN, cursor.y);
  cursor.y += 14;
}

export function buildReportPdf(data: PdfReportData): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const cursor = newCursor();

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(47, 90, 130);
  doc.text('Trade of Mind', MARGIN, cursor.y);
  cursor.y += 26;
  if (data.playerName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(28, 27, 24);
    doc.text(`Prepared for ${data.playerName}`, MARGIN, cursor.y);
    cursor.y += 20;
  }
  paragraph(doc, cursor, `Behavior report, ${data.tradeCount} trades in ${data.sessionLabel}. This report is about how you played, not how much you made.`);
  divider(doc, cursor);

  // Trading personality
  heading(doc, cursor, `Trading Personality: ${data.badge.name}`);
  paragraph(doc, cursor, data.badge.description);
  cursor.y += 6;

  // Season summary (informational only)
  heading(doc, cursor, 'Season Summary (informational only)', 12);
  paragraph(
    doc,
    cursor,
    `Final portfolio value: $${Math.round(data.finalValue).toLocaleString()}   |   Your return: ${data.portfolioReturnPct.toFixed(1)}%   |   Market return: ${data.marketReturnPct.toFixed(1)}%`,
  );
  divider(doc, cursor);

  // Behavior scores
  heading(doc, cursor, 'Behavior Scores');
  data.scores.forEach((s) => {
    ensureSpace(doc, cursor, 34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(28, 27, 24);
    const scoreLabel = s.value == null ? 'Not enough data' : `${Math.round(s.value)}/100`;
    doc.text(`${s.label}: ${scoreLabel}`, MARGIN, cursor.y);
    cursor.y += 14;
    paragraph(doc, cursor, biasInsightText(s.key, s.value), 9.5);
    cursor.y += 4;
  });
  divider(doc, cursor);

  // Trading timeline
  heading(doc, cursor, 'Trading Timeline');
  if (data.trades.length === 0) {
    paragraph(doc, cursor, 'No trades were made this session.');
  } else {
    data.trades.forEach((t) => {
      ensureSpace(doc, cursor, 14);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(110, 106, 94);
      const verb = t.side === 'buy' ? 'Bought' : 'Sold';
      doc.text(`${t.time}, ${verb} ${t.qty} sh of ${t.ticker} @ $${t.price.toFixed(2)}`, MARGIN, cursor.y);
      cursor.y += 13;
    });
  }
  divider(doc, cursor);

  // Educational tips
  heading(doc, cursor, 'Educational Tips');
  LEARN_TOPICS.forEach((topic) => {
    ensureSpace(doc, cursor, 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 27, 24);
    doc.text(topic.name, MARGIN, cursor.y);
    cursor.y += 13;
    paragraph(doc, cursor, topic.explanation, 9);
    cursor.y += 4;
  });

  return doc;
}

export function downloadReportPdf(data: PdfReportData) {
  const doc = buildReportPdf(data);
  doc.save(reportFileName(data.playerName, 'pdf'));
}

/** e.g. "trade-of-mind-report-aarav.pdf", or the plain name when none was given. */
export function reportFileName(playerName: string, ext: string): string {
  const slug = playerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `trade-of-mind-report${slug ? `-${slug}` : ''}.${ext}`;
}
