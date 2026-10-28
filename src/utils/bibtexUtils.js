// BibTeX and Reference Utilities

export const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try { return crypto.randomUUID(); } catch (e) { }
  }
  return 'id-' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};

export const decodeLatexAccents = (str) => {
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

export const cleanTitle = (title) => {
  if (!title) return "Untitled Document";
  return decodeLatexAccents(title);
};

export const formatAuthorsAPS = (authorString) => {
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

export const parseBibTeX = (bibtexStr) => {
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

export const parsePlaintext = (text) => {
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

export const getPlaintextQuery = (fields) => {
  let q = [];
  if (fields.author) q.push(formatAuthorsAPS(fields.author));
  if (fields.journal) q.push(fields.journal);
  if (fields.volume) q.push(fields.volume);
  if (fields.pages) q.push(fields.pages);
  if (fields.year) q.push(`(${fields.year})`);
  return q.join(', ');
};

export const getFormattedString = (entry, format) => {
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

export const generateBibTeX = (type = 'article', citationKey, fields) => {
  const preferredOrder = [
    'author', 'title', 'journal', 'booktitle', 'volume', 'number',
    'pages', 'year', 'month', 'doi', 'eprint', 'archivePrefix',
    'primaryClass', 'reportNumber', 'publisher', 'institution',
    'address', 'edition', 'note'
  ];

  const fieldKeys = Object.keys(fields);
  fieldKeys.sort((a, b) => {
    const idxA = preferredOrder.indexOf(a.toLowerCase());
    const idxB = preferredOrder.indexOf(b.toLowerCase());
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });

  const lines = fieldKeys
    .filter(k => fields[k] !== undefined && fields[k] !== null && String(fields[k]).trim() !== '')
    .map(k => `  ${k}={${fields[k]}}`);

  return `@${type || 'article'}{${citationKey},\n${lines.join(',\n')}\n}`;
};

