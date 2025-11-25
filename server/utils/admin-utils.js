const parseAdminEmails = () => {
  const raw = process.env.ADMIN_EMAILS || '';
  return raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
};

const adminEmailSet = new Set(parseAdminEmails());

export const isAdminEmail = (email) => {
  if (!email) return false;
  return adminEmailSet.has(email.toLowerCase());
};

export const getAdminEmails = () => Array.from(adminEmailSet);

