import {getWizardValuesFromProfile} from '../components/Wizard/Wizard.helpers';
import {scoreOneWay} from './matchScoring/scoreOneWay';
import {formatProfileOptionValue} from './shareFormatting';
import details from './DetailsFormFields';
import preferences from './MatchFormFields';
import i18n from './i18n';

describe('merged education option', () => {
  it('offers one choice in both forms', () => {
    for (const field of [
      details.find(item => item.id === 'education'),
      preferences.find(item => item.id === 'matchEducation'),
    ]) {
      const labels = field?.options?.map(option => option.label);
      expect(labels).toContain('matriculation');
      expect(labels).not.toContain('chitzimEducation');
    }
  });

  it('merges existing choices without changing twelve years of schooling', () => {
    const values = getWizardValuesFromProfile({
      education: [3, 6, 5, 'חוצים'],
      matchEducation: ['5', 'matriculation', 'chitzimEducation'],
    });
    expect(JSON.parse(values.education)).toEqual(['3', '5']);
    expect(JSON.parse(values.matchEducation)).toEqual(['3']);
    expect(formatProfileOptionValue('education', '3,6')).toBe(i18n.t('matriculation'));
  });

  it('counts the shared choice once across old and new profiles', () => {
    const score = (matchEducation: string[], education: string[]) =>
      scoreOneWay({gender: 'male', matchEducation}, {education}).score;

    expect(score(['5'], ['1', '3'])).toBe(7);
    expect(score(['3'], ['6'])).toBe(7);
    expect(score(['3', '5'], ['3', '6'])).toBe(7);
    expect(score(['5'], ['5'])).toBe(0);
  });
});
