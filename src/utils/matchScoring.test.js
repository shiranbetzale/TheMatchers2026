import {
  isBasicMatchCompatible,
  scoreMatchProfiles,
  buildAiSortedMatches,
} from './matchScoring';

const baseMale = {
  _id: 'm1',
  gender: 'male',
  age: 28,
  hight: '1.75',
  matchRangeAges: JSON.stringify([24, 30]),
  matchRangeHeights: JSON.stringify([155, 170]),
};

const baseFemale = {
  _id: 'f1',
  gender: 'female',
  age: 26,
  hight: '1.62',
  matchRangeAges: JSON.stringify([26, 32]),
  matchRangeHeights: JSON.stringify([170, 185]),
};

describe('isBasicMatchCompatible', () => {
  test('two opposite-gender profiles within each other\'s age/height ranges are compatible', () => {
    expect(isBasicMatchCompatible(baseMale, baseFemale)).toBe(true);
  });

  test('same-gender profiles are never compatible', () => {
    expect(isBasicMatchCompatible(baseMale, {...baseFemale, gender: 'male'})).toBe(false);
  });

  test('a profile outside the requested age range is not compatible', () => {
    const tooOld = {...baseFemale, age: 50};
    expect(isBasicMatchCompatible(baseMale, tooOld)).toBe(false);
  });

  test('a profile outside the requested height range is not compatible', () => {
    const tooShort = {...baseFemale, hight: '1.40'};
    expect(isBasicMatchCompatible(baseMale, tooShort)).toBe(false);
  });

  test('missing gender information makes profiles incompatible', () => {
    expect(isBasicMatchCompatible({...baseMale, gender: ''}, baseFemale)).toBe(false);
  });
});

describe('scoreMatchProfiles', () => {
  test('produces a higher score when more preferences align', () => {
    const weakMatch = scoreMatchProfiles(baseMale, baseFemale);

    const alignedMale = {
      ...baseMale,
      city: 'ירושלים',
      matchHashkafa: JSON.stringify(['haredi']),
    };
    const alignedFemale = {
      ...baseFemale,
      city: 'ירושלים',
      hashkafa: 'haredi',
    };
    const strongMatch = scoreMatchProfiles(alignedMale, alignedFemale);

    expect(strongMatch.score).toBeGreaterThan(weakMatch.score);
  });

  test('keeps the score within the 1-99 bounds', () => {
    const result = scoreMatchProfiles(baseMale, baseFemale);
    expect(result.score).toBeGreaterThanOrEqual(1);
    expect(result.score).toBeLessThanOrEqual(99);
  });

  test('caps the number of reported reasons at three', () => {
    const richMale = {
      ...baseMale,
      city: 'חיפה',
      matchHashkafa: JSON.stringify(['haredi']),
      matchZerem: 'sephardic',
      matchWhatWorks: JSON.stringify(['teacher']),
    };
    const richFemale = {
      ...baseFemale,
      city: 'חיפה',
      hashkafa: 'haredi',
      zerem: 'sephardic',
      whatWorks: 'teacher',
    };

    const result = scoreMatchProfiles(richMale, richFemale);
    expect(result.reasons.length).toBeLessThanOrEqual(3);
  });
});

describe('buildAiSortedMatches', () => {
  const currentCard = {profileId: 'm1', phone: '0500000001', gender: 'male'};

  test('excludes the current candidate and same-gender/incompatible profiles, sorted by score desc', () => {
    const compatibleFemale = {...baseFemale, _id: 'f1', phone: '0500000002'};
    const anotherMale = {...baseMale, _id: 'm2', phone: '0500000003'};
    const incompatibleFemale = {
      ...baseFemale,
      _id: 'f2',
      phone: '0500000004',
      age: 60,
    };
    const self = {...baseMale, _id: 'm1', phone: '0500000001'};

    const results = buildAiSortedMatches(currentCard, [
      self,
      compatibleFemale,
      anotherMale,
      incompatibleFemale,
    ], {minScore: 0});

    const ids = results.map(item => item.profileId ?? item._id);
    expect(ids).not.toContain('m1');
    expect(ids).not.toContain('m2');
    expect(ids).not.toContain('f2');
    expect(ids).toContain('f1');
  });

  test('filters out matches below the minimum score', () => {
    const weakFemale = {
      ...baseFemale,
      _id: 'f3',
      phone: '0500000005',
      matchRangeAges: JSON.stringify([26, 32]),
    };

    const results = buildAiSortedMatches(currentCard, [weakFemale], {
      minScore: 1000,
    });

    expect(results).toHaveLength(0);
  });
});
