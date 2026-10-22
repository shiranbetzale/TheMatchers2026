import React from 'react';
import {render} from '@testing-library/react-native';
import CustomText from './CustomText';

describe('CustomText', () => {
  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(<CustomText text="hello" />);
    expect(getByText('hello')).toBeTruthy();
  });

  it('renders numeric text as string', async () => {
    const {getByText} = await render(<CustomText text={42} />);
    expect(getByText('42')).toBeTruthy();
  });

  it('applies fontType style', async () => {
    const {getByText} = await render(<CustomText text="title" fontType="title" />);
    const node = getByText('title');
    const flatStyle = [].concat(node.props.style).flat(Infinity);
    expect(flatStyle.some(style => style?.fontFamily === 'Birzia-Bold')).toBe(
      true,
    );
  });

  it('passes through additional text props', async () => {
    const {getByText} = await render(
      <CustomText text="limited" numberOfLines={2} />,
    );
    expect(getByText('limited').props.numberOfLines).toBe(2);
  });

  it('merges customStyle onto the base style', async () => {
    const {getByText} = await render(
      <CustomText text="styled" customStyle={{marginTop: 10}} />,
    );
    const flatStyle = [].concat(getByText('styled').props.style).flat(Infinity);
    expect(flatStyle.some(style => style?.marginTop === 10)).toBe(true);
  });
});
