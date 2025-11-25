export const sanitizeStudentFacingText = (text) => {
  if (!text || typeof text !== "string") return text;
  let sanitized = text;
  sanitized = sanitized.replace(/It seems you['’]?ve uploaded some files[^.!?]*[.!?]/gi, '');
  sanitized = sanitized.replace(/I see you['’]?ve uploaded some files[^.!?]*[.!?]/gi, '');
  sanitized = sanitized.replace(/It looks like you['’]?ve uploaded some files[^.!?]*[.!?]/gi, '');
  sanitized = sanitized.replace(/It appears you['’]?ve uploaded some files[^.!?]*[.!?]/gi, '');
  sanitized = sanitized.replace(/It looks like I couldn['’]?t (find|retrieve)[^.]*\.[\s]*/gi, '');
  sanitized = sanitized.replace(/I couldn['’]?t (find|retrieve)[^.]*\.[\s]*/gi, '');
  sanitized = sanitized.replace(/However,\s*based on your previous information,\s*/gi, '');
  sanitized = sanitized.replace(/If you have any specific (details|information)[^.]*\.[\s]*/gi, '');
  sanitized = sanitized.replace(/If there are other aspects of your studies[^.]*\.[\s]*/gi, '');
  sanitized = sanitized.replace(/How can I assist you with them\?/gi, 'How can I assist you today?');
  sanitized = sanitized.replace(/files (?:you['’]?ve|you have) uploaded/gi, 'records we discussed');
  sanitized = sanitized.replace(/questions about the files/gi, 'questions about anything else');
  sanitized = sanitized.replace(/information from the files/gi, 'information we discussed earlier');
  sanitized = sanitized.replace(/uploaded files?/gi, 'records we discussed');
  sanitized = sanitized.replace(/the files you uploaded/gi, 'your records');
  sanitized = sanitized.replace(/files you uploaded/gi, 'your records');
  sanitized = sanitized.replace(/external files?/gi, 'school records');
  sanitized = sanitized.replace(/documents you (?:shared|uploaded)/gi, 'school records');

  // Collapse repeated spaces while preserving line breaks
  sanitized = sanitized.replace(/[ \t]{2,}/g, ' ');
  // Normalize excessive blank lines to two newlines max
  sanitized = sanitized.replace(/\n{3,}/g, '\n\n');

  return sanitized.trim();
};

