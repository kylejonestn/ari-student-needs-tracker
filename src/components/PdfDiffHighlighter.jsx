/* ==========================================
   Aegis Gifted Tracker - PDF Diff Highlighter
   ========================================== */

import { useState, useRef, useEffect, useCallback } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { PDFDocument, rgb } from "pdf-lib";
import {
  FileText,
  Upload,
  Settings,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { extractPageTokens, computeChangedTokens, mergeHighlightBoxes } from "../utils/pdfDiff";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const SUFFIX_STORAGE_KEY = "pdfDiffHighlightSuffix";
const PREVIEW_SCALE = 1.35;

export default function PdfDiffHighlighter() {
  const [v1File, setV1File] = useState(null); // { name, size, bytes }
  const [v2File, setV2File] = useState(null);
  const [dragOver, setDragOver] = useState({ v1: false, v2: false });

  const [v2PdfDoc, setV2PdfDoc] = useState(null);
  const [highlightsByPage, setHighlightsByPage] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const [isComparing, setIsComparing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [statusText, setStatusText] = useState("Upload both PDFs to begin.");

  const [suffix, setSuffix] = useState(() => localStorage.getItem(SUFFIX_STORAGE_KEY) ?? "-highlighted");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const pdfCanvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const settingsRef = useRef(null);
  const v1InputRef = useRef(null);
  const v2InputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(SUFFIX_STORAGE_KEY, suffix);
  }, [suffix]);

  useEffect(() => {
    const handleDocClick = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("click", handleDocClick);
    return () => document.removeEventListener("click", handleDocClick);
  }, []);

  const runComparison = async (firstFile, secondFile) => {
    if (!firstFile || !secondFile) return;
    try {
      setIsComparing(true);
      setStatusText("Parsing PDFs and computing diff...");

      const v1Doc = await pdfjsLib.getDocument({ data: firstFile.bytes.slice() }).promise;
      const v2Doc = await pdfjsLib.getDocument({ data: secondFile.bytes.slice() }).promise;

      const v1AllTokens = [];
      for (let p = 1; p <= v1Doc.numPages; p++) {
        setStatusText(`Reading Version 1 page ${p} of ${v1Doc.numPages}...`);
        const pageTokens = await extractPageTokens(v1Doc, p);
        v1AllTokens.push(...pageTokens);
      }

      const v2AllTokens = [];
      for (let p = 1; p <= v2Doc.numPages; p++) {
        setStatusText(`Reading Version 2 page ${p} of ${v2Doc.numPages}...`);
        const pageTokens = await extractPageTokens(v2Doc, p);
        v2AllTokens.push(...pageTokens);
      }

      setStatusText("Comparing full document across pages...");
      const changedTokens = computeChangedTokens(v1AllTokens, v2AllTokens);

      const changedByPage = Array.from({ length: v2Doc.numPages }, () => []);
      for (const tok of changedTokens) {
        if (tok.pageNum >= 1 && tok.pageNum <= v2Doc.numPages) {
          changedByPage[tok.pageNum - 1].push(tok);
        }
      }

      const nextHighlights = [];
      let totalHighlights = 0;
      for (let i = 0; i < v2Doc.numPages; i++) {
        const merged = mergeHighlightBoxes(changedByPage[i]);
        nextHighlights.push(merged);
        totalHighlights += merged.length;
      }

      setV2PdfDoc(v2Doc);
      setTotalPages(v2Doc.numPages);
      setHighlightsByPage(nextHighlights);
      setCurrentPage(1);
      setStatusText(
        `Done! Found ${totalHighlights} highlighted region${totalHighlights === 1 ? "" : "s"} across ${v2Doc.numPages} page${v2Doc.numPages === 1 ? "" : "s"}.`
      );
    } catch (err) {
      console.error(err);
      setStatusText(`Error: ${err.message}`);
    } finally {
      setIsComparing(false);
    }
  };

  const handleFileLoad = async (file, slot) => {
    if (!file || (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))) {
      setStatusText("Please select a valid PDF file.");
      return;
    }
    const buf = await file.arrayBuffer();
    const payload = {
      name: file.name,
      size: file.size,
      bytes: new Uint8Array(buf),
    };

    const nextV1 = slot === "v1" ? payload : v1File;
    const nextV2 = slot === "v2" ? payload : v2File;

    if (slot === "v1") {
      setV1File(payload);
    } else {
      setV2File(payload);
    }

    setHighlightsByPage([]);
    setV2PdfDoc(null);

    if (nextV1 && nextV2) {
      await runComparison(nextV1, nextV2);
    } else {
      setStatusText(
        slot === "v1"
          ? "Upload Version 2 (Updated) PDF to compare."
          : "Upload Version 1 (Original) PDF to compare."
      );
    }
  };

  const handleClear = () => {
    setV1File(null);
    setV2File(null);
    setV2PdfDoc(null);
    setHighlightsByPage([]);
    setCurrentPage(1);
    setTotalPages(0);
    setStatusText("Upload both PDFs to begin.");
    if (v1InputRef.current) v1InputRef.current.value = "";
    if (v2InputRef.current) v2InputRef.current.value = "";
  };

  const renderPreviewPage = useCallback(
    async (doc, boxesList, pageNum) => {
      if (!doc || !pdfCanvasRef.current || !overlayCanvasRef.current) return;
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: PREVIEW_SCALE });

      const pdfCanvas = pdfCanvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      pdfCanvas.width = viewport.width;
      pdfCanvas.height = viewport.height;
      overlayCanvas.width = viewport.width;
      overlayCanvas.height = viewport.height;

      const ctx = pdfCanvas.getContext("2d");
      await page.render({ canvasContext: ctx, viewport }).promise;

      const oCtx = overlayCanvas.getContext("2d");
      oCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

      const boxes = boxesList[pageNum - 1] || [];
      oCtx.fillStyle = "rgba(250, 204, 21, 0.45)";
      for (const b of boxes) {
        const [x1, y1] = viewport.convertToViewportPoint(b.x, b.y);
        const [x2, y2] = viewport.convertToViewportPoint(b.x + b.width, b.y + b.height);
        const rx = Math.min(x1, x2);
        const ry = Math.min(y1, y2);
        const rw = Math.abs(x2 - x1);
        const rh = Math.abs(y2 - y1);
        oCtx.fillRect(rx, ry, rw, rh);
      }
    },
    []
  );

  useEffect(() => {
    if (v2PdfDoc && highlightsByPage.length > 0) {
      renderPreviewPage(v2PdfDoc, highlightsByPage, currentPage);
    }
  }, [v2PdfDoc, highlightsByPage, currentPage, renderPreviewPage]);

  const handleExport = async () => {
    if (!v2File || highlightsByPage.length === 0) return;
    try {
      setIsExporting(true);
      setStatusText("Generating highlighted PDF...");

      const pdfDoc = await PDFDocument.load(v2File.bytes);
      const pages = pdfDoc.getPages();

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const boxes = highlightsByPage[i] || [];
        for (const b of boxes) {
          page.drawRectangle({
            x: b.x,
            y: b.y,
            width: b.width,
            height: b.height,
            color: rgb(1, 0.92, 0.15),
            opacity: 0.4,
          });
        }
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const cleanSuffix = (suffix || "-highlighted").trim();
      const baseName = v2File.name.replace(/\.pdf$/i, "");
      const outName = `${baseName}${cleanSuffix}.pdf`;

      const a = document.createElement("a");
      a.href = url;
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setStatusText(`Downloaded ${outName}!`);
    } catch (err) {
      console.error(err);
      setStatusText(`Export error: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const currentBoxesCount = (highlightsByPage[currentPage - 1] || []).length;
  const canClear = Boolean(v1File || v2File || v2PdfDoc) && !isComparing && !isExporting;
  const canExport = highlightsByPage.length > 0 && !isExporting && !isComparing;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Header Panel */}
      <div
        className="glass-panel"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <h3 style={{ fontSize: "16px", display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <FileText size={18} color="var(--accent-purple)" />
            PDF Diff Highlighter
          </h3>
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            Compare two PDF versions, highlight additions &amp; changes in yellow, and export a new PDF.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", position: "relative" }} ref={settingsRef}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "11px",
              fontWeight: "600",
              backgroundColor: "var(--accent-emerald-light)",
              color: "var(--accent-emerald)",
              padding: "5px 10px",
              borderRadius: "999px",
            }}
          >
            <ShieldCheck size={14} />
            100% In-Browser • Private
          </span>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: "8px 10px" }}
            onClick={() => setSettingsOpen((prev) => !prev)}
            title="Output filename settings"
            aria-label="Output filename settings"
          >
            <Settings size={16} />
          </button>

          {settingsOpen && (
            <div
              className="glass-panel"
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                right: 0,
                width: "280px",
                zIndex: 30,
                padding: "16px",
                boxShadow: "var(--shadow-lg)",
                backgroundColor: "var(--bg-sidebar)",
              }}
            >
              <label
                htmlFor="pdf-suffix-input"
                style={{ display: "block", fontSize: "12px", fontWeight: "700", marginBottom: "6px", color: "var(--text-heading)" }}
              >
                Output Filename Suffix
              </label>
              <input
                id="pdf-suffix-input"
                type="text"
                className="input-field"
                value={suffix}
                onChange={(e) => setSuffix(e.target.value)}
                placeholder="-highlighted"
              />
              <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>
                Appended before <code>.pdf</code> (e.g. <code>doc-highlighted.pdf</code>). Saved automatically.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Upload Dropzones */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
        {[
          { key: "v1", title: "Version 1 (Original)", file: v1File },
          { key: "v2", title: "Version 2 (Updated)", file: v2File },
        ].map(({ key, title, file }) => {
          const isLoaded = Boolean(file);
          const isDragging = dragOver[key];
          return (
            <label
              key={key}
              className="glass-panel"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver((prev) => ({ ...prev, [key]: true }));
              }}
              onDragLeave={() => setDragOver((prev) => ({ ...prev, [key]: false }))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver((prev) => ({ ...prev, [key]: false }));
                handleFileLoad(e.dataTransfer.files[0], key);
              }}
              style={{
                cursor: "pointer",
                textAlign: "center",
                padding: "24px",
                border: isLoaded
                  ? "2px solid var(--accent-emerald)"
                  : isDragging
                  ? "2px dashed var(--accent-purple)"
                  : "2px dashed var(--border-color)",
                backgroundColor: isLoaded
                  ? "var(--accent-emerald-light)"
                  : isDragging
                  ? "var(--accent-purple-light)"
                  : undefined,
                transition: "var(--transition-fast)",
              }}
            >
              <input
                ref={key === "v1" ? v1InputRef : v2InputRef}
                type="file"
                accept="application/pdf"
                style={{ display: "none" }}
                onChange={(e) => handleFileLoad(e.target.files[0], key)}
              />
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "8px" }}>
                <Upload size={22} color={isLoaded ? "var(--accent-emerald)" : "var(--accent-purple)"} />
              </div>
              <h4 style={{ fontSize: "15px", marginBottom: "4px" }}>{title}</h4>
              <p style={{ fontSize: "12px", color: isLoaded ? "var(--text-heading)" : "var(--text-muted)", fontWeight: isLoaded ? "600" : "400" }}>
                {file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : "Drop PDF here or click to browse"}
              </p>
            </label>
          );
        })}
      </div>

      {/* Action Controls */}
      <div
        className="glass-panel"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "12px",
          padding: "14px 18px",
        }}
      >
        <button
          type="button"
          className="btn"
          disabled={!canExport}
          onClick={handleExport}
          style={{
            backgroundColor: "#eab308",
            color: "#0f172a",
            opacity: canExport ? 1 : 0.45,
            cursor: canExport ? "pointer" : "not-allowed",
          }}
        >
          <Download size={16} />
          {isExporting ? "Exporting..." : "Download Highlighted PDF"}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={!canClear}
          onClick={handleClear}
          style={{ opacity: canClear ? 1 : 0.45, cursor: canClear ? "pointer" : "not-allowed" }}
          title="Clear uploaded PDFs and comparison preview"
        >
          <Trash2 size={16} />
          Clear
        </button>

        <span style={{ marginLeft: "auto", fontSize: "13px", color: "var(--text-muted)" }}>{statusText}</span>
      </div>

      {/* Preview Panel */}
      {v2PdfDoc && highlightsByPage.length > 0 && (
        <div className="glass-panel" style={{ padding: "16px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "14px",
              paddingBottom: "12px",
              borderBottom: "1px solid var(--border-color)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: "6px 12px", fontSize: "13px" }}
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} />
                Prev
              </button>
              <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-heading)" }}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: "6px 12px", fontSize: "13px" }}
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>

            <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              {currentBoxesCount} highlighted region{currentBoxesCount === 1 ? "" : "s"} on this page
            </span>
          </div>

          <div style={{ overflow: "auto", textAlign: "center", padding: "8px 0" }}>
            <div
              style={{
                position: "relative",
                display: "inline-block",
                margin: "0 auto",
                boxShadow: "var(--shadow-md)",
                border: "1px solid var(--border-color)",
              }}
            >
              <canvas ref={pdfCanvasRef} style={{ display: "block" }} />
              <canvas
                ref={overlayCanvasRef}
                style={{
                  display: "block",
                  position: "absolute",
                  top: 0,
                  left: 0,
                  pointerEvents: "none",
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
