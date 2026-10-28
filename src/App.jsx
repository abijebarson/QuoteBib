import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, Reorder, useDragControls } from 'framer-motion';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, rectSortingStrategy, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ManuscriptViewer from './components/ManuscriptViewer';
import VerifyModal from './components/VerifyModal';
import { saveManuscriptPdf, loadManuscriptPdf, deleteManuscriptPdf } from './utils/pdfStorage';

const IconShieldCheck = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
);
const IconCheck = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
);

const IconSplit = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="12" y1="3" x2="12" y2="21" /></svg>
);

const IconMenu = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>
);
const IconFolder = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" /></svg>
);
const IconPlus = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
);
const IconTrash = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
);
const IconCopy = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
);
const IconExternalLink = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
);
const IconGrip = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="19" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="19" r="1"></circle></svg>
);
const IconStar = ({ className = "w-6 h-6", filled = false }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
);
const IconEdit = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
);
const IconList = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
);
const IconGrid = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
);
const IconCompact = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
);
const IconGraduationCap = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>
);
const IconBook = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></svg>
);
const IconNetwork = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
);
const IconLink = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
);
const IconSun = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>
);
const IconMoon = ({ className = "w-6 h-6" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
);

const recoilTransition = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 1,
};

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try { return crypto.randomUUID(); } catch (e) { }
  }
  return 'id-' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};

const hashCode = (str) => {
  let hash = 0;
  for (let i = 0, len = str.length; i < len; i++) {
    let chr = str.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0;
  }
  return Math.abs(hash);
};

const themeColors = [
  { bg: 'bg-red-50 dark:bg-red-950/30', dot: 'bg-red-400 dark:bg-red-500', text: 'text-red-800 dark:text-red-200' },
  { bg: 'bg-orange-50 dark:bg-orange-950/30', dot: 'bg-orange-400 dark:bg-orange-500', text: 'text-orange-800 dark:text-orange-200' },
  { bg: 'bg-amber-50 dark:bg-amber-950/30', dot: 'bg-amber-400 dark:bg-amber-500', text: 'text-amber-800 dark:text-amber-200' },
  { bg: 'bg-lime-50 dark:bg-lime-950/30', dot: 'bg-lime-400 dark:bg-lime-500', text: 'text-lime-800 dark:text-lime-200' },
  { bg: 'bg-green-50 dark:bg-green-950/30', dot: 'bg-green-400 dark:bg-green-500', text: 'text-green-800 dark:text-green-200' },
  { bg: 'bg-emerald-50 dark:bg-emerald-950/30', dot: 'bg-emerald-400 dark:bg-emerald-500', text: 'text-emerald-800 dark:text-emerald-200' },
  { bg: 'bg-teal-50 dark:bg-teal-950/30', dot: 'bg-teal-400 dark:bg-teal-500', text: 'text-teal-800 dark:text-teal-200' },
  { bg: 'bg-cyan-50 dark:bg-cyan-950/30', dot: 'bg-cyan-400 dark:bg-cyan-500', text: 'text-cyan-800 dark:text-cyan-200' },
  { bg: 'bg-sky-50 dark:bg-sky-950/30', dot: 'bg-sky-400 dark:bg-sky-500', text: 'text-sky-800 dark:text-sky-200' },
  { bg: 'bg-blue-50 dark:bg-blue-950/30', dot: 'bg-blue-400 dark:bg-blue-500', text: 'text-blue-800 dark:text-blue-200' },
  { bg: 'bg-indigo-50 dark:bg-indigo-950/30', dot: 'bg-indigo-400 dark:bg-indigo-500', text: 'text-indigo-800 dark:text-indigo-200' },
  { bg: 'bg-violet-50 dark:bg-violet-950/30', dot: 'bg-violet-400 dark:bg-violet-500', text: 'text-violet-800 dark:text-violet-200' },
  { bg: 'bg-purple-50 dark:bg-purple-950/30', dot: 'bg-purple-400 dark:bg-purple-500', text: 'text-purple-800 dark:text-purple-200' },
  { bg: 'bg-fuchsia-50 dark:bg-fuchsia-950/30', dot: 'bg-fuchsia-400 dark:bg-fuchsia-500', text: 'text-fuchsia-800 dark:text-fuchsia-200' },
  { bg: 'bg-pink-50 dark:bg-pink-950/30', dot: 'bg-pink-400 dark:bg-pink-500', text: 'text-pink-800 dark:text-pink-200' },
  { bg: 'bg-rose-50 dark:bg-rose-950/30', dot: 'bg-rose-400 dark:bg-rose-500', text: 'text-rose-800 dark:text-rose-200' }
];

