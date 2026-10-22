export const formatDigitsWithCommas = (value: unknown) => {
  const digits = String(value || '').replace(/\D+/g, '');

  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};
