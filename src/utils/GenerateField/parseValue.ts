export const parseArrayValue = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map(item => String(item));
  }

  if (value === undefined || value === null || value === '') {
    return [];
  }

  const rawValue = String(value);

  try {
    const parsed = JSON.parse(rawValue);

    if (Array.isArray(parsed)) {
      return parsed.map(item => String(item));
    }
  } catch {
    // Fall through to comma parsing.
  }

  return rawValue
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
};

export const parseRangeValue = (
  value: unknown,
  minRange = 0,
  maxRange = 0,
): number[] => {
  const normalizeRange = (items: unknown[]) => {
    const numbers = items.map(item => Number(item));

    if (numbers.length !== 2 || numbers.some(item => !Number.isFinite(item))) {
      return null;
    }

    return numbers;
  };

  if (Array.isArray(value)) {
    const parsedRange = normalizeRange(value);

    if (parsedRange) {
      return parsedRange;
    }
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return [minRange, value];
  }

  if (value && typeof value === 'object') {
    const objectValue = value as Record<string, unknown>;
    const parsedRange = normalizeRange([
      objectValue.min ?? objectValue.from ?? objectValue[0],
      objectValue.max ?? objectValue.to ?? objectValue[1],
    ]);

    if (parsedRange) {
      return parsedRange;
    }
  }

  if (value !== undefined && value !== null && value !== '') {
    const rawValue = String(value).trim();

    try {
      const parsed = JSON.parse(rawValue);

      if (Array.isArray(parsed)) {
        const parsedRange = normalizeRange(parsed);

        if (parsedRange) {
          return parsedRange;
        }
      }

      if (parsed && typeof parsed === 'object') {
        const parsedObject = parsed as Record<string, unknown>;
        const parsedRange = normalizeRange([
          parsedObject.min ?? parsedObject.from ?? parsedObject[0],
          parsedObject.max ?? parsedObject.to ?? parsedObject[1],
        ]);

        if (parsedRange) {
          return parsedRange;
        }
      }
    } catch {
      const commaParts = rawValue.split(',').map(item => item.trim());
      const parsedRange = normalizeRange(commaParts);

      if (parsedRange) {
        return parsedRange;
      }
    }

    const numericValue = Number(rawValue);

    if (Number.isFinite(numericValue)) {
      return [minRange, numericValue];
    }
  }

  return [minRange, maxRange];
};
