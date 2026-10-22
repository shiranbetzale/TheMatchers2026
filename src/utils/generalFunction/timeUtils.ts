export const formatTimePart = (value: number) => String(value).padStart(2, '0');

export const normalizeMeetingTime = (value?: string | number) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const text = String(value).trim();

  if (/^\d{1,2}$/.test(text)) {
    const hours = Number(text);

    if (hours > 23) {
      return undefined;
    }

    return `${formatTimePart(hours)}:00`;
  }

  const match = text.match(/^(\d{1,2}):(\d{1,2})$/);

  if (!match) {
    return undefined;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours > 23 || minutes > 59) {
    return undefined;
  }

  return `${formatTimePart(hours)}:${formatTimePart(minutes)}`;
};
