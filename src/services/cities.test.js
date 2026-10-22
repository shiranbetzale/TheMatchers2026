const buildResponse = records => ({
  ok: true,
  json: async () => ({
    success: true,
    result: {records, total: records.length},
  }),
});

beforeEach(() => {
  jest.resetModules();
  global.fetch = jest.fn();
});

describe('fetchIsraelCities', () => {
  test('returns the first 20 cities for a short/empty query', async () => {
    const records = Array.from({length: 25}, (_, index) => ({
      _id: index + 1,
      'שם_ישוב': `עיר ${index + 1}`,
    }));
    global.fetch.mockResolvedValue(buildResponse(records));

    const {fetchIsraelCities} = require('./cities');
    const results = await fetchIsraelCities('');

    expect(results).toHaveLength(20);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('filters cities by a case-insensitive substring match', async () => {
    global.fetch.mockResolvedValue(
      buildResponse([
        {_id: 1, 'שם_ישוב': 'תל אביב'},
        {_id: 2, 'שם_ישוב': 'חיפה'},
      ]),
    );

    const {fetchIsraelCities} = require('./cities');
    const results = await fetchIsraelCities('חיפ');

    expect(results.map(city => city.label)).toEqual(['חיפה']);
  });

  test('strips parenthetical qualifiers and de-duplicates city names', async () => {
    global.fetch.mockResolvedValue(
      buildResponse([
        {_id: 1, 'שם_ישוב': 'ירושלים (מרכז)'},
        {_id: 2, 'שם_ישוב': 'ירושלים'},
      ]),
    );

    const {fetchIsraelCities} = require('./cities');
    const results = await fetchIsraelCities('ירושלים');

    expect(results).toHaveLength(1);
    expect(results[0].label).toBe('ירושלים');
  });

  test('caches results across calls instead of re-fetching', async () => {
    global.fetch.mockResolvedValue(
      buildResponse([{_id: 1, 'שם_ישוב': 'עיר'}]),
    );

    const {fetchIsraelCities} = require('./cities');
    await fetchIsraelCities('עיר');
    await fetchIsraelCities('עיר');

    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('throws when the gov.il API responds with success:false', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({success: false}),
    });

    const {fetchIsraelCities} = require('./cities');
    await expect(fetchIsraelCities('x')).rejects.toThrow(
      'Failed to fetch cities from data.gov.il',
    );
  });
});
