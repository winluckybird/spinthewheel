import type { WheelOption } from './wheel-engine';

export const MAX_IMPORT_LINES = 1000;
export const MAX_IMPORT_LABEL_LENGTH = 100;

export interface ImportResult {
  options: WheelOption[];
  warnings: string[];
}

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const HEADER_ROW = /^(label|name|option|item)(\s*[,|]\s*weight)?$/i;

function unescapeLabel(label: string): string {
  return label.replace(/\\([\\|])/g, '$1');
}

function splitCsvFields(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"' && current.length === 0) {
      quoted = true;
    } else if (char === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields.filter((field) => field.length > 0);
}

function lastUnescapedPipe(line: string): number {
  for (let index = line.length - 1; index >= 0; index -= 1) {
    if (line[index] === '|' && line[index - 1] !== '\\') return index;
  }
  return -1;
}

function parsePositiveWeight(value: string): number | null {
  const weight = Number(value);
  return Number.isFinite(weight) && weight > 0 ? weight : null;
}

interface ParsedLine {
  labels: string[];
  weight?: number;
  warning?: string;
}

function parseLine(line: string, lineNumber: number, allowHeader: boolean): ParsedLine {
  const trimmed = line.trim();
  if (!trimmed) return { labels: [] };
  if (allowHeader && HEADER_ROW.test(trimmed)) return { labels: [] };

  const separator = lastUnescapedPipe(line);
  if (separator !== -1) {
    const rawLabel = unescapeLabel(line.slice(0, separator).trim());
    const rawWeight = line.slice(separator + 1).trim();
    const weight = rawWeight.length > 0 ? parsePositiveWeight(rawWeight) : undefined;
    if (rawWeight.length > 0 && weight === null) {
      return {
        labels: [],
        warning: `Line ${lineNumber}: weight for "${rawLabel}" must be a positive number.`,
      };
    }
    return { labels: [rawLabel], ...(weight === undefined || weight === null ? {} : { weight }) };
  }

  if (line.includes(',')) {
    const fields = splitCsvFields(line);
    if (fields.length === 0) return { labels: [] };
    const last = fields[fields.length - 1]!;
    const weight = fields.length >= 2 ? parsePositiveWeight(last) : null;
    if (weight !== null) {
      return { labels: [fields[0]!], weight };
    }
    if (fields.length === 2 && /^-?\d+(\.\d+)?$/.test(last)) {
      return {
        labels: [],
        warning: `Line ${lineNumber}: weight for "${fields[0]}" must be a positive number.`,
      };
    }
    return { labels: fields };
  }

  return { labels: [trimmed] };
}

export function parseImportedOptions(text: string): ImportResult {
  const lines = text.split(/\r\n|\r|\n/);
  const warnings: string[] = [];
  const options: WheelOption[] = [];
  const seen = new Set<string>();
  const duplicates: string[] = [];
  let sawContent = false;
  const skippedLines = Math.max(0, lines.length - MAX_IMPORT_LINES);

  for (const [offset, line] of lines.slice(0, MAX_IMPORT_LINES).entries()) {
    const lineNumber = offset + 1;
    const parsed = parseLine(line, lineNumber, !sawContent);
    if (parsed.labels.length > 0) sawContent = true;
    if (parsed.warning) warnings.push(parsed.warning);

    for (const label of parsed.labels) {
      if (label.length === 0) continue;
      if (label.length > MAX_IMPORT_LABEL_LENGTH) {
        warnings.push(`Line ${lineNumber}: label exceeds ${MAX_IMPORT_LABEL_LENGTH} characters and was skipped.`);
        continue;
      }
      if (CONTROL_CHARS.test(label)) {
        warnings.push(`Line ${lineNumber}: label contains unsupported control characters and was skipped.`);
        continue;
      }
      const key = label.toLocaleLowerCase();
      if (seen.has(key)) {
        duplicates.push(label);
        continue;
      }
      seen.add(key);
      options.push({ label, ...(parsed.weight === undefined ? {} : { weight: parsed.weight }) });
    }
  }

  if (duplicates.length > 0) {
    const shown = duplicates.slice(0, 5).join(', ');
    const more = duplicates.length > 5 ? ` and ${duplicates.length - 5} more` : '';
    warnings.push(`Ignored ${duplicates.length} duplicate entries (first occurrence kept): ${shown}${more}.`);
  }
  if (skippedLines > 0) {
    warnings.push(`Only the first ${MAX_IMPORT_LINES} lines were imported; ${skippedLines} lines were skipped.`);
  }
  if (options.length === 0 && warnings.length === 0) {
    warnings.push('No valid entries found. Use one name per line or label,weight / label|weight.');
  }

  return { options, warnings };
}

export function displayWeight(option: WheelOption): number {
  return option.weight ?? 1;
}

export function setOptionWeight(
  options: readonly WheelOption[],
  index: number,
  weight: number,
): WheelOption[] {
  if (index < 0 || index >= options.length || !Number.isFinite(weight) || weight <= 0) {
    return [...options];
  }
  return options.map((option, position) =>
    position === index ? { ...option, weight } : { ...option },
  );
}
