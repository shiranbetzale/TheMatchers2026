import {FormField} from '../FormFields.type';

export const appearanceFields: FormField[] = [
  {
    id: 'matchBodyStructure',
    text: 'bodyType',
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'matchBodyStructure', label: 'slim'},
      {id: 2, name: 'matchBodyStructure', label: 'averageBody'},
      {id: 3, name: 'matchBodyStructure', label: 'fullFigured'},
    ],
    collapseTitle: 'appearance',
  },
  {
    id: 'matchSkinColor',
    text: 'skinTone',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'matchSkinColor', label: 'lightSkin'},
      {id: 2, name: 'matchSkinColor', label: 'darkSkin'},
      {id: 3, name: 'matchSkinColor', label: 'noMatter'},
    ],
    collapseTitle: 'appearance',
  },
  {
    id: 'matchBeardType',
    text: 'beardType',
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'matchBeardType', label: 'naturalBeard'},
      {id: 2, name: 'matchBeardType', label: 'trimmedBeard'},
      {id: 3, name: 'matchBeardType', label: 'stubble'},
      {id: 4, name: 'matchBeardType', label: 'cleanShaven'},
    ],
    collapseTitle: 'appearance',
    condition: [{fieldId: 'gender', value: '2'}],
  },
  {
    id: 'matchClothes',
    text: 'dressStyle',
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'matchClothes', label: 'blackWhiteDress'},
      {id: 2, name: 'matchClothes', label: 'colorfulDress'},
      {id: 3, name: 'matchClothes', label: 'colorfulWeekdayBlackWhiteShabbat'},
    ],
    collapseTitle: 'appearance',
    condition: [{fieldId: 'gender', value: '2'}],
  },
];
