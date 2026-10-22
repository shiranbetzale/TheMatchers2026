const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeContactRequest(doc) {
  const data = doc.data() || {};
  const toIso = value => {
    if (!value) {
      return '';
    }

    if (typeof value.toDate === 'function') {
      return value.toDate().toISOString();
    }

    if (value instanceof Date) {
      return value.toISOString();
    }

    return String(value);
  };

  return {
    id: doc.id,
    name: data.name || '',
    email: data.email || '',
    phone: data.phone || '',
    message: data.message || '',
    status: data.status || 'new',
    emailSent: Boolean(data.emailSent),
    emailError: data.emailError || '',
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    readAt: toIso(data.readAt),
    handledAt: toIso(data.handledAt),
  };
}

module.exports = {
  emailRegex,
  normalizeContactRequest,
};
