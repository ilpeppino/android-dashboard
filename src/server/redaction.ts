const defaultRules: Array<[RegExp, string]> = [
  [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]'],
  [/\b(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}\b/g, '[REDACTED_PHONE]'],
  [/(authorization\s*:\s*bearer\s+)[^\s]+/gi, '$1[REDACTED_TOKEN]'],
  [/(api[_-]?key\s*[=:]\s*)[^\s,;]+/gi, '$1[REDACTED_API_KEY]'],
  [/(token\s*[=:]\s*)[^\s,;]+/gi, '$1[REDACTED_TOKEN]'],
  [/\b-?\d{1,2}\.\d{5,},\s*-?\d{1,3}\.\d{5,}\b/g, '[REDACTED_GPS]']
];

export function redactText(input: string, extraPatterns: string[] = []): string {
  let value = input;
  for (const [re, replacement] of defaultRules) {
    value = value.replace(re, replacement);
  }
  for (const pattern of extraPatterns) {
    const re = new RegExp(pattern, 'ig');
    value = value.replace(re, '[REDACTED]');
  }
  return value;
}
