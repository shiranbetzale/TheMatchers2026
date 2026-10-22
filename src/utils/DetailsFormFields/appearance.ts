import {FormField} from '../FormFields.type';

export const appearanceFields: FormField[] = [
  {
    id: 'bodyStructure',
    text: 'bodyTypeLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'bodyStructure', label: 'slim'},
      {id: 2, name: 'bodyStructure', label: 'averageBody'},
      {id: 3, name: 'bodyStructure', label: 'fullFigured'},
    ],
    collapseTitle: 'appearance',
  },
  {
    id: 'skinColor',
    text: 'skinToneLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'skinColor', label: 'lightSkin'},
      {id: 2, name: 'skinColor', label: 'mediumSkin'},
      {id: 3, name: 'skinColor', label: 'darkSkin'},
    ],
    collapseTitle: 'appearance',
  },
  {
    id: 'beardType',
    text: 'beardTypeLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'beardType', label: 'naturalBeard'},
      {id: 2, name: 'beardType', label: 'trimmedBeard'},
      {id: 3, name: 'beardType', label: 'stubble'},
      {id: 4, name: 'beardType', label: 'cleanShaven'},
    ],
    condition: [{fieldId: 'gender', value: '1'}],
    collapseTitle: 'appearance',
  },
  {
    id: 'clothes',
    text: 'dressStyleLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'clothes', label: 'blackWhiteDress'},
      {id: 2, name: 'clothes', label: 'colorfulDress'},
      {id: 3, name: 'clothes', label: 'colorfulWeekdayBlackWhiteShabbat'},
    ],
    condition: [{fieldId: 'gender', value: '1'}],
    collapseTitle: 'appearance',
  },
];