const decodeLatexAccents = (str) => {
  if (!str) return '';
  const accentMap = {
    '`': '\u0300', "'": '\u0301', '^': '\u0302', '~': '\u0303',
    '"': '\u0308', '=': '\u0304', '.': '\u0307', 'v': '\u030C', 'u': '\u0306', 'c': '\u0327'
  };
  const specialChars = {
    'ss': 'ß', 'ae': 'æ', 'AE': 'Æ', 'oe': 'œ', 'OE': 'Œ',
    'aa': 'å', 'AA': 'Å', 'o': 'ø', 'O': 'Ø', 'l': 'ł', 'L': 'Ł'
  };

  let decoded = str
    .replace(/\{\\([`'^"~.=vuc])\s*\{?([a-zA-Z])\}?\}/g, (_, accent, letter) => letter + accentMap[accent])
    .replace(/\\([`'^"~.=vuc])\s*\{?([a-zA-Z])\}?/g, (_, accent, letter) => letter + accentMap[accent])
    .replace(/\\(ss|ae|AE|oe|OE|aa|AA|o|O|l|L)(?:\{\}|\s+)?(?![a-zA-Z])/g, (_, p1) => specialChars[p1])
    .replace(/[{}]/g, '');

  return decoded.normalize('NFC').trim();
};

// --- Parsers and Utilities ---
const parseBibTeX = (bibtexStr) => {
  const entries = [];
  const entryRegex = /@([a-zA-Z0-9_]+)\s*{\s*([^,]+),([\s\S]*?)(?=\n@|$)/g;
  let match;

  while ((match = entryRegex.exec(bibtexStr)) !== null) {
    const type = match[1].toLowerCase();
    const citationKey = match[2].trim() || generateId().slice(0, 8);
    let fieldsStr = match[3];

    const lastBracketIdx = fieldsStr.lastIndexOf('}');
    if (lastBracketIdx !== -1) {
      fieldsStr = fieldsStr.substring(0, lastBracketIdx);
    }

    const fields = {};
    let i = 0;

    // Manual brace-balancing parser to accurately extract nested BibTeX fields
    while (i < fieldsStr.length) {
      while (i < fieldsStr.length && /[\s,]/.test(fieldsStr[i])) i++;
      if (i >= fieldsStr.length) break;

      let keyStart = i;
      while (i < fieldsStr.length && !/[\s=]/.test(fieldsStr[i])) i++;
      let key = fieldsStr.substring(keyStart, i).trim().toLowerCase();

      while (i < fieldsStr.length && fieldsStr[i] !== '=') i++;
      i++; // skip '='

      while (i < fieldsStr.length && /[\s]/.test(fieldsStr[i])) i++;
      if (i >= fieldsStr.length) break;

      let valueStart = i;
      let value = '';

      if (fieldsStr[i] === '{') {
        let braceCount = 1;
        i++;
        valueStart = i;
        while (i < fieldsStr.length && braceCount > 0) {
          if (fieldsStr[i] === '{') braceCount++;
          else if (fieldsStr[i] === '}') braceCount--;
          if (braceCount === 0) break;
          i++;
        }
        value = fieldsStr.substring(valueStart, i);
        i++;
      } else if (fieldsStr[i] === '"') {
        i++;
        valueStart = i;
        while (i < fieldsStr.length && fieldsStr[i] !== '"') {
          if (fieldsStr[i] === '\\') i++;
          i++;
        }
        value = fieldsStr.substring(valueStart, i);
        i++;
      } else {
        while (i < fieldsStr.length && fieldsStr[i] !== ',') i++;
        value = fieldsStr.substring(valueStart, i).trim();
      }

      if (key && value !== undefined) {
        fields[key] = value.trim().replace(/[\n\r]+/g, ' ');
      }
    }

    if (Object.keys(fields).length > 0) {
      entries.push({
        id: generateId(),
        type,
        citationKey,
        fields,
        raw: match[0].trim(),
        quotes: [],
        tags: []
      });
    }
  }
  return entries;
};

const parsePlaintext = (text) => {
  const lines = text.split('\n').filter(l => l.trim());
  const entries = [];
  lines.forEach(line => {
    const str = line.trim();
    const apsRegex = /^(.*?),\s*(.*?)\s+(\d+),\s+(\d+)\s+\((\d{4})\)/;
    const match = str.match(apsRegex);
    if (match) {
      const [, author, journal, volume, pages, year] = match;
      const keyAuthor = author.split(',')[0].split(' ').pop().replace(/[^a-zA-Z]/g, '');
      const citationKey = `${keyAuthor}${year}`;
      const raw = `@article{${citationKey},\n  author={${author}},\n  journal={${journal}},\n  volume={${volume}},\n  pages={${pages}},\n  year={${year}}\n}`;
      entries.push({
        id: generateId(),
        type: 'article',
        citationKey,
        fields: { author, journal, volume, pages, year },
        raw,
        quotes: [],
        tags: []
      });
    } else {
      const id = generateId();
      entries.push({
        id,
        type: 'misc',
        citationKey: `ref_${id.slice(0, 6)}`,
        fields: { note: str },
        raw: `@misc{ref_${id.slice(0, 6)},\n  note={${str}}\n}`,
        quotes: [],
        tags: []
      });
    }
  });
  return entries;
};

const formatAuthorsAPS = (authorString) => {
  if (!authorString) return "Unknown Author";
  const decodedStr = decodeLatexAccents(authorString);
  return decodedStr.split(' and ').map(author => {
    const parts = author.split(',').map(p => p.trim());
    if (parts.length === 2) {
      const initials = parts[1].split(' ').map(n => n[0] + '.').join(' ');
      return `${initials} ${parts[0]}`;
    }
    return author;
  }).join(', ');
};

const cleanTitle = (title) => {
  if (!title) return "Untitled Document";
  return decodeLatexAccents(title);
};

const getPlaintextQuery = (fields) => {
  let q = [];
  if (fields.author) q.push(formatAuthorsAPS(fields.author));
  if (fields.journal) q.push(fields.journal);
  if (fields.volume) q.push(fields.volume);
  if (fields.pages) q.push(fields.pages);
  if (fields.year) q.push(`(${fields.year})`);
  return q.join(', ');
};

const getFormattedString = (entry, format) => {
  const { fields } = entry;
  if (format === 'aps') {
    let s = '';
    if (fields.author) s += formatAuthorsAPS(fields.author) + ', ';
    if (fields.title) s += cleanTitle(fields.title) + ', ';
    if (fields.journal) s += fields.journal + ' ';
    if (fields.volume) s += fields.volume;
    if (fields.pages) s += ', ' + fields.pages;
    if (fields.year) s += ' (' + fields.year + ').';
    return s;
  } else if (format === 'ieee') {
    let s = '';
    if (fields.author) s += formatAuthorsAPS(fields.author) + ', ';
    if (fields.title) s += `"${cleanTitle(fields.title)}," `;
    if (fields.journal) s += fields.journal + ' ';
    if (fields.volume) s += `vol. ${fields.volume}, `;
    if (fields.pages) s += `pp. ${fields.pages}, `;
    if (fields.year) s += fields.year + '.';
    return s;
  }
  return entry.raw;
};

const copyToClipboard = (text, callback) => {
  navigator.clipboard.writeText(text).then(() => {
    if (callback) callback();
  }).catch(err => console.error("Clipboard fail", err));
};

const QuoteItem = ({ quote, onDelete }) => {
  const controls = useDragControls();
  return (
    <Reorder.Item
      as="div"
      value={quote}
      dragListener={false}
      dragControls={controls}
      className="flex group/quote items-start gap-1.5 text-xs bg-white/60 dark:bg-white/10 px-2 py-1.5 rounded border border-white/80 dark:border-white/5 origin-left shadow-sm relative z-10"
      transition={recoilTransition}
    >
      <div
        className="cursor-grab active:cursor-grabbing shrink-0 mt-0.5 touch-none select-none"
        onPointerDown={(e) => {
          e.preventDefault();
          controls.start(e);
        }}
      >
        <IconGrip className="w-3 h-3 text-gray-400 dark:text-gray-500 hover:text-indigo-600 transition-colors pointer-events-none" />
      </div>
      <p className="flex-1 text-gray-800 dark:text-gray-200 italic leading-snug">"{quote.text}"</p>
      <button onClick={() => onDelete(quote.id)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover/quote:opacity-100 transition-opacity p-0.5 shrink-0">
        <IconTrash className="w-3 h-3" />
      </button>
    </Reorder.Item>
  );
};

const ReferenceCard = ({ entry, onDelete, onUpdate, viewFormat, viewMode, onShowToast, gripProps, isHighlighted, onVerify }) => {
  const { fields, citationKey } = entry;
  const [newQuoteText, setNewQuoteText] = useState('');
  const [tagInput, setTagInput] = useState('');

  const handleCopyCite = () => {
    copyToClipboard(`\\cite{${citationKey}}`, () => onShowToast(`Copied \\cite{${citationKey}}`));
  };

  const handleCopyFormat = () => {
    const text = viewFormat === 'snazzy' ? entry.raw : getFormattedString(entry, viewFormat);
    const formatName = viewFormat === 'snazzy' ? 'BibTeX' : viewFormat.toUpperCase();
    copyToClipboard(text, () => onShowToast(`Copied ${formatName}`));
  };

  const copyField = (e, text, label) => {
    e.preventDefault();
    e.stopPropagation();
    copyToClipboard(text, () => onShowToast(`Copied ${label}`));
  };

  const handleAddQuote = () => {
    if (!newQuoteText.trim()) return;
    const newQuote = { id: generateId(), text: newQuoteText.trim() };
    onUpdate(entry.id, { quotes: [...(entry.quotes || []), newQuote] });
    setNewQuoteText('');
  };

  const handleDeleteQuote = (quoteId) => {
    onUpdate(entry.id, { quotes: entry.quotes.filter(q => q.id !== quoteId) });
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      const tag = tagInput.trim().toLowerCase();
      if (!entry.tags?.includes(tag)) {
        onUpdate(entry.id, { tags: [...(entry.tags || []), tag] });
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag) => {
    onUpdate(entry.id, { tags: (entry.tags || []).filter(t => t !== tag) });
  };

  const titleQuery = fields.title ? encodeURIComponent(cleanTitle(fields.title)) : '';
  const generalQuery = encodeURIComponent(getPlaintextQuery(fields));

  const eprint = fields.eprint || fields.arxivid || fields.arxiv;
  const inspireUrl = `https://inspirehep.net/literature?q=${generalQuery}`;
  const scholarUrl = `https://scholar.google.com/scholar?q=${titleQuery || generalQuery}`;
  const arxivUrl = eprint ? `https://arxiv.org/abs/${eprint.replace(/arxiv:/i, '').replace(':', '')}` : `https://arxiv.org/search/?query=${titleQuery || generalQuery}&searchtype=all`;
  const semanticUrl = `https://www.semanticscholar.org/search?q=${titleQuery || generalQuery}`;
  const doiUrl = fields.doi ? `https://doi.org/${fields.doi}` : null;

  const theme = themeColors[hashCode(entry.citationKey || entry.raw) % themeColors.length];
  const cardColorClass = theme.bg;
  const dotColorClass = theme.dot;
  const titleColorClass = theme.text;

  if (viewMode === 'compact') {
    return (
      <div
        id={`ref-card-${entry.id}`}
        className={`flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all group w-full h-full ${
          isHighlighted ? 'ring-2 ring-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50 shadow-md' : ''
        }`}
      >
        <div
          {...gripProps}
          className={`flex items-center text-gray-300 dark:text-gray-600 hover:text-indigo-600 ${gripProps?.className || ''}`}
        >
          <IconGrip className="w-4 h-4 pointer-events-none" />
        </div>
        <div className={`w-2 h-2 rounded-full shrink-0 ${dotColorClass}`} />
        {entry.verified && (
          <span className="text-emerald-600 dark:text-emerald-400 shrink-0" title={`Verified via Inspire HEP (${entry.verified.inspireKey || ''})`}>
            <IconCheck className="w-3.5 h-3.5" />
          </span>
        )}
        <span
          onClick={(e) => copyField(e, citationKey, 'Citation Key')}
          className="text-[10px] sm:text-[11px] font-mono text-gray-500 dark:text-gray-400 w-16 sm:w-24 shrink-0 truncate cursor-pointer hover:text-indigo-600 transition-colors"
          title="Copy Citation Key"
        >
          {citationKey}
        </span>
        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:gap-2 truncate">
          <span
            onClick={(e) => copyField(e, cleanTitle(fields.title), 'Title')}
            className={`text-xs sm:text-sm font-semibold truncate cursor-pointer hover:opacity-75 transition-opacity ${titleColorClass}`}
            title="Copy Title"
          >
            {cleanTitle(fields.title)}
          </span>
          <span
            onClick={(e) => copyField(e, formatAuthorsAPS(fields.author), 'Authors')}
            className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 truncate cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
            title="Copy Authors"
          >
            {formatAuthorsAPS(fields.author)}
          </span>
        </div>
        <div className="flex items-center gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button onClick={() => onVerify?.(entry.id)} className="p-1 text-gray-400 hover:text-emerald-600 rounded hidden sm:inline-flex" title="Verify with Inspire HEP">
            <IconShieldCheck className="w-4 h-4" />
          </button>
          <a href={inspireUrl} target="_blank" rel="noopener noreferrer" className="p-1 text-gray-400 hover:text-blue-600 rounded hidden sm:inline-flex" title="Search InspireHEP"><IconExternalLink className="w-4 h-4" /></a>
          <button onClick={handleCopyCite} className="p-1 text-gray-400 hover:text-indigo-600 rounded" title="Copy \cite">
            <IconCopy className="w-4 h-4" />
          </button>
          <button onClick={() => onDelete(entry.id)} className="p-1 text-gray-400 hover:text-red-500 rounded" title="Delete">
            <IconTrash className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      id={`ref-card-${entry.id}`}
      className={`rounded-xl shadow-sm border overflow-hidden hover:shadow-md transition-all group flex flex-col h-full ${cardColorClass} ${
        isHighlighted
          ? 'ring-4 ring-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.45)] scale-[1.01]'
          : 'border-gray-200/75 dark:border-white/5'
      }`}
    >
      <div className="flex flex-1">
        <div
          {...gripProps}
          className={`flex items-center px-1.5 text-gray-400 dark:text-gray-600 hover:text-indigo-600 bg-black/5 dark:bg-white/5 border-r border-black/5 dark:border-white/5 ${gripProps?.className || ''}`}
        >
          <IconGrip className="w-4 h-4 pointer-events-none" />
        </div>

        <div className="flex-1 p-3.5 flex flex-col min-w-0">
          <div className="flex justify-between items-start gap-2">
            <div className="min-w-0 flex-1">
              {viewFormat === 'snazzy' ? (
                <>
                  <h3
                    onClick={(e) => copyField(e, cleanTitle(fields.title), 'Title')}
                    className="text-sm font-bold text-gray-900 dark:text-white leading-snug mb-0.5 cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors inline-block"
                    title="Click to copy title"
                  >
                    {cleanTitle(fields.title)}
                  </h3>
                  <div
                    onClick={(e) => copyField(e, formatAuthorsAPS(fields.author), 'Authors')}
                    className="text-xs text-gray-600 dark:text-gray-400 mb-2 truncate cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
                    title="Click to copy authors"
                  >
                    {formatAuthorsAPS(fields.author)}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    {fields.journal && (
                      <span
                        onClick={(e) => copyField(e, fields.journal, 'Journal')}
                        className="bg-white/50 dark:bg-black/20 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide border border-black/5 dark:border-white/5 cursor-pointer hover:bg-white dark:hover:bg-slate-700 transition-colors"
                        title="Copy Journal"
                      >
                        {fields.journal}
                      </span>
                    )}
                    {fields.year && (
                      <span
                        onClick={(e) => copyField(e, fields.year, 'Year')}
                        className="bg-white/50 dark:bg-black/20 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-semibold border border-black/5 dark:border-white/5 cursor-pointer hover:bg-white dark:hover:bg-slate-700 transition-colors"
                        title="Copy Year"
                      >
                        {fields.year}
                      </span>
                    )}
                    {fields.volume && (
                      <span
                        onClick={(e) => copyField(e, fields.volume, 'Volume')}
                        className="bg-white/50 dark:bg-black/20 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-semibold border border-black/5 dark:border-white/5 cursor-pointer hover:bg-white dark:hover:bg-slate-700 transition-colors"
                        title="Copy Volume"
                      >
                        Vol {fields.volume}
                      </span>
                    )}
                    {entry.verified && (
                      <span
                        className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded font-semibold text-[10px] border border-emerald-200 dark:border-emerald-800/40 inline-flex items-center gap-1 shadow-sm"
                        title={`Verified with Inspire HEP (${entry.verified.inspireKey || ''})`}
                      >
                        <IconCheck className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <div
                  onClick={(e) => copyField(e, getFormattedString(entry, viewFormat), `${viewFormat.toUpperCase()} citation`)}
                  className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed font-serif cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 p-1.5 -ml-1.5 rounded transition-colors"
                  title={`Click to copy full ${viewFormat.toUpperCase()} citation`}
                >
                  {getFormattedString(entry, viewFormat)}
                </div>
              )}
            </div>

            <button onClick={() => onDelete(entry.id)} className="text-gray-400 hover:text-red-500 p-1 shrink-0 bg-white/50 dark:bg-white/10 hover:bg-red-50 rounded transition-colors" title="Delete Reference">
              <IconTrash className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-1 items-center">
            <AnimatePresence>
              {(entry.tags || []).map(tag => (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  key={tag}
                  className="inline-flex items-center gap-0.5 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800/40 text-[10px] px-1.5 py-0.5 rounded font-medium"
                >
                  {tag}
                  <button onClick={() => handleRemoveTag(tag)} className="hover:text-red-500 rounded-full ml-0.5">&times;</button>
                </motion.span>
              ))}
            </AnimatePresence>
            <input
              type="text"
              placeholder="+ Tag"
              className="text-[10px] bg-transparent border border-gray-200 dark:border-white/10 hover:border-gray-300 rounded px-1.5 py-0.5 w-16 focus:outline-none focus:border-indigo-500 focus:w-24 transition-all bg-white/40 dark:bg-black/20 focus:bg-white dark:focus:bg-slate-700 text-gray-800 dark:text-gray-200"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
            />
          </div>

          <div className="mt-3 pt-3 border-t border-black/5 dark:border-white/5 flex-1 flex flex-col">
            <Reorder.Group
              as="div"
              axis="y"
              values={entry.quotes || []}
              onReorder={(newQuotes) => onUpdate(entry.id, { quotes: newQuotes })}
              className="space-y-1.5 mb-2 w-full list-none"
            >
              {(entry.quotes || []).map((quote) => (
                <QuoteItem key={quote.id} quote={quote} onDelete={handleDeleteQuote} />
              ))}
            </Reorder.Group>

            <div className="flex gap-1.5 mt-auto">
              <input
                type="text"
                placeholder="Add a mental note or quote..."
                className="flex-1 bg-white/50 dark:bg-black/20 border border-black/5 dark:border-white/5 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-700 text-gray-800 dark:text-gray-200 transition-colors"
                value={newQuoteText}
                onChange={(e) => setNewQuoteText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddQuote()}
              />
              <button onClick={handleAddQuote} className="px-2.5 py-1 bg-gray-900 dark:bg-indigo-600 text-white text-xs font-medium rounded hover:bg-gray-800 dark:hover:bg-indigo-700 transition-colors shrink-0">
                Save
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white/60 dark:bg-black/30 border-t border-black/5 dark:border-white/5 px-3.5 py-2 flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <span
          onClick={(e) => copyField(e, citationKey, 'Citation Key')}
          className="text-[10px] font-mono text-gray-500 dark:text-gray-400 truncate max-w-[80px] sm:max-w-[100px] cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          title="Copy Citation Key"
        >
          {citationKey}
        </span>
        <div className="flex gap-1 sm:gap-1.5 shrink-0 flex-wrap justify-end ml-auto">
          {doiUrl && (
            <a href={doiUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[10px] font-semibold text-fuchsia-700 dark:text-fuchsia-300 bg-white/80 dark:bg-fuchsia-900/40 border border-fuchsia-200 dark:border-fuchsia-800/40 px-1.5 py-1 rounded hover:bg-fuchsia-50 dark:hover:bg-fuchsia-800/60 transition-colors shadow-sm" title="Open DOI">
              <IconLink className="w-3 h-3" /> <span className="hidden sm:inline">DOI</span>
            </a>
          )}
          <button
            onClick={() => onVerify?.(entry.id)}
            className={`flex items-center gap-1 text-[10px] font-semibold border px-1.5 py-1 rounded transition-colors shadow-sm ${
              entry.verified
                ? 'text-emerald-700 dark:text-emerald-300 bg-white/80 dark:bg-emerald-900/40 border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-50 dark:hover:bg-emerald-800/60'
                : 'text-emerald-700 dark:text-emerald-300 bg-white/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-50 dark:hover:bg-emerald-900/50'
            }`}
            title="Verify against Inspire HEP and auto-fill missing info"
          >
            <IconShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">{entry.verified ? 'Verified' : 'Verify'}</span>
          </button>
          <a href={inspireUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-white/80 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-800/40 px-1.5 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-800/60 transition-colors shadow-sm" title="Search InspireHEP">
            <IconExternalLink className="w-3 h-3" /> <span className="hidden sm:inline">Inspire</span>
          </a>
          <a href={scholarUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-white/80 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800/40 px-1.5 py-1 rounded hover:bg-emerald-50 dark:hover:bg-emerald-800/60 transition-colors shadow-sm" title="Search Google Scholar">
            <IconGraduationCap className="w-3 h-3" /> <span className="hidden sm:inline">Scholar</span>
          </a>
          <a href={arxivUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[10px] font-semibold text-red-700 dark:text-red-300 bg-white/80 dark:bg-red-900/40 border border-red-200 dark:border-red-800/40 px-1.5 py-1 rounded hover:bg-red-50 dark:hover:bg-red-800/60 transition-colors shadow-sm" title={eprint ? "Open arXiv link" : "Search arXiv"}>
            <IconBook className="w-3 h-3" /> <span className="hidden sm:inline">arXiv</span>
          </a>
          <a href={semanticUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-white/80 dark:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-800/40 px-1.5 py-1 rounded hover:bg-indigo-50 dark:hover:bg-indigo-800/60 transition-colors shadow-sm hidden lg:flex" title="Search Semantic Scholar">
            <IconNetwork className="w-3 h-3" /> <span className="hidden xl:inline">Semantic</span>
          </a>

          <div className="w-px h-4 bg-gray-300 dark:bg-white/10 mx-0.5 my-auto hidden sm:block"></div>

          <button onClick={handleCopyCite} className="flex items-center gap-1 text-[10px] font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-slate-700 border border-gray-200 dark:border-white/10 px-1.5 py-1 rounded hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors shadow-sm">
            <IconCopy className="w-3 h-3" /> \cite
          </button>
          <button onClick={handleCopyFormat} className="flex items-center gap-1 text-[10px] font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-slate-700 border border-gray-200 dark:border-white/10 px-1.5 py-1 rounded hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors shadow-sm">
            <IconCopy className="w-3 h-3" /> <span className="hidden sm:inline">{viewFormat === 'snazzy' ? 'BibTeX' : viewFormat.toUpperCase()}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const SortableReferenceCard = ({ entry, viewMode, onDelete, onUpdate, viewFormat, onShowToast, isHighlighted, onVerify }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: entry.id,
    transition: {
      duration: 300,
      easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
    }
  });

  const style = {
    ...(transform ? {
      transform: CSS.Transform.toString(transform),
      transition: isDragging ? 'none' : transition,
    } : {}),
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className={viewMode === 'compact' ? "border-b border-gray-100 dark:border-white/5 last:border-b-0 bg-white dark:bg-slate-800" : "h-full"}>
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={recoilTransition}
        className="h-full"
      >
        <ReferenceCard
          entry={entry}
          onDelete={onDelete}
          onUpdate={onUpdate}
          viewFormat={viewFormat}
          viewMode={viewMode}
          onShowToast={onShowToast}
          isHighlighted={isHighlighted}
          onVerify={onVerify}
          gripProps={{
            ...attributes,
            ...listeners,
            className: "cursor-grab active:cursor-grabbing touch-none select-none"
          }}
        />
      </motion.div>
    </div>
  );
};

export default function App() {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 1024 : false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [projects, setProjects] = useState(() => {
    const saved = localStorage.getItem('bibtex_projects');
    if (saved) return JSON.parse(saved);

    const oldSaved = localStorage.getItem('bibtex_references');
    if (oldSaved) {
      return [{ id: 'proj_main', name: 'Main Library', isTemplate: false, references: JSON.parse(oldSaved) }];
    }
    return [{ id: 'proj_main', name: 'My Project', isTemplate: false, references: [] }];
  });

  const [activeProjectId, setActiveProjectId] = useState(projects[0]?.id);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  const [composerOpen, setComposerOpen] = useState(false);
  const [composerMinimized, setComposerMinimized] = useState(false);
  const [bibtexInput, setBibtexInput] = useState('');

  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('bibtex_isDarkMode') === 'true');
  const [sidebarWidth, setSidebarWidth] = useState(() => parseInt(localStorage.getItem('bibtex_sidebarWidth')) || 288);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return false;
    return localStorage.getItem('bibtex_isSidebarOpen') === 'true';
  });
  const [viewFormat, setViewFormat] = useState(() => localStorage.getItem('bibtex_viewFormat') || 'snazzy');
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('bibtex_viewMode') || 'list');

  // Manuscript Split View State
  const [isSplitView, setIsSplitView] = useState(() => localStorage.getItem('bibtex_isSplitView') === 'true');
  const [splitPercent, setSplitPercent] = useState(() => {
    const saved = localStorage.getItem('bibtex_splitPercent');
    return saved ? parseFloat(saved) : 50;
  });
  const [isSplitResizing, setIsSplitResizing] = useState(false);
  const [pdfData, setPdfData] = useState(null);
  const [pdfFileName, setPdfFileName] = useState('');
  const [highlightedRefId, setHighlightedRefId] = useState(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [verifyTargetRefId, setVerifyTargetRefId] = useState(null);
  const splitContainerRef = useRef(null);

  // Restore stored PDF from IndexedDB when workspace/project opens or refreshes
  useEffect(() => {
    let isCurrent = true;
    if (activeProjectId) {
      loadManuscriptPdf(activeProjectId).then((record) => {
        if (!isCurrent) return;
        if (record && record.data) {
          setPdfData(record.data);
          setPdfFileName(record.name || 'manuscript.pdf');
        } else {
          setPdfData(null);
          setPdfFileName('');
        }
      });
    }
    return () => {
      isCurrent = false;
    };
  }, [activeProjectId]);

  const [isResizing, setIsResizing] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [editingProjectName, setEditingProjectName] = useState('');

  const activeProject = projects.find(p => p.id === activeProjectId);

  useEffect(() => {
    localStorage.setItem('bibtex_projects', JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem('bibtex_sidebarWidth', sidebarWidth);
    localStorage.setItem('bibtex_isSidebarOpen', isSidebarOpen);
    localStorage.setItem('bibtex_viewFormat', viewFormat);
    localStorage.setItem('bibtex_viewMode', viewMode);
    localStorage.setItem('bibtex_isDarkMode', isDarkMode);
    localStorage.setItem('bibtex_isSplitView', isSplitView);
    localStorage.setItem('bibtex_splitPercent', splitPercent);
  }, [sidebarWidth, isSidebarOpen, viewFormat, viewMode, isDarkMode, isSplitView, splitPercent]);

  useEffect(() => {
    if (!isSplitResizing) return;
    const handleMouseMove = (e) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      let newPercent = (relativeX / rect.width) * 100;
      if (newPercent < 20) newPercent = 20;
      if (newPercent > 80) newPercent = 80;
      setSplitPercent(newPercent);
    };
    const handleMouseUp = () => setIsSplitResizing(false);
    document.body.classList.add('cursor-col-resize', 'select-none');
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.body.classList.remove('cursor-col-resize', 'select-none');
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isSplitResizing]);

  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e) => {
      let newWidth = e.clientX;
      if (newWidth < 200) newWidth = 200;
      if (newWidth > 600) newWidth = 600;
      setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => setIsResizing(false);
    document.body.classList.add('cursor-col-resize', 'select-none');
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.body.classList.remove('cursor-col-resize', 'select-none');
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      setProjects(prev => prev.map(p => {
        if (p.id === activeProjectId) {
          const oldIndex = p.references.findIndex(r => r.id === active.id);
          const newIndex = p.references.findIndex(r => r.id === over?.id);
          return { ...p, references: arrayMove(p.references, oldIndex, newIndex) };
        }
        return p;
      }));
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSelectReferenceFromPdf = (refId) => {
    setHighlightedRefId(refId);
    setTimeout(() => {
      const el = document.getElementById(`ref-card-${refId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    setTimeout(() => {
      setHighlightedRefId(prev => prev === refId ? null : prev);
    }, 3500);
  };

  const handleAddQuoteFromPdf = (refId, text) => {
    const newQuote = { id: generateId(), text: text.trim() };
    setProjects(prev => prev.map(p => {
      if (p.id === activeProjectId) {
        return {
          ...p,
          references: p.references.map(r => r.id === refId ? {
            ...r,
            quotes: [...(r.quotes || []), newQuote]
          } : r)
        };
      }
      return p;
    }));
    showToast('Quote saved from manuscript to reference!');
  };

  const handleUploadPdf = async (file) => {
    if (!file) return;
    try {
      const record = await saveManuscriptPdf(activeProjectId, file, file.name);
      setPdfData(record.data);
      setPdfFileName(file.name);
      showToast(`Saved "${file.name}"! Persisted across refreshes.`);
    } catch (err) {
      console.error(err);
      showToast('Failed to save manuscript PDF locally.');
    }
  };

  const handleRemovePdf = async () => {
    if (window.confirm("Remove this manuscript PDF from this workspace?")) {
      await deleteManuscriptPdf(activeProjectId);
      setPdfData(null);
      setPdfFileName('');
      showToast('Manuscript PDF removed.');
    }
  };

  const createProject = (name = "New Project", templateRef = []) => {
    const newProj = {
      id: generateId(),
      name,
      isTemplate: false,
      references: templateRef.map(ref => ({ ...ref, id: generateId() }))
    };
    setProjects(prev => [...prev, newProj]);
    setActiveProjectId(newProj.id);
    if (isMobile) setIsSidebarOpen(false);
  };

  const deleteProject = (id) => {
    if (projects.length <= 1) return showToast("Cannot delete the last project.");
    if (window.confirm("Delete this project and all its references?")) {
      const nextProjects = projects.filter(p => p.id !== id);
      setProjects(nextProjects);
      if (activeProjectId === id) setActiveProjectId(nextProjects[0].id);
    }
  };

  const toggleTemplate = (id) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, isTemplate: !p.isTemplate } : p));
  };

  const cloneProject = (proj) => {
    createProject(`${proj.name} (Copy)`, proj.references);
    showToast(`Cloned ${proj.name}`);
  };

  const startEditingProject = (proj) => {
    setEditingProjectId(proj.id);
    setEditingProjectName(proj.name);
  };

  const saveProjectName = (id) => {
    if (editingProjectName.trim()) {
      setProjects(prev => prev.map(p => p.id === id ? { ...p, name: editingProjectName.trim() } : p));
    }
    setEditingProjectId(null);
  };

  const handleImportBibtex = () => {
    let rawInput = bibtexInput.trim();
    if (!rawInput) {
      showToast("Please enter references first.");
      return;
    }

    rawInput = rawInput.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');

    const newEntries = rawInput.includes('@') ? parseBibTeX(rawInput) : parsePlaintext(rawInput);
    if (newEntries.length === 0) {
      showToast("No valid entries found.");
      return;
    }

    const existingKeys = new Set(activeProject.references.map(r => r.citationKey));
    const uniqueEntries = [];
    let duplicateCount = 0;

    newEntries.forEach(entry => {
      if (existingKeys.has(entry.citationKey)) {
        duplicateCount++;
      } else {
        uniqueEntries.push(entry);
        existingKeys.add(entry.citationKey);
      }
    });

    if (uniqueEntries.length === 0) {
      showToast(`${duplicateCount} duplicate(s) skipped.`);
      setBibtexInput('');
      setComposerOpen(false);
      return;
    }

    setProjects(prev => prev.map(p => {
      if (p.id === activeProjectId) {
        return { ...p, references: [...uniqueEntries, ...p.references] };
      }
      return p;
    }));
    setBibtexInput('');
    setComposerOpen(false);

    let msg = `Added ${uniqueEntries.length} reference(s).`;
    if (duplicateCount > 0) msg += ` ${duplicateCount} duplicate(s) skipped.`;
    showToast(msg);
  };

  const updateReference = (refId, updates) => {
    setProjects(prev => prev.map(p => {
      if (p.id === activeProjectId) {
        return { ...p, references: p.references.map(r => r.id === refId ? { ...r, ...updates } : r) };
      }
      return p;
    }));
  };

  const handleUpdateReferences = (updatedRefs) => {
    const updatedMap = new Map(updatedRefs.map(r => [r.id, r]));
    setProjects(prev => prev.map(p => {
      if (p.id === activeProjectId) {
        return {
          ...p,
          references: p.references.map(r => updatedMap.has(r.id) ? updatedMap.get(r.id) : r)
        };
      }
      return p;
    }));
  };

  const handleOpenVerifyForRef = (refId) => {
    setVerifyTargetRefId(refId);
    setIsVerifyModalOpen(true);
  };

  const deleteReference = (refId) => {
    setProjects(prev => prev.map(p => {
      if (p.id === activeProjectId) {
        return { ...p, references: p.references.filter(r => r.id !== refId) };
      }
      return p;
    }));
  };

  const handleExportWorkspace = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(projects, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `workspace_backup_${new Date().toISOString().slice(0, 10)}.json`);
    dlAnchorElem.click();
  };

  const handleImportWorkspace = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        if (Array.isArray(imported)) {
          setProjects(imported);
          setActiveProjectId(imported[0]?.id);
          showToast("Workspace imported successfully!");
        }
      } catch (err) {
        showToast("Invalid JSON file.");
      }
    };
    reader.readAsText(file);
  };

  const handleHeaderNameChange = (e) => {
    const newName = e.target.value;
    setProjects(prev => prev.map(p =>
      p.id === activeProjectId ? { ...p, name: newName } : p
    ));
  };

  const filteredReferences = (activeProject?.references || []).filter(ref => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const tagMatch = (ref.tags || []).some(t => t.toLowerCase().includes(q));
    return tagMatch ||
      ref.citationKey.toLowerCase().includes(q) ||
      Object.values(ref.fields).some(val => val.toLowerCase().includes(q)) ||
      (ref.quotes || []).some(quote => quote.text.toLowerCase().includes(q));
  });

  const getContainerClasses = () => {
    if (viewMode === 'grid') return "grid grid-cols-1 lg:grid-cols-2 gap-4 items-start";
    if (viewMode === 'compact') return "flex flex-col bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-white/5 overflow-hidden max-w-5xl mx-auto";
    return "flex flex-col gap-4 max-w-4xl mx-auto";
  };

  if (!activeProject) return null;

  return (
    <div className={`flex h-screen w-full bg-slate-100 dark:bg-slate-900 font-sans text-gray-900 dark:text-gray-100 overflow-hidden relative transition-colors duration-300 ${isDarkMode ? 'dark' : ''}`}>

      <AnimatePresence>
        {isSidebarOpen && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 z-40 backdrop-blur-sm lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <div
        className={`bg-gray-900 text-gray-300 transition-transform duration-300 ease-in-out flex flex-col fixed lg:relative z-50 lg:z-10 h-full shrink-0 shadow-2xl lg:shadow-none overflow-hidden ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{ width: isMobile ? (isSidebarOpen ? '85vw' : '0px') : (isSidebarOpen ? `${sidebarWidth}px` : '0px') }}
      >
        {isSidebarOpen && !isMobile && (
          <div
            className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-indigo-500 z-20 transition-colors"
            onMouseDown={(e) => { e.preventDefault(); setIsResizing(true); }}
          />
        )}
        <div className="p-4 border-b border-gray-800 flex items-center justify-between min-w-[200px]">
          <h2 className="font-bold text-white tracking-wide">Workspaces</h2>
          <button onClick={() => createProject('New Project')} className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white" title="New Project">
            <IconPlus className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1 min-w-[200px]">
          {projects.map(proj => (
            <div
              key={proj.id}
              className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition-colors ${activeProjectId === proj.id ? 'bg-indigo-600 text-white' : 'hover:bg-gray-800'}`}
              onClick={() => { setActiveProjectId(proj.id); if (isMobile) setIsSidebarOpen(false); }}
            >
              <div className="flex items-center gap-2 truncate flex-1 pr-2">
                <IconFolder className="w-4 h-4 shrink-0" />
                {editingProjectId === proj.id ? (
                  <input
                    type="text"
                    autoFocus
                    className="bg-transparent text-white border-b border-white outline-none w-full"
                    value={editingProjectName}
                    onChange={(e) => setEditingProjectName(e.target.value)}
                    onBlur={() => saveProjectName(proj.id)}
                    onKeyDown={(e) => e.key === 'Enter' && saveProjectName(proj.id)}
                    onClick={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span
                    className="truncate text-sm font-medium w-full block"
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startEditingProject(proj);
                    }}
                  >
                    {proj.name}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => { e.stopPropagation(); toggleTemplate(proj.id); }} className="hover:text-yellow-400" title="Toggle Template">
                  <IconStar className="w-3.5 h-3.5" filled={proj.isTemplate} />
                </button>
                {proj.isTemplate && (
                  <button onClick={(e) => { e.stopPropagation(); cloneProject(proj); }} className="hover:text-white" title="Clone from Template">
                    <IconCopy className="w-3.5 h-3.5" />
                  </button>
                )}
                <button onClick={(e) => { e.stopPropagation(); startEditingProject(proj); }} className="hover:text-white" title="Rename">
                  <IconEdit className="w-3.5 h-3.5" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); deleteProject(proj.id); }} className="hover:text-red-400" title="Delete Workspace">
                  <IconTrash className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-800 min-w-[200px]">
          <button onClick={handleExportWorkspace} className="w-full mb-2 py-1.5 px-3 text-sm bg-gray-800 hover:bg-gray-700 rounded text-center transition-colors">
            Export Workspace
          </button>
          <label className="block w-full py-1.5 px-3 text-sm bg-gray-800 hover:bg-gray-700 rounded text-center cursor-pointer transition-colors">
            Import Workspace
            <input type="file" accept=".json" className="hidden" onChange={handleImportWorkspace} />
          </label>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">

        <header className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-white/5 px-4 sm:px-6 py-3 shadow-sm z-10 flex flex-col lg:flex-row items-center justify-between gap-3 shrink-0 transition-colors">

          <div className="flex items-center justify-between w-full lg:w-auto lg:flex-1 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-md text-gray-500 dark:text-gray-400 transition-colors shrink-0">
                <IconMenu />
              </button>
              <input
                type="text"
                value={activeProject.name}
                onChange={handleHeaderNameChange}
                className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white bg-transparent border-b-2 border-transparent hover:border-gray-200 dark:hover:border-white/20 focus:border-indigo-500 dark:focus:border-indigo-400 focus:bg-gray-50 dark:focus:bg-slate-800 outline-none transition-all px-1 py-0.5 rounded-t-sm w-[120px] sm:w-[150px] lg:w-[200px] xl:w-[250px] truncate"
                placeholder="Project Name"
              />
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-full shrink-0 hidden sm:inline-block">
                {activeProject.references.length} papers
              </span>
            </div>

            <div className="lg:hidden flex items-center gap-2">
              <button
                onClick={() => {
                  setVerifyTargetRefId(null);
                  setIsVerifyModalOpen(true);
                }}
                className="p-1.5 rounded text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-slate-700 transition-colors"
                title="Verify References with Inspire HEP"
              >
                <IconShieldCheck className="w-5 h-5" />
              </button>
              <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                {isDarkMode ? <IconSun className="w-5 h-5" /> : <IconMoon className="w-5 h-5" />}
              </button>
              <button
                onClick={() => setIsSplitView(!isSplitView)}
                className={`p-1.5 rounded transition-colors ${isSplitView ? 'bg-indigo-600 text-white' : 'text-gray-400 bg-gray-100 dark:bg-slate-800'}`}
                title="Toggle Manuscript Split View"
              >
                <IconSplit className="w-4 h-4" />
              </button>
              <div className="flex items-center bg-gray-100 dark:bg-slate-800 rounded-md p-0.5 border border-gray-200 dark:border-white/5 shrink-0">
                <button onClick={() => setViewMode('list')} className={`p-1 rounded ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-gray-400'}`}><IconList className="w-4 h-4" /></button>
                <button onClick={() => setViewMode('grid')} className={`p-1 rounded ${viewMode === 'grid' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-gray-400'}`}><IconGrid className="w-4 h-4" /></button>
                <button onClick={() => setViewMode('compact')} className={`p-1 rounded ${viewMode === 'compact' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-gray-400'}`}><IconCompact className="w-4 h-4" /></button>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-[400px] flex justify-center shrink-0 order-3 lg:order-2">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search authors, tags, quotes..."
                className="w-full pl-10 pr-4 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-white/10 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:bg-white dark:focus:bg-slate-700 dark:text-white transition-all"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <svg className="w-4 h-4 text-gray-400 absolute left-4 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            </div>
          </div>

          <div className="flex items-center justify-between lg:justify-end w-full lg:w-auto lg:flex-1 gap-3 order-2 lg:order-3">
            <div className="hidden lg:flex items-center bg-gray-100 dark:bg-slate-800 rounded-md p-1 border border-gray-200 dark:border-white/5 w-full lg:w-auto justify-between shrink-0">
              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase px-2 hidden sm:inline-block">Format</span>
              <select
                value={viewFormat}
                onChange={(e) => setViewFormat(e.target.value)}
                className="bg-white dark:bg-slate-700 dark:text-white border-none text-xs font-medium rounded outline-none py-1 px-1.5 cursor-pointer shadow-sm w-full sm:w-auto flex-1 text-center sm:text-left"
              >
                <option value="snazzy">SNAZZY</option>
                <option value="aps">APS</option>
                <option value="ieee">IEEE</option>
              </select>
            </div>

            <div className="hidden lg:flex items-center gap-2.5">
              <button
                onClick={() => {
                  setVerifyTargetRefId(null);
                  setIsVerifyModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-sm transition-all shadow-emerald-600/20 active:scale-95"
                title="Verify references against Inspire HEP and auto-fill missing fields"
              >
                <IconShieldCheck className="w-4 h-4" />
                <span>Verify References</span>
              </button>

              <button
                onClick={() => setIsSplitView(!isSplitView)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all shadow-sm ${
                  isSplitView
                    ? 'bg-indigo-600 text-white shadow-indigo-500/20 ring-2 ring-indigo-400'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 border border-gray-200 dark:border-white/5'
                }`}
                title="Toggle Split View with PDF Manuscript"
              >
                <IconSplit className="w-4 h-4" />
                <span>{isSplitView ? 'Split View Active' : 'Manuscript Split'}</span>
              </button>

              <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                {isDarkMode ? <IconSun className="w-5 h-5" /> : <IconMoon className="w-5 h-5" />}
              </button>
              <div className="flex items-center bg-gray-100 dark:bg-slate-800 rounded-md p-0.5 border border-gray-200 dark:border-white/5 shrink-0">
                <button onClick={() => setViewMode('list')} className={`p-1 rounded ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-gray-400 hover:text-gray-600'}`} title="List View">
                  <IconList className="w-4 h-4" />
                </button>
                <button onClick={() => setViewMode('grid')} className={`p-1 rounded ${viewMode === 'grid' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-gray-400 hover:text-gray-600'}`} title="Grid View">
                  <IconGrid className="w-4 h-4" />
                </button>
                <button onClick={() => setViewMode('compact')} className={`p-1 rounded ${viewMode === 'compact' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-gray-400 hover:text-gray-600'}`} title="Compact View">
                  <IconCompact className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </header>

        <div ref={splitContainerRef} className="flex-1 flex overflow-hidden relative">
          {/* Left Pane: Manuscript PDF Viewer */}
          {isSplitView && (
            <>
              <div
                className="h-full shrink-0 flex flex-col overflow-hidden transition-all duration-75"
                style={{ width: isMobile ? '100%' : `${splitPercent}%` }}
              >
                <ManuscriptViewer
                  pdfData={pdfData}
                  pdfFileName={pdfFileName}
                  onUploadPdf={handleUploadPdf}
                  onRemovePdf={handleRemovePdf}
                  references={activeProject.references}
                  onSelectReference={handleSelectReferenceFromPdf}
                  onAddQuoteToReference={handleAddQuoteFromPdf}
                  onShowToast={showToast}
                />
              </div>

              {/* Draggable Divider */}
              {!isMobile && (
                <div
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setIsSplitResizing(true);
                  }}
                  className="w-2 h-full bg-slate-200 dark:bg-slate-800 hover:bg-indigo-500 cursor-col-resize z-20 shrink-0 transition-colors relative group select-none flex items-center justify-center"
                  title="Drag to resize split panes"
                >
                  <div className="w-1 h-8 bg-gray-400 dark:bg-slate-600 group-hover:bg-white rounded-full transition-colors" />
                </div>
              )}
            </>
          )}

          {/* Right Pane: References & Quotes Library */}
          {(!isSplitView || !isMobile) && (
            <div
              className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 dark:bg-slate-900 relative transition-colors duration-300"
              style={isSplitView && !isMobile ? { width: `${100 - splitPercent}%` } : { width: '100%' }}
            >
              <div className={`${isSplitView ? 'max-w-3xl' : 'max-w-6xl'} mx-auto pb-24`}>
                {filteredReferences.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-[60vh] text-gray-400 dark:text-gray-600 px-4 text-center">
                    <IconFolder className="w-20 h-20 sm:w-24 sm:h-24 mb-4 text-gray-300 dark:text-gray-800" />
                    <p className="text-base sm:text-lg font-medium text-gray-500 dark:text-gray-500">No publications found.</p>
                    <p className="text-xs sm:text-sm mt-1">Add references using the + button below.</p>
                  </div>
                ) : (
                  searchQuery ? (
                    <motion.div layout className={getContainerClasses()}>
                      <AnimatePresence>
                        {filteredReferences.map(ref => (
                          <motion.div
                            layout
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={recoilTransition}
                            key={ref.id}
                            className={viewMode === 'compact' ? "border-b border-gray-100 dark:border-white/5 last:border-b-0" : "h-full"}
                          >
                            <ReferenceCard
                              entry={ref}
                              onDelete={deleteReference}
                              onUpdate={updateReference}
                              viewFormat={viewFormat}
                              viewMode={viewMode}
                              onShowToast={showToast}
                              isHighlighted={highlightedRefId === ref.id}
                              onVerify={handleOpenVerifyForRef}
                              gripProps={{ className: "cursor-not-allowed opacity-50 pointer-events-none" }}
                            />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </motion.div>
                  ) : (
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                      <SortableContext
                        items={activeProject.references.map(r => r.id)}
                        strategy={viewMode === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}
                      >
                        <motion.div layout className={getContainerClasses()}>
                          <AnimatePresence>
                            {activeProject.references.map(ref => (
                              <SortableReferenceCard
                                key={ref.id}
                                entry={ref}
                                onDelete={deleteReference}
                                onUpdate={updateReference}
                                viewFormat={viewFormat}
                                viewMode={viewMode}
                                onShowToast={showToast}
                                isHighlighted={highlightedRefId === ref.id}
                                onVerify={handleOpenVerifyForRef}
                              />
                            ))}
                          </AnimatePresence>
                        </motion.div>
                      </SortableContext>
                    </DndContext>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {!composerOpen && (
          <button
            onClick={() => setComposerOpen(true)}
            className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all flex items-center justify-center z-[60] group"
          >
            <IconPlus className="w-6 h-6 group-hover:scale-110 transition-transform" />
          </button>
        )}

        {composerOpen && (
          <div className={`fixed bottom-0 right-0 md:right-8 w-full md:w-[450px] bg-white dark:bg-slate-800 rounded-t-xl shadow-[0_-10px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.4)] border border-gray-200 dark:border-white/5 flex flex-col transition-all duration-300 z-[70] ${composerMinimized ? 'h-12' : 'h-[65vh] md:h-[450px]'}`}>
            <div
              className="bg-gray-900 dark:bg-slate-950 text-white px-4 py-2.5 rounded-t-xl flex justify-between items-center cursor-pointer shrink-0"
              onClick={() => setComposerMinimized(!composerMinimized)}
            >
              <h3 className="font-semibold text-sm">Add References</h3>
              <div className="flex gap-3 items-center">
                <button type="button" className="hover:text-gray-300" onClick={(e) => { e.stopPropagation(); setComposerMinimized(!composerMinimized); }}>
                  {composerMinimized ? <IconPlus className="w-4 h-4" /> : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12" strokeWidth="2" strokeLinecap="round"></line></svg>}
                </button>
                <button type="button" className="hover:text-red-400" onClick={(e) => { e.stopPropagation(); setComposerOpen(false); }}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
              </div>
            </div>

            {!composerMinimized && (
              <div className="p-4 flex flex-col gap-3 h-full overflow-hidden">
                <textarea
                  className="w-full flex-1 p-3 border border-gray-200 dark:border-white/10 rounded-md text-base md:text-xs font-mono focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-transparent outline-none resize-none shadow-inner bg-slate-50 dark:bg-slate-900 dark:text-white overflow-y-auto mb-2"
                  placeholder="Paste BibTeX or Plaintext (e.g. APS format) here...&#10;&#10;@article{einstein1905,&#10;  title={Does the Inertia of a Body Depend Upon Its Energy Content?},&#10;  ...&#10;}&#10;&#10;OR&#10;&#10;J. C. Collins and D. E. Soper, Nucl. Phys. B 194, 445 (1982)"
                  value={bibtexInput}
                  onChange={(e) => setBibtexInput(e.target.value)}
                />
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); handleImportBibtex(); }}
                  className="w-full bg-indigo-600 text-white py-3 md:py-2.5 rounded-md font-medium hover:bg-indigo-700 transition-colors shadow-sm text-base md:text-sm mb-4 md:mb-0 shrink-0 select-none cursor-pointer active:bg-indigo-800"
                >
                  Import References
                </button>
              </div>
            )}
          </div>
        )}

        <VerifyModal
          isOpen={isVerifyModalOpen}
          onClose={() => {
            setIsVerifyModalOpen(false);
            setVerifyTargetRefId(null);
          }}
          references={activeProject?.references || []}
          onUpdateReferences={handleUpdateReferences}
          onShowToast={showToast}
          targetReferenceId={verifyTargetRefId}
        />

        {toastMessage && (
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: 50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 50, x: '-50%' }}
              className="fixed bottom-6 sm:bottom-8 left-1/2 bg-gray-900 dark:bg-indigo-600 text-white px-5 sm:px-6 py-2.5 rounded-full shadow-2xl text-xs sm:text-sm font-medium z-[100] whitespace-nowrap text-center max-w-[90vw] truncate pointer-events-none"
            >
              {toastMessage}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}