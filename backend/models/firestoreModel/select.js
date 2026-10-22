function applySelect(result, selectSpec) {
  if (!selectSpec || !result) {
    return result;
  }

  const omitPassword =
    typeof selectSpec === 'string' && selectSpec.includes('-passwordHash');
  const values = Array.isArray(result) ? result : [result];
  if (omitPassword) {
    values.forEach(value => delete value.passwordHash);
  }
  return Array.isArray(result) ? values : values[0];
}

module.exports = {applySelect};
