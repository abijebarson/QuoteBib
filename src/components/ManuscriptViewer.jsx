import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { motion, AnimatePresence } from 'framer-motion';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

// Polyfill Promise.try if not present in current browser environment
if (typeof Promise.try !== 'function') {
  Promise.try = function (fn, ...args) {
    return new Promise((resolve) => resolve(fn(...args)));
  };
}

// Icons
const IconUpload = ({ className = "w-5 h-5" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
);
const IconFileText = ({ className = "w-5 h-5" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>
);
const IconZoomIn = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
);
const IconZoomOut = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
);
const IconFitWidth = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3"/>
    <path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/>
    <line x1="7" y1="12" x2="17" y2="12"/>
    <polyline points="10 9 7 12 10 15"/>
    <polyline points="14 9 17 12 14 15"/>
  </svg>
);
const IconChevronLeft = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
);
const IconChevronRight = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
);
const IconExternalLink = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
);
const IconQuote = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/></svg>
);
const IconCheck = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
);
const IconTrash = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
);
const IconCopy = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
);

// Preceding author regex to capture author(s) preceding citation brackets (e.g. "Ji [1995a]", "Pagels [1966]", "Kobzarev and Okun [1962]")
const AUTHOR_BEFORE_REGEX = /(?:(?:(?:(?:van(?:\s+der)?|von|de(?:\s+la)?|del|di|da)\s+)?[A-Z\u00C0-\u024F][a-zA-Z\u00C0-\u024F\.\-]+(?:\s+et\s+al\.?)?(?:\s+(?:and|&)\s+(?:(?:van(?:\s+der)?|von|de(?:\s+la)?|del|di|da)\s+)?[A-Z\u00C0-\u024F][a-zA-Z\u00C0-\u024F\.\-]+)?))\s*$/;

// Matches bracketed or parenthesized citation tokens e.g. [1995a], [1995a, b], [1], [Einstein1905], (1995a)
const BRACKET_CITATION_REGEX = /(?:\[([^\]\n]+)\]|\(([^)\n]+)\))/g;

