// Inspire HEP Verification & Auto-Fill Service

import { parseBibTeX, decodeLatexAccents, cleanTitle, generateBibTeX } from './bibtexUtils.js';

// Text normalization and similarity utilities
export const normalizeStr = (str) => {
  if (!str) return '';
  return decodeLatexAccents(String(str))
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const cleanDoi = (doi) => {
  if (!doi) return '';
  return String(doi)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .trim();
};

export const cleanEprint = (eprint) => {
  if (!eprint) return '';
  return String(eprint)
    .trim()
    .replace(/^arxiv:\s*/i, '')
    .replace(/^\[|\]$/g, '')
    .trim();
};

export const cleanYear = (year) => {
  if (!year) return '';
  const match = String(year).match(/\b(19\d\d|20\d\d)\b/);
  return match ? match[1] : String(year).trim();
};

export const cleanVolume = (volume) => {
  if (!volume) return '';
  const match = String(volume).match(/\b\d+\b/);
  return match ? match[0] : String(volume).trim();
};

export const cleanPages = (pages) => {
  if (!pages) return '';
  return String(pages)
    .trim()
    .replace(/\s+/g, '')
    .replace(/--/g, '-');
};

// Dice coefficient word token similarity for titles
export const calculateTitleSimilarity = (title1, title2) => {
  const norm1 = normalizeStr(title1);
  const norm2 = normalizeStr(title2);
  if (!norm1 || !norm2) return 0;
  if (norm1 === norm2) return 1;

  const words1 = norm1.split(' ').filter(w => w.length > 2);
  const words2 = norm2.split(' ').filter(w => w.length > 2);
  if (words1.length === 0 || words2.length === 0) return 0;

  const set2 = new Set(words2);
  let intersection = 0;
  for (const w of words1) {
    if (set2.has(w)) intersection++;
  }

  return (2 * intersection) / (words1.length + words2.length);
};

// Check if a primary author name is present in author string
export const isAuthorMatch = (author1, author2) => {
  if (!author1 || !author2) return false;
  const names1 = extractAuthorLastNames(author1).map(n => n.toLowerCase());
  const names2 = extractAuthorLastNames(author2).map(n => n.toLowerCase());

  if (names1.length === 0 || names2.length === 0) return false;
  return names1.some(n1 => names2.includes(n1));
};

// Extract last names from author string
export const extractAuthorLastNames = (authorStr) => {
  if (!authorStr) return [];
  const decoded = decodeLatexAccents(authorStr);
  return decoded
    .split(/\band\b/i)
    .map(author => {
      const parts = author.split(',').map(p => p.trim());
      // Format "Last, First" or "First Last"
      if (parts.length >= 2 && parts[0].length > 1) {
        return parts[0].replace(/[^\w\s-]/g, '').trim();
      }
      const words = parts[0].split(/\s+/).filter(w => w.length > 1 && !/^[A-Z]\.?$/.test(w));
      return words.length > 0 ? words[words.length - 1].replace(/[^\w\s-]/g, '').trim() : '';
    })
    .filter(name => name.length >= 2);
};

// Build search query candidates for Inspire HEP
export const buildInspireQueries = (entry) => {
  const fields = entry.fields || {};
  const queries = [];

  // Priority 1: DOI
  const doi = cleanDoi(fields.doi);
  if (doi) {
    queries.push(`doi:"${doi}"`);
  }

  // Priority 2: eprint / arXiv
  const rawEprint = fields.eprint || fields.arxiv || fields.arxivid;
  const eprint = cleanEprint(rawEprint);
  if (eprint) {
    queries.push(`eprint:"${eprint}"`);
  }

  const authorLastNames = extractAuthorLastNames(fields.author);
  const primaryAuthor = authorLastNames[0] || '';
  const cleanJ = fields.journal ? fields.journal.replace(/[{}]/g, '').trim() : '';
  const cleanV = cleanVolume(fields.volume);
  const cleanY = cleanYear(fields.year);
  const startPage = fields.pages ? fields.pages.split(/[-–—]/)[0].trim() : '';

  // Priority 3: Title (cleaned of special characters)
  if (fields.title) {
    const rawTitle = cleanTitle(fields.title).replace(/[{}"$]/g, '').replace(/\s+/g, ' ').trim();
    if (rawTitle.length > 5) {
      queries.push(`title:"${rawTitle.replace(/"/g, '')}"`);
      if (primaryAuthor) {
        queries.push(`title:"${rawTitle.replace(/"/g, '')}" and a:${primaryAuthor}`);
      }
    }
  }

  // Priority 4: Structured Author + Journal + (Volume / Page / Year)
  if (cleanJ && authorLastNames.length > 0) {
    const authorQuery = authorLastNames.slice(0, 3).map(a => `a:${a}`).join(' and ');
    
    if (cleanV) {
      let q = `${authorQuery} and journal:"${cleanJ}" and volume:${cleanV}`;
      if (cleanY) q += ` and year:${cleanY}`;
      queries.push(q);
    }

    if (startPage) {
      queries.push(`${authorLastNames.slice(0, 3).join(' ')} ${cleanJ} ${startPage}`);
    }

    if (cleanV) {
      queries.push(`${authorLastNames.slice(0, 3).join(' ')} ${cleanJ} ${cleanV}`);
    }

    if (cleanY) {
      queries.push(`${authorLastNames.slice(0, 3).join(' ')} ${cleanJ} ${cleanY}`);
    }

    // Author + Journal fallback
    queries.push(`${authorLastNames.slice(0, 3).join(' ')} ${cleanJ}`);
  }

  // Priority 5: If raw text or note is present (e.g. from plain APS or unstructured input)
  if (fields.note || entry.raw) {
    const sourceText = fields.note || entry.raw;
    const apsRegex = /^(.*?),\s*(.*?)\s+(\d+),\s+(\d+)\s+\((\d{4})\)/;
    const match = sourceText.match(apsRegex);
    if (match) {
      const [, a, j, v, p, y] = match;
      const lastNames = extractAuthorLastNames(a);
      if (lastNames.length > 0) {
        queries.push(`${lastNames.join(' ')} ${j} ${v} ${p} ${y}`);
        queries.push(`${lastNames.join(' ')} ${j} ${v}`);
      }
    }
  }

  // Priority 6: Freeform tokens query
  const tokens = [];
  if (authorLastNames.length > 0) tokens.push(authorLastNames.slice(0, 3).join(' '));
  if (cleanJ) tokens.push(cleanJ.replace(/[^\w\s]/g, ''));
  if (cleanV) tokens.push(cleanV);
  if (startPage) tokens.push(startPage);
  if (cleanY) tokens.push(cleanY);
  const freeform = tokens.join(' ').replace(/\s+/g, ' ').trim();
  if (freeform.length > 6) {
    queries.push(freeform);
  }

  return [...new Set(queries)];
};

// Fetch record from Inspire HEP API
export const fetchInspireRecord = async (query, signal) => {
  const url = `https://inspirehep.net/api/literature?q=${encodeURIComponent(query)}&size=1&format=bibtex`;
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Inspire API responded with HTTP ${response.status}`);
  }
  const bibtexText = await response.text();
  if (!bibtexText || !bibtexText.trim()) {
    return null;
  }

  const parsedEntries = parseBibTeX(bibtexText);
  if (!parsedEntries || parsedEntries.length === 0) {
    return null;
  }

  const inspireEntry = parsedEntries[0];
  return {
    rawBibTeX: bibtexText.trim(),
    type: inspireEntry.type,
    citationKey: inspireEntry.citationKey,
    fields: inspireEntry.fields,
    inspireUrl: `https://inspirehep.net/literature?q=find+texkey+${inspireEntry.citationKey}`
  };
};

// Compare local reference fields against Inspire record
export const compareReferenceWithInspire = (localEntry, inspireRecord) => {
  if (!inspireRecord) {
    return {
      status: 'not_found',
      confidence: 0,
      fieldDiffs: [],
      missingCount: 0,
      discrepancyCount: 0,
      inspireRecord: null,
      summary: 'No matching publication found on Inspire HEP.'
    };
  }

  const localFields = localEntry.fields || {};
  const inspireFields = inspireRecord.fields || {};

  // Check match confidence between local entry and Inspire hit
  let confidence = 0.5;

  const doiMatch = localFields.doi && inspireFields.doi && cleanDoi(localFields.doi) === cleanDoi(inspireFields.doi);
  const eprintMatch = (localFields.eprint || localFields.arxiv) && inspireFields.eprint &&
    cleanEprint(localFields.eprint || localFields.arxiv) === cleanEprint(inspireFields.eprint);
  const titleSim = (localFields.title && inspireFields.title) ?
    calculateTitleSimilarity(localFields.title, inspireFields.title) : 0;
  const authorMatched = isAuthorMatch(localFields.author, inspireFields.author);

  if (doiMatch || eprintMatch) {
    confidence = 1.0;
  } else if (titleSim >= 0.7) {
    confidence = 0.95;
  } else if (titleSim >= 0.45 && authorMatched) {
    confidence = 0.85;
  } else if (authorMatched && localFields.volume && cleanVolume(localFields.volume) === cleanVolume(inspireFields.volume)) {
    confidence = 0.80;
  } else if (authorMatched && localFields.year && cleanYear(localFields.year) === cleanYear(inspireFields.year)) {
    confidence = 0.65;
  } else if (!localFields.title && authorMatched) {
    // Plaintext APS entry without title
    confidence = 0.75;
  } else {
    confidence = 0.3;
  }

  // If confidence is too low, treat as not matching to avoid false positives
  if (confidence < 0.45) {
    return {
      status: 'not_found',
      confidence,
      fieldDiffs: [],
      missingCount: 0,
      discrepancyCount: 0,
      inspireRecord: null,
      summary: 'Potential match found, but confidence is too low to verify safely.'
    };
  }

  const fieldDiffs = [];
  let missingCount = 0;
  let discrepancyCount = 0;

  // Key fields to verify and potentially auto-fill
  const checkKeys = [
    { key: 'title', label: 'Title', important: true },
    { key: 'year', label: 'Year', important: true },
    { key: 'volume', label: 'Volume', important: true },
    { key: 'journal', label: 'Journal', important: true },
    { key: 'pages', label: 'Pages / Page Range', important: true },
    { key: 'doi', label: 'DOI', important: true },
    { key: 'eprint', label: 'arXiv Identifier', important: false },
    { key: 'author', label: 'Authors', important: true },
    { key: 'reportNumber', label: 'Report Number', important: false }
  ];

  checkKeys.forEach(({ key, label, important }) => {
    const localVal = localFields[key] || '';
    const inspireVal = inspireFields[key] || '';

    if (!localVal && !inspireVal) {
      return;
    }

    if (!localVal && inspireVal) {
      missingCount++;
      fieldDiffs.push({
        field: key,
        label,
        currentValue: '',
        inspireValue: inspireVal,
        status: 'missing',
        important,
        action: 'fill',
        description: `Missing ${label}: will fill "${inspireVal}"`
      });
      return;
    }

    if (localVal && !inspireVal) {
      // Local has it, Inspire doesn't mention it - keep local
      fieldDiffs.push({
        field: key,
        label,
        currentValue: localVal,
        inspireValue: '',
        status: 'match',
        important,
        action: 'keep',
        description: `Present in QuoteBib`
      });
      return;
    }

    // Both values are present: check for equality / discrepancy
    let isMatched = false;
    let desc = 'Matches Inspire HEP';

    if (key === 'year') {
      isMatched = cleanYear(localVal) === cleanYear(inspireVal);
      if (!isMatched) desc = `Year mismatch: ${localVal} in QuoteBib vs ${inspireVal} on Inspire`;
    } else if (key === 'volume') {
      isMatched = cleanVolume(localVal) === cleanVolume(inspireVal);
      if (!isMatched) desc = `Volume mismatch: ${localVal} vs ${inspireVal}`;
    } else if (key === 'pages') {
      const cleanLoc = cleanPages(localVal);
      const cleanInsp = cleanPages(inspireVal);
      if (cleanLoc === cleanInsp) {
        isMatched = true;
      } else if (cleanInsp.startsWith(cleanLoc + '-')) {
        // Local only has start page (e.g. 445), Inspire has full range (445-492)
        missingCount++;
        fieldDiffs.push({
          field: key,
          label,
          currentValue: localVal,
          inspireValue: inspireVal,
          status: 'missing',
          important,
          action: 'fill',
          description: `Incomplete page range: ${localVal} -> ${inspireVal}`
        });
        return;
      } else {
        isMatched = false;
        desc = `Pages mismatch: ${localVal} vs ${inspireVal}`;
      }
    } else if (key === 'journal') {
      const normLoc = normalizeStr(localVal);
      const normInsp = normalizeStr(inspireVal);
      isMatched = normLoc === normInsp || normLoc.replace(/\s+/g, '') === normInsp.replace(/\s+/g, '');
      if (!isMatched) desc = `Journal name difference: "${localVal}" vs "${inspireVal}"`;
    } else if (key === 'doi') {
      isMatched = cleanDoi(localVal) === cleanDoi(inspireVal);
      if (!isMatched) desc = `DOI mismatch: ${localVal} vs ${inspireVal}`;
    } else if (key === 'title') {
      const sim = calculateTitleSimilarity(localVal, inspireVal);
      isMatched = sim >= 0.85;
      if (!isMatched) desc = `Title wording difference`;
    } else if (key === 'author') {
      isMatched = isAuthorMatch(localVal, inspireVal);
      if (!isMatched) desc = `Author list difference`;
    } else {
      isMatched = localVal.trim() === inspireVal.trim();
    }

    if (isMatched) {
      fieldDiffs.push({
        field: key,
        label,
        currentValue: localVal,
        inspireValue: inspireVal,
        status: 'match',
        important,
        action: 'keep',
        description: desc
      });
    } else {
      discrepancyCount++;
      fieldDiffs.push({
        field: key,
        label,
        currentValue: localVal,
        inspireValue: inspireVal,
        status: 'discrepancy',
        important,
        action: 'correct',
        description: desc
      });
    }
  });

  const overallStatus = (missingCount === 0 && discrepancyCount === 0)
    ? 'verified'
    : 'has_issues';

  return {
    status: overallStatus,
    confidence,
    fieldDiffs,
    missingCount,
    discrepancyCount,
    inspireRecord,
    summary: overallStatus === 'verified'
      ? 'Fully verified against Inspire HEP!'
      : `Found ${missingCount} missing field(s) and ${discrepancyCount} discrepancy issue(s).`
  };
};

// Verify a single reference against Inspire HEP
export const verifySingleReference = async (entry, signal) => {
  const queries = buildInspireQueries(entry);
  if (queries.length === 0) {
    return {
      entryId: entry.id,
      entry,
      status: 'not_found',
      confidence: 0,
      fieldDiffs: [],
      missingCount: 0,
      discrepancyCount: 0,
      inspireRecord: null,
      summary: 'Insufficient data (no title, author, DOI or arXiv ID) to search.'
    };
  }

  let inspireHit = null;

  // Try queries in order of priority until a high-confidence match is found
  for (const query of queries) {
    if (signal?.aborted) throw new Error('Verification cancelled');
    try {
      const hit = await fetchInspireRecord(query, signal);
      if (hit) {
        inspireHit = hit;
        break;
      }
    } catch (err) {
      if (err.name === 'AbortError' || signal?.aborted) throw err;
      console.warn(`Query failed on Inspire: ${query}`, err);
    }
  }

  const comparison = compareReferenceWithInspire(entry, inspireHit);
  return {
    entryId: entry.id,
    entry,
    ...comparison
  };
};

// Batch verify multiple references with progress callbacks
export const verifyReferencesBatch = async (references, { onProgress, signal, delayMs = 150 } = {}) => {
  const results = [];
  const total = references.length;

  for (let i = 0; i < total; i++) {
    if (signal?.aborted) {
      throw new Error('Verification cancelled');
    }

    const ref = references[i];
    if (onProgress) {
      onProgress({
        current: i + 1,
        total,
        currentTitle: cleanTitle(ref.fields?.title) || ref.citationKey,
        results
      });
    }

    try {
      const res = await verifySingleReference(ref, signal);
      results.push(res);
    } catch (err) {
      if (err.name === 'AbortError' || signal?.aborted) throw err;
      results.push({
        entryId: ref.id,
        entry: ref,
        status: 'error',
        confidence: 0,
        fieldDiffs: [],
        missingCount: 0,
        discrepancyCount: 0,
        inspireRecord: null,
        summary: `Error verifying: ${err.message}`
      });
    }

    // Gentle delay to avoid bursting API rate limits
    if (i < total - 1 && delayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  const stats = {
    totalChecked: total,
    verifiedCount: results.filter(r => r.status === 'verified').length,
    issuesCount: results.filter(r => r.status === 'has_issues').length,
    notFoundCount: results.filter(r => r.status === 'not_found' || r.status === 'error').length
  };

  return {
    stats,
    results
  };
};

// Apply updates to a reference from Inspire data
export const applyInspireUpdatesToReference = (reference, selectedFields, inspireRecord, keepCitationKey = true) => {
  if (!inspireRecord || !inspireRecord.fields) return reference;

  const updatedFields = { ...(reference.fields || {}) };

  // Apply each selected field
  for (const fieldName of selectedFields) {
    if (inspireRecord.fields[fieldName] !== undefined) {
      updatedFields[fieldName] = inspireRecord.fields[fieldName];
    }
  }

  // Citation key handling: keep original citationKey unless user didn't have one
  const citationKey = (keepCitationKey && reference.citationKey) ? reference.citationKey : inspireRecord.citationKey;
  const entryType = reference.type || inspireRecord.type || 'article';

  // Regenerate clean BibTeX raw string
  const newRaw = generateBibTeX(entryType, citationKey, updatedFields);

  return {
    ...reference,
    fields: updatedFields,
    raw: newRaw,
    verified: {
      platform: 'inspire',
      verifiedAt: new Date().toISOString(),
      inspireKey: inspireRecord.citationKey,
      inspireUrl: inspireRecord.inspireUrl
    }
  };
};
