import {scoreOneWay} from '../../utils/matchScoring/scoreOneWay';

describe('matching ignores preferences the form does not show', () => {
  it.each([
    [{gender: 'female', matchZerem: 'litvish', matchHasidut: 'גור'}, {hasidut: 'גור'}],
    [{gender: 'female', matchTribe: 'תימנים'}, {tribe: 'תימנים'}],
    [{gender: 'male', matchBeardType: ['1']}, {beardType: '1'}],
    [{gender: 'male', matchClothes: ['1']}, {clothes: '1'}],
    [{gender: 'male', isCohen: 'true', matchStatus: ['3']}, {status: 'divorced'}],
    [{gender: 'female', status: 'divorced', matchIsWantCohen: 'false'}, {isCohen: 'false'}],
  ])('%j', (source, target) => {
    expect(scoreOneWay(source, target).score).toBe(0);
  });

  it('still counts the same preferences when they are shown', () => {
    expect(
      scoreOneWay(
        {gender: 'female', matchZerem: 'hasidic', matchHasidut: 'גור'},
        {hasidut: 'גור'},
      ).score,
    ).toBe(5);
  });
});