function normalizeStr(s) {
  if (!s) return '';
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function extractSurnames(authorStr) {
  if (!authorStr) return [];
  const cleaned = authorStr.replace(/[{}]/g, '');
  return cleaned.split(/\s+and\s+/i).map(author => {
    const trimmed = author.trim();
    if (trimmed.includes(',')) {
      return normalizeStr(trimmed.split(',')[0]);
    }
    const parts = trimmed.split(/\s+/).filter(Boolean);
    return normalizeStr(parts[parts.length - 1]);
  }).filter(Boolean);
}

function extractYearsFromBracket(content) {
  if (!content) return [];
  const fullYears = content.match(/\b(?:18|19|20)\d{2}[a-z]?\b/g) || [];
  if (fullYears.length > 0) {
    const baseYear = fullYears[0].slice(0, 4);
    const parts = content.split(/[\s,]+/);
    const result = new Set(fullYears);
    parts.forEach(p => {
      if (/^[a-z]$/i.test(p)) {
        result.add(baseYear + p.toLowerCase());
      }
    });
    return Array.from(result);
  }
  return [];
}

// Parse numeric citation content like "1", "1, 2", "1-3", "1–3", "1, 4-6" into an array of integers
function parseNumericCitation(content) {
  if (!content) return null;
  const clean = content.trim();
  // Must only contain digits, spaces, commas, hyphens, or unicode en/em-dashes
  if (!/^[\d\s,\-\u2013\u2014]+$/.test(clean)) return null;

  const parts = clean.split(/[\s,]+/);
  const numbers = [];

  for (const part of parts) {
    if (!part) continue;
    // Check range like 1-3 or 1–3
    const rangeMatch = part.match(/^(\d+)[\-\u2013\u2014](\d+)$/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      if (start <= end && end - start < 40) {
        for (let i = start; i <= end; i++) {
          numbers.push(i);
        }
      }
    } else if (/^\d+$/.test(part)) {
      numbers.push(parseInt(part, 10));
    } else {
      return null;
    }
  }

  return numbers.length > 0 ? Array.from(new Set(numbers)) : null;
}

// Score a QuoteBib reference entry against an entry in the manuscript's reference section
function scoreRefAgainstText(ref, text) {
  if (!ref || !text) return 0;
  const normText = text.toLowerCase();
  let score = 0;

  // Year check (4 digits)
  const yr = ref.fields?.year ? String(ref.fields.year).slice(0, 4) : "";
  if (yr && normText.includes(yr)) {
    score += 4;
    // Suffix check e.g. 1995a vs 1995b
    const suffixMatch = ref.citationKey ? ref.citationKey.match(/\d{4}([a-z])/i) : null;
    if (suffixMatch) {
      const suffix = suffixMatch[1].toLowerCase();
      if (normText.includes(yr + suffix) || normText.includes(yr + " " + suffix)) {
        score += 10;
      }
    }
  }

  // Author surnames check
  const authorWords = (ref.fields?.author || "").replace(/[{}]/g, "").split(/\s+and\s+|\s+/i).filter(w => w.length > 2);
  authorWords.forEach(w => {
    const cleanW = w.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (cleanW && normText.includes(cleanW)) score += 4;
  });

  // Title words check
  const titleWords = (ref.fields?.title || "").split(/\s+/).filter(w => w.length > 3);
  titleWords.forEach(w => {
    const cleanW = w.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (cleanW && normText.includes(cleanW)) score += 2;
  });

  // Journal check
  const journalWords = (ref.fields?.journal || "").split(/\s+/).filter(w => w.length > 2);
  journalWords.forEach(w => {
    const cleanW = w.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (cleanW && normText.includes(cleanW)) score += 3;
  });

  return score;
}

export default function ManuscriptViewer({
  pdfData,
  pdfFileName,
  onUploadPdf,
  onRemovePdf,
  references = [],
  onSelectReference,
  onAddQuoteToReference,
  onShowToast,
  className = ""
}) {
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.15);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [highlightCitations, setHighlightCitations] = useState(true);
  const [detectedCitationsCount, setDetectedCitationsCount] = useState(0);

  // Reverse Mapping Index: maps manuscript reference section entries to QuoteBib references
  const [bibIndex, setBibIndex] = useState({ byKey: {}, byLabel: {}, entries: [] });

  // Hover Popover State
  const [hoveredCitation, setHoveredCitation] = useState(null);
  const [quickQuoteText, setQuickQuoteText] = useState('');
  const hoverTimeoutRef = useRef(null);

  // Selection to quote state
  const [selectedText, setSelectedText] = useState('');
  const [selectionBox, setSelectionBox] = useState(null);
  const [targetRefId, setTargetRefId] = useState('');

  const containerRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [textItems, setTextItems] = useState([]);
  const [viewportDims, setViewportDims] = useState({ width: 0, height: 0 });

  // Build reverse index: scan PDF reference section and correlate with QuoteBib database
  useEffect(() => {
    if (!pdfDoc || !references || references.length === 0) {
      setBibIndex({ byKey: {}, byLabel: {}, entries: [] });
      return;
    }

    let isCancelled = false;

    const buildBibliographyIndex = async () => {
      try {
        const numP = pdfDoc.numPages;
        // Scan starting from end pages where Bibliography/References lives (up to 12 pages back)
        const startPage = Math.max(1, numP - 12);
        const pageTexts = [];

        for (let p = startPage; p <= numP; p++) {
          const page = await pdfDoc.getPage(p);
          const textContent = await page.getTextContent();
          const pageStr = textContent.items.map(it => it.str).join(' ');
          pageTexts.push({ pageNum: p, text: pageStr });
        }

        if (isCancelled) return;

        const combinedText = pageTexts.map(pt => pt.text).join('\n');
        const refHeaderMatch = combinedText.search(/(?:references|bibliography|works cited)\b/i);
        const bibSectionText = refHeaderMatch !== -1 ? combinedText.slice(refHeaderMatch) : combinedText;

        // Detect sequential numbered bibliography entries: [1], [2], etc. or line-start 1., 2.
        const numRegex = /(?:\[(\d+)\]|(?:\n\s*(\d+)\.\s+))/g;
        const numMatches = [];
        let nMatch;
        while ((nMatch = numRegex.exec(bibSectionText)) !== null) {
          const num = parseInt(nMatch[1] || nMatch[2], 10);
          if (num > 0 && num <= 500) {
            numMatches.push({
              num,
              index: nMatch.index,
              length: nMatch[0].length
            });
          }
        }

        let rawEntries = [];
        if (numMatches.length >= 2 && numMatches[0].num <= 5) {
          for (let i = 0; i < numMatches.length; i++) {
            const cur = numMatches[i];
            const next = numMatches[i + 1];
            const entryText = bibSectionText.slice(cur.index, next ? next.index : undefined).trim();
            rawEntries.push({
              numLabel: cur.num,
              entryText
            });
          }
        } else {
          rawEntries = bibSectionText
            .split(/(?=\[\d+\]|\b\d+\.\s+[A-Z]|\b\[[A-Za-z0-9\-_:]+\])/g)
            .filter(s => s.trim().length > 15)
            .map(s => {
              const lm = s.match(/^\s*(?:\[(\d+)\]|(\d+)\.)/);
              return {
                numLabel: lm ? parseInt(lm[1] || lm[2], 10) : null,
                entryText: s.trim()
              };
            });
        }

        const byKey = {};
        const byLabel = {};
        const entries = [];

        rawEntries.forEach(({ numLabel, entryText }) => {
          let bestRef = null;
          let bestScore = 0;

          references.forEach(ref => {
            const score = scoreRefAgainstText(ref, entryText);
            if (score > bestScore && score >= 7) {
              bestScore = score;
              bestRef = ref;
            }
          });

          if (bestRef) {
            // Label if numbered e.g. [1], [2]
            if (numLabel) {
              const tagged = { ...bestRef, _citeNum: numLabel };
              byLabel[numLabel] = tagged;
              byLabel[String(numLabel)] = tagged;
              byLabel[`[${numLabel}]`] = tagged;
            }

            // Author + Year key e.g. "ji_1995a", "ji_1995b"
            const yrMatch = entryText.match(/\b((?:18|19|20)\d{2}[a-z]?)\b/);
            if (yrMatch) {
              const yr = yrMatch[1].toLowerCase();
              const authorWords = (bestRef.fields?.author || "").split(/and|\s+/).filter(w => w.length > 2);
              authorWords.forEach(w => {
                const sur = normalizeStr(w);
                if (sur) {
                  byKey[`${sur}_${yr}`] = bestRef;
                  byKey[`${sur}_${yr.slice(0, 4)}`] = byKey[`${sur}_${yr.slice(0, 4)}`] || bestRef;
                }
              });
              byKey[yr] = byKey[yr] || bestRef;
            }

            byKey[normalizeStr(bestRef.citationKey)] = bestRef;

            entries.push({
              entryText,
              numLabel,
              refId: bestRef.id,
              ref: bestRef
            });
          }
        });

        if (!isCancelled) {
          setBibIndex({ byKey, byLabel, entries });
        }
      } catch (e) {
        console.warn('Bibliography indexer note:', e);
      }
    };

    buildBibliographyIndex();

    return () => {
      isCancelled = true;
    };
  }, [pdfDoc, references]);

  // Map citation (object or string) to QuoteBib library reference entries
  const findMatchingReferences = useCallback((citationArg) => {
    if (!citationArg || !references || references.length === 0) return [];

    let author = '';
    let years = [];
    let numericNums = null;
    let keyCandidate = '';
    let raw = '';

    if (typeof citationArg === 'object' && citationArg !== null) {
      author = citationArg.author || '';
      years = citationArg.years || [];
      numericNums = citationArg.numericNums || null;
      keyCandidate = citationArg.citationKeyCandidate || '';
      raw = citationArg.raw || citationArg.displayLabel || '';
    } else {
      raw = String(citationArg);
      const inner = raw.replace(/^[\(\[]|[\)\]]$/g, '').trim();
      years = extractYearsFromBracket(inner);
      numericNums = parseNumericCitation(inner);
      const textWithoutYears = inner.replace(/\b(?:18|19|20)\d{2}[a-z]?\b/g, '').replace(/[\s,;&\.\-]/g, '');
      if (textWithoutYears.length > 1 && !numericNums) {
        author = inner.replace(/\b(?:18|19|20)\d{2}[a-z]?\b/g, '').replace(/[\(\)\[\],;:]/g, ' ').trim();
      } else {
        keyCandidate = inner;
      }
    }

    const matched = [];
    const addMatch = (ref) => {
      if (ref && !matched.some(m => m.id === ref.id)) {
        matched.push(ref);
      }
    };

    // 1. Check Numeric Citations e.g. [1], [1-3], [1, 2], [1–4]
    const numsToLookup = numericNums || parseNumericCitation(raw.replace(/^\[|\]$/g, ''));
    if (numsToLookup && numsToLookup.length > 0) {
      numsToLookup.forEach(num => {
        const ref = bibIndex.byLabel[num] || bibIndex.byLabel[String(num)];
        if (ref) {
          addMatch({ ...ref, _citeNum: num });
        }
      });
      if (matched.length > 0) {
        return matched;
      }
    }

    // 2. Check author + year in reverse index (e.g. "ji_1995a" vs "ji_1995b")
    if (author && years.length > 0) {
      const authorSur = normalizeStr(author.split(/\s+and\s+|\s+/)[0]);
      years.forEach(yr => {
        const compositeKey = `${authorSur}_${yr.toLowerCase()}`;
        if (bibIndex.byKey[compositeKey]) {
          addMatch(bibIndex.byKey[compositeKey]);
        }
      });
    }

    // 2. Direct BibTeX citationKey match
    if (keyCandidate) {
      const kNorm = normalizeStr(keyCandidate);
      references.forEach(r => {
        if (normalizeStr(r.citationKey) === kNorm) addMatch(r);
      });
    }

    // 3. Match from QuoteBib Database directly
    const normAuthor = normalizeStr(author);
    const authorNames = normAuthor
      ? normAuthor.split(/(?:and|&)/).map(s => s.trim()).filter(s => s.length > 1)
      : [];

    if (years.length > 0) {
      for (const yr of years) {
        const year4 = yr.slice(0, 4);
        references.forEach(r => {
          const refYear = r.fields?.year ? String(r.fields.year).trim() : '';
          const yearMatches = refYear.startsWith(year4) || (r.citationKey && r.citationKey.includes(year4));
          if (!yearMatches) return;

          if (authorNames.length > 0) {
            const refSurnames = extractSurnames(r.fields?.author);
            const refKey = normalizeStr(r.citationKey);

            const hasAuthorMatch = authorNames.some(name =>
              refSurnames.some(sur => sur.includes(name) || name.includes(sur)) ||
              refKey.includes(name)
            );

            if (hasAuthorMatch) addMatch(r);
          } else {
            if (r.citationKey && normalizeStr(r.citationKey).includes(normalizeStr(yr))) {
              addMatch(r);
            }
          }
        });
      }
    }

    // 4. Fallback: match by author surname if still no match
    if (matched.length === 0 && authorNames.length > 0) {
      references.forEach(r => {
        const refSurnames = extractSurnames(r.fields?.author);
        const refKey = normalizeStr(r.citationKey);
        const hasAuthorMatch = authorNames.some(name =>
          refSurnames.some(sur => sur.includes(name) || name.includes(sur)) ||
          refKey.includes(name)
        );
        if (hasAuthorMatch) addMatch(r);
      });
    }

    // Sort matches so that exact year+suffix matches (e.g. 1995a vs 1995b) come first
    matched.sort((a, b) => {
      const aKey = normalizeStr(a.citationKey);
      const bKey = normalizeStr(b.citationKey);
      const aExact = years.some(y => aKey.includes(normalizeStr(y)));
      const bExact = years.some(y => bKey.includes(normalizeStr(y)));
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;
      return 0;
    });

    return matched;
  }, [references, bibIndex]);

  // Load PDF Document when pdfData changes
  useEffect(() => {
    if (!pdfData) {
      setPdfDoc(null);
      setNumPages(0);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    const loadDoc = async () => {
      try {
        let loadingTask;
        if (pdfData instanceof ArrayBuffer) {
          loadingTask = pdfjsLib.getDocument({ data: pdfData });
        } else if (pdfData instanceof Uint8Array) {
          loadingTask = pdfjsLib.getDocument({ data: pdfData.buffer });
        } else if (pdfData instanceof Blob || pdfData instanceof File) {
          const arrayBuffer = await pdfData.arrayBuffer();
          loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        } else if (typeof pdfData === 'string') {
          loadingTask = pdfjsLib.getDocument(pdfData);
        } else {
          throw new Error('Unsupported PDF data format');
        }

        const doc = await loadingTask.promise;
        if (!isMounted) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage(1);
        setLoading(false);
      } catch (err) {
        console.error('Failed to load PDF:', err);
        if (isMounted) {
          setError(err.message || 'Failed to render PDF document.');
          setLoading(false);
        }
      }
    };

    loadDoc();

    return () => {
      isMounted = false;
    };
  }, [pdfData]);

  // Render Page & Extract Text Layer
  useEffect(() => {
    if (!pdfDoc || currentPage < 1 || currentPage > numPages) return;

    let isCancelled = false;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (isCancelled) return;

        const viewport = page.getViewport({ scale });
        setViewportDims({ width: viewport.width, height: viewport.height });

        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d');
        const outputScale = window.devicePixelRatio || 1;

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;

        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const renderContext = {
          canvasContext: context,
          transform: transform,
          viewport: viewport
        };

        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;

        await renderTask.promise;
        if (isCancelled) return;

        // Fetch Text Content
        const textContent = await page.getTextContent();
        if (isCancelled) return;

        let detectedCount = 0;
        const spans = [];

        for (let idx = 0; idx < textContent.items.length; idx++) {
          const item = textContent.items[idx];
          if (!item.str || !item.str.trim()) {
            spans.push({
              str: item.str || '',
              left: 0,
              top: 0,
              width: 0,
              height: 0,
              matches: []
            });
            continue;
          }

          const [scaleX, skewY, skewX, scaleY, tx, ty] = item.transform;
          const [vx, vy] = viewport.convertToViewportPoint(tx, ty);

          const fontHeight = Math.hypot(scaleY, skewX) * scale;
          const itemWidth = item.width * scale;
          const left = vx;
          const top = vy - fontHeight;

          // Search for bracketed or parenthesized citation tokens
          const matches = [...item.str.matchAll(BRACKET_CITATION_REGEX)];
          const itemMatches = [];

          for (const m of matches) {
            const raw = m[0];
            const inner = (m[1] || m[2] || '').trim();
            const years = extractYearsFromBracket(inner);
            const numericNums = parseNumericCitation(inner);

            // Check if inner is a numeric reference e.g. [1], [1-3], [1, 2] or a bibtex key in library or has years
            const isNumeric = !!numericNums && raw.startsWith('[');
            const isBibKey = !years.length && !isNumeric && references.some(r => normalizeStr(r.citationKey) === normalizeStr(inner));

            if (years.length === 0 && !isNumeric && !isBibKey) {
              continue; // Skip non-citations like (QCD), (a), etc.
            }

            // Determine author
            let author = '';
            const textWithoutYears = inner.replace(/\b(?:18|19|20)\d{2}[a-z]?\b/g, '').replace(/[\s,;&\.\-]/g, '');
            if (textWithoutYears.length > 1 && !isNumeric) {
              // Author inside bracket e.g. [Ji, 1995] or (Einstein, 1905)
              author = inner.replace(/\b(?:18|19|20)\d{2}[a-z]?\b/g, '').replace(/[\(\)\[\],;:]/g, ' ').trim();
            } else {
              // Author before bracket: look at current item text before match + preceding items on same line
              let lineTextBefore = item.str.slice(0, m.index);
              let lookBackIdx = idx - 1;
              const prevItemsOnLine = [];
              while (lookBackIdx >= 0) {
                const prev = textContent.items[lookBackIdx];
                if (prev && prev.str && Math.abs(prev.transform[5] - item.transform[5]) < 5) {
                  prevItemsOnLine.unshift({ item: prev, originalIdx: lookBackIdx });
                  lookBackIdx--;
                } else {
                  break;
                }
              }
              for (const p of prevItemsOnLine) {
                lineTextBefore = p.item.str + lineTextBefore;
              }

              const authorMatch = lineTextBefore.match(AUTHOR_BEFORE_REGEX);
              if (authorMatch) {
                author = authorMatch[0].trim();

                // If author is located in a previous item on the same line, add a companion match so hovering the author word also triggers inspector!
                if (prevItemsOnLine.length > 0) {
                  const lastPrev = prevItemsOnLine[prevItemsOnLine.length - 1];
                  const prevSpan = spans[lastPrev.originalIdx];
                  if (prevSpan) {
                    const pIdx = lastPrev.item.str.lastIndexOf(author);
                    if (pIdx >= 0) {
                      prevSpan.matches.push({
                        raw,
                        inner,
                        author,
                        years,
                        numericNums: isNumeric ? numericNums : null,
                        citationKeyCandidate: isBibKey ? inner : '',
                        displayLabel: `${author} ${raw}`,
                        index: pIdx,
                        length: author.length,
                        isCompanion: true
                      });
                    }
                  }
                }
              }
            }

            const citationObj = {
              raw,
              inner,
              author,
              years,
              numericNums: isNumeric ? numericNums : null,
              citationKeyCandidate: isBibKey ? inner : '',
              displayLabel: author ? `${author} ${raw}` : raw,
              index: m.index,
              length: raw.length
            };

            itemMatches.push(citationObj);
            detectedCount++;
          }

          spans.push({
            str: item.str,
            left,
            top,
            width: itemWidth,
            height: fontHeight,
            matches: itemMatches
          });
        }

        setTextItems(spans);
        setDetectedCitationsCount(detectedCount);
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error('Page render error:', err);
        }
      }
    };

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, currentPage, scale]);

  // Handle Drag & Drop / File Input
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        onUploadPdf(file);
      } else {
        onShowToast?.('Please upload a valid PDF file.');
      }
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      onUploadPdf(e.target.files[0]);
    }
  };

  // Text selection listener for quoting
  const handleMouseUp = () => {
    const selection = window.getSelection();
    const text = selection ? selection.toString().trim() : '';

    if (text && text.length > 3) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const containerRect = containerRef.current?.getBoundingClientRect() || { left: 0, top: 0 };

      setSelectedText(text);
      setSelectionBox({
        x: rect.left - containerRect.left + rect.width / 2,
        y: rect.top - containerRect.top - 10
      });
      if (references.length > 0 && !targetRefId) {
        setTargetRefId(references[0].id);
      }
    } else {
      setSelectedText('');
      setSelectionBox(null);
    }
  };

  const handleSaveSelectedQuote = () => {
    if (!selectedText || !targetRefId) return;
    onAddQuoteToReference(targetRefId, selectedText);
    onShowToast?.('Quote saved from PDF to reference!');
    setSelectedText('');
    setSelectionBox(null);
    window.getSelection()?.removeAllRanges();
  };

  const handleCitationHover = (e, citationArg) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect() || { left: 0, top: 0, width: 600, height: 800 };

    const matchedRefs = findMatchingReferences(citationArg);

    let popoverX = rect.left - containerRect.left;
    if (popoverX + 360 > containerRect.width) {
      popoverX = Math.max(16, containerRect.width - 370);
    }
    if (popoverX < 16) popoverX = 16;

    let popoverY = rect.bottom - containerRect.top + 8;
    if (popoverY + 340 > containerRect.height) {
      popoverY = Math.max(16, rect.top - containerRect.top - 350);
    }

    const citationObj = typeof citationArg === 'object' && citationArg !== null
      ? citationArg
      : { displayLabel: String(citationArg), raw: String(citationArg), text: String(citationArg) };

    const label = citationObj.displayLabel || citationObj.raw || citationObj.text;

    setHoveredCitation({
      ...citationObj,
      text: label,
      displayLabel: label,
      matchedRefs,
      matchedRef: matchedRefs[0] || null,
      selectedIndex: 0,
      x: popoverX,
      y: popoverY
    });
  };

  const handleCitationLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredCitation(null);
    }, 400);
  };

  const handleQuickAddQuote = (refId) => {
    if (!quickQuoteText.trim() || !refId) return;
    onAddQuoteToReference(refId, quickQuoteText.trim());
    onShowToast?.('Quote added to reference!');
    setQuickQuoteText('');
  };

  const handleFitWidth = async () => {
    if (!pdfDoc || !scrollContainerRef.current) return;
    try {
      const page = await pdfDoc.getPage(currentPage);
      const unscaledViewport = page.getViewport({ scale: 1.0 });
      // 32px padding (16px left + 16px right) + buffer
      const availableWidth = scrollContainerRef.current.clientWidth - 40;
      if (availableWidth > 150 && unscaledViewport.width > 0) {
        const fitScale = Math.max(0.4, Math.min(2.5, availableWidth / unscaledViewport.width));
        setScale(parseFloat(fitScale.toFixed(2)));
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollLeft = 0;
        }
      }
    } catch (err) {
      console.error('Fit width error:', err);
    }
  };

  const handleViewerWheel = (e) => {
    if (!scrollContainerRef.current) return;
    // When holding Shift key, translate vertical mousewheel into horizontal scrolling
    if (e.shiftKey && e.deltaY !== 0) {
      e.preventDefault();
      scrollContainerRef.current.scrollLeft += e.deltaY;
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseUp={handleMouseUp}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className={`flex flex-col h-full bg-slate-900 border-r border-gray-200 dark:border-white/10 select-text relative overflow-hidden ${className}`}
    >
      {/* Top PDF Controls Header */}
      <div className="h-12 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-white/10 px-3 flex items-center justify-between gap-2 shrink-0 z-20 shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <label className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md cursor-pointer transition-colors shadow-sm shrink-0">
            <IconUpload className="w-3.5 h-3.5" />
            <span>{pdfDoc ? 'Replace PDF' : 'Upload Manuscript'}</span>
            <input type="file" accept="application/pdf" className="hidden" onChange={handleFileInput} />
          </label>

          {pdfFileName && (
            <span className="text-xs text-gray-600 dark:text-gray-300 font-mono truncate max-w-[140px] sm:max-w-[200px]" title={pdfFileName}>
              {pdfFileName}
            </span>
          )}
        </div>

        {pdfDoc && (
          <div className="flex items-center gap-2">
            {/* Page navigation */}
            <div className="flex items-center bg-gray-100 dark:bg-slate-800 rounded-md px-1 py-0.5 border border-gray-200 dark:border-white/5">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="p-1 text-gray-600 dark:text-gray-300 disabled:opacity-30 hover:text-indigo-600 transition-colors"
                title="Previous Page"
              >
                <IconChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300 px-1">
                {currentPage} / {numPages}
              </span>
              <button
                disabled={currentPage >= numPages}
                onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))}
                className="p-1 text-gray-600 dark:text-gray-300 disabled:opacity-30 hover:text-indigo-600 transition-colors"
                title="Next Page"
              >
                <IconChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center bg-gray-100 dark:bg-slate-800 rounded-md px-1 py-0.5 border border-gray-200 dark:border-white/5">
              <button
                onClick={() => setScale(s => Math.max(0.6, s - 0.15))}
                className="p-1 text-gray-600 dark:text-gray-300 hover:text-indigo-600 transition-colors"
                title="Zoom Out"
              >
                <IconZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono text-gray-700 dark:text-gray-300 px-1">
                {Math.round(scale * 100)}%
              </span>
              <button
                onClick={() => setScale(s => Math.min(2.2, s + 0.15))}
                className="p-1 text-gray-600 dark:text-gray-300 hover:text-indigo-600 transition-colors"
                title="Zoom In"
              >
                <IconZoomIn className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-3 bg-gray-300 dark:bg-slate-700 mx-0.5" />
              <button
                onClick={handleFitWidth}
                className="p-1 text-gray-600 dark:text-gray-300 hover:text-indigo-600 transition-colors"
                title="Fit to Pane Width"
              >
                <IconFitWidth className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Citation Highlights Toggle */}
            <button
              onClick={() => setHighlightCitations(!highlightCitations)}
              className={`flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded-md transition-all ${
                highlightCitations
                  ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-500 border border-transparent'
              }`}
              title="Toggle REVTeX citation highlights"
            >
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>Citations ({detectedCitationsCount})</span>
            </button>

            {/* Remove PDF button */}
            <button
              onClick={onRemovePdf}
              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-gray-100 dark:hover:bg-slate-800 rounded transition-colors"
              title="Remove manuscript PDF"
            >
              <IconTrash className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Viewer Canvas Area */}
      <div
        ref={scrollContainerRef}
        onWheel={handleViewerWheel}
        className="pdf-scroll-container flex-1 overflow-x-auto overflow-y-auto bg-slate-950/80 p-4 relative select-none"
      >
        <div className="w-fit min-w-full min-h-full flex items-start">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-sm z-30">
              <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm text-gray-300 font-medium">Rendering manuscript pages...</p>
            </div>
          )}

          {error && (
            <div className="p-6 max-w-md bg-red-950/30 border border-red-500/30 rounded-xl text-center text-red-300 m-auto">
              <p className="font-semibold text-sm mb-1">Failed to display manuscript</p>
              <p className="text-xs text-red-400/80 mb-3">{error}</p>
              <label className="text-xs bg-red-800/40 hover:bg-red-800/60 text-white px-3 py-1.5 rounded-md cursor-pointer">
                Upload New PDF
                <input type="file" accept="application/pdf" className="hidden" onChange={handleFileInput} />
              </label>
            </div>
          )}

          {!pdfDoc && !loading && !error && (
            <div className="flex flex-col items-center justify-center m-auto p-8 max-w-md text-center border-2 border-dashed border-gray-700 hover:border-indigo-500 rounded-2xl transition-colors bg-slate-900/40">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4 text-indigo-400">
                <IconFileText className="w-8 h-8" />
              </div>
              <h3 className="text-base font-semibold text-white mb-1">Upload REVTeX / LaTeX Manuscript</h3>
              <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                Drag & drop your compiled PDF manuscript here. It will be stored locally in your browser and automatically restored when you refresh!
              </p>

              <div className="p-2.5 rounded-lg bg-indigo-950/40 border border-indigo-800/40 text-[11px] text-indigo-300 text-left mb-5">
                <p className="font-semibold mb-0.5 text-indigo-200">💡 REVTeX 4-2 Citation Setup:</p>
                <p className="text-gray-300">
                  In your preamble, use <code className="bg-black/30 px-1 py-0.5 rounded text-amber-300 font-mono">\setcitestyle&#123;authoryear&#125;</code>.
                  QuoteBib will match citations like <span className="text-amber-200 font-mono">(Author, Year)</span>, <span className="text-amber-200 font-mono">Author (Year)</span>, or <span className="text-amber-200 font-mono">\cite&#123;key&#125;</span> and display your collected quotes upon hover!
                </p>
              </div>

              <label className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer text-center transition-colors shadow-md">
                Select Manuscript PDF
                <input type="file" accept="application/pdf" className="hidden" onChange={handleFileInput} />
              </label>
            </div>
          )}

          {/* PDF Page Container with Canvas & Interactive Citation Text Overlays */}
          {pdfDoc && (
            <div
              className="relative shadow-2xl bg-white rounded-sm overflow-hidden select-text shrink-0 mx-auto"
              style={{
                width: viewportDims.width,
                height: viewportDims.height,
                minWidth: viewportDims.width,
                minHeight: viewportDims.height
              }}
            >
              {/* Visual canvas rendering */}
              <canvas ref={canvasRef} className="block pointer-events-none" />

              {/* Interactive Overlay Layer for REVTeX Citations */}
              {highlightCitations && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ width: viewportDims.width, height: viewportDims.height }}
                >
                  {textItems.map((item, idx) => {
                    if (!item.matches || item.matches.length === 0) return null;

                    return item.matches.map((match, mIdx) => {
                      const charWidth = item.width / Math.max(1, item.str.length);
                      const citationLeft = item.left + match.index * charWidth;
                      const citationWidth = Math.max(20, match.length * charWidth);

                      const matchedRefs = findMatchingReferences(match);
                      const matchedRef = matchedRefs[0] || null;
                      const hasQuotes = matchedRef && matchedRef.quotes && matchedRef.quotes.length > 0;

                      return (
                        <div
                          key={`cite-${idx}-${mIdx}`}
                          style={{
                            left: `${citationLeft - 2}px`,
                            top: `${item.top - 1}px`,
                            width: `${citationWidth + 4}px`,
                            height: `${item.height + 2}px`
                          }}
                          onMouseEnter={(e) => handleCitationHover(e, match)}
                          onMouseLeave={handleCitationLeave}
                          onClick={() => {
                            if (matchedRef) onSelectReference?.(matchedRef.id);
                          }}
                          className={`absolute pointer-events-auto rounded cursor-pointer transition-all ${
                            hasQuotes
                              ? 'bg-amber-400/25 hover:bg-amber-400/40 ring-1 ring-amber-500/70 shadow-[0_0_8px_rgba(245,158,11,0.35)]'
                              : 'bg-indigo-500/20 hover:bg-indigo-500/35 ring-1 ring-indigo-400/60'
                          }`}
                          title={matchedRef ? `Matched: ${matchedRef.fields.title || matchedRef.citationKey}` : (match.displayLabel || 'REVTeX Citation')}
                        />
                      );
                    });
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating Citation Quote Inspector Popover */}
      <AnimatePresence>
        {hoveredCitation && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -5 }}
            transition={{ duration: 0.15 }}
            onMouseEnter={() => {
              if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
            }}
            onMouseLeave={handleCitationLeave}
            style={{
              left: `${hoveredCitation.x}px`,
              top: `${hoveredCitation.y}px`
            }}
            className="absolute z-50 w-88 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-gray-200 dark:border-white/10 p-3.5 text-xs text-gray-800 dark:text-gray-100 pointer-events-auto backdrop-blur-md"
          >
            {/* Header / Citation Tag */}
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-gray-100 dark:border-white/5">
              <div className="flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400">
                <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 font-mono text-[11px] truncate max-w-[190px]">
                  {hoveredCitation.displayLabel || hoveredCitation.text}
                </span>
                <span>Citation Inspector</span>
              </div>

              {hoveredCitation.matchedRef && (
                <button
                  onClick={() => {
                    onSelectReference?.(hoveredCitation.matchedRef.id);
                  }}
                  className="text-[10px] text-gray-500 hover:text-indigo-600 flex items-center gap-0.5 hover:underline font-medium"
                >
                  Locate in Library <IconExternalLink className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

            {/* Multiple reference switcher if cited multiple papers e.g. (Einstein, 1905; Feynman, 1965) or range citations [1-3] */}
            {hoveredCitation.matchedRefs && hoveredCitation.matchedRefs.length > 1 && (
              <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-gray-100 dark:border-white/5 overflow-x-auto">
                <span className="text-[10px] text-gray-400 shrink-0 font-medium">Cited ({hoveredCitation.matchedRefs.length}):</span>
                {hoveredCitation.matchedRefs.map((ref, i) => (
                  <button
                    key={ref.id || i}
                    onClick={() => {
                      setHoveredCitation(prev => ({
                        ...prev,
                        matchedRef: ref,
                        selectedIndex: i
                      }));
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors truncate max-w-[130px] shrink-0 ${
                      hoveredCitation.matchedRef?.id === ref.id
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                    }`}
                    title={ref.fields?.title || ref.citationKey}
                  >
                    {ref._citeNum ? `[${ref._citeNum}] ` : ''}{ref.citationKey || `Ref ${i + 1}`}
                  </button>
                ))}
              </div>
            )}

            {/* Reference Details */}
            {hoveredCitation.matchedRef ? (
              <div className="space-y-2.5">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white leading-snug line-clamp-2">
                    {hoveredCitation.matchedRef.fields.title || 'Untitled Reference'}
                  </h4>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                    {hoveredCitation.matchedRef.fields.author || 'Unknown Author'} ({hoveredCitation.matchedRef.fields.year || 'n.d.'})
                  </p>
                  {hoveredCitation.matchedRef.fields.journal && (
                    <p className="text-[10px] text-gray-400 italic truncate">
                      {hoveredCitation.matchedRef.fields.journal}
                    </p>
                  )}
                </div>

                {/* Quotes Section */}
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    <span className="flex items-center gap-1">
                      <IconQuote className="w-3 h-3 text-amber-500" />
                      Saved Quotes ({hoveredCitation.matchedRef.quotes?.length || 0})
                    </span>
                    {hoveredCitation.matchedRef.quotes?.length > 0 && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-medium">
                        Verified
                      </span>
                    )}
                  </div>

                  {hoveredCitation.matchedRef.quotes && hoveredCitation.matchedRef.quotes.length > 0 ? (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {hoveredCitation.matchedRef.quotes.map((quote) => (
                        <div
                          key={quote.id}
                          className="p-2 rounded bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 text-gray-800 dark:text-amber-100 text-[11px] leading-relaxed italic relative group"
                        >
                          "{quote.text}"
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-2 rounded bg-gray-50 dark:bg-slate-700/50 border border-dashed border-gray-200 dark:border-white/10 text-gray-400 dark:text-gray-400 text-[11px] text-center">
                      No quotes collected yet for this reference.
                    </div>
                  )}

                  {/* Inline Quick Add Quote Input */}
                  <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-gray-100 dark:border-white/5">
                    <input
                      type="text"
                      placeholder="Add quote directly..."
                      value={quickQuoteText}
                      onChange={(e) => setQuickQuoteText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleQuickAddQuote(hoveredCitation.matchedRef.id);
                      }}
                      className="flex-1 bg-gray-50 dark:bg-slate-700/60 border border-gray-200 dark:border-white/10 rounded px-2 py-1 text-[11px] outline-none focus:border-indigo-500 text-gray-800 dark:text-gray-100"
                    />
                    <button
                      onClick={() => handleQuickAddQuote(hoveredCitation.matchedRef.id)}
                      className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-medium transition-colors shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-2 text-center text-gray-500 dark:text-gray-400">
                <p className="font-medium text-xs mb-1">No matching reference in library</p>
                <p className="text-[10px] text-gray-400 leading-relaxed">
                  Looking for author or key matching "<span className="font-mono text-gray-300">{hoveredCitation.displayLabel || hoveredCitation.text}</span>".
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Selection Tooltip: "Save Selection as Quote" */}
      <AnimatePresence>
        {selectedText && selectionBox && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            style={{
              left: `${selectionBox.x}px`,
              top: `${selectionBox.y}px`,
              transform: 'translate(-50%, -100%)'
            }}
            className="absolute z-50 bg-gray-900 text-white rounded-lg shadow-xl px-2.5 py-1.5 flex items-center gap-2 border border-white/10 text-xs pointer-events-auto"
          >
            <span className="flex items-center gap-1 font-medium text-[11px] text-amber-300">
              <IconQuote className="w-3 h-3" />
              Save Quote:
            </span>

            <select
              value={targetRefId}
              onChange={(e) => setTargetRefId(e.target.value)}
              className="bg-gray-800 text-white text-[10px] py-1 px-1.5 rounded outline-none border border-gray-700 max-w-[130px] truncate"
            >
              {references.map((r, idx) => (
                <option key={r.id} value={r.id}>
                  {r.citationKey || r.fields.title || `Ref ${idx + 1}`}
                </option>
              ))}
            </select>

            <button
              onClick={handleSaveSelectedQuote}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-0.5 rounded text-[11px] font-semibold transition-colors flex items-center gap-0.5 shadow-sm"
            >
              <IconCheck className="w-3 h-3" /> Add
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
