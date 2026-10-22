import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import SelectedCard from './SelectedCard';
import {MatchCardType} from '../MatchCard/MatchCard.type';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({navigate: mockNavigate}),
}));

const card: MatchCardType = {
  profileId: 'profile-1',
  name: 'Yael Cohen',
  age: 27,
  height: '1.65',
  status: 'singleStatus',
  images: [],
  numOfChildren: 0,
  gender: 'female',
  phone: '0501234567',
  matcherPhone: '0509876543',
};

describe('SelectedCard', () => {
  beforeEach(async () => {
    mockNavigate.mockClear();
  });

  it('renders without crashing with minimal props', async () => {
    const {getByLabelText} = await render(<SelectedCard card={card} details={[]} />);
    expect(getByLabelText('edit')).toBeTruthy();
  });

  it('renders every detail row', async () => {
    const {getByText} = await render(
      <SelectedCard
        card={card}
        details={[
          {text: 'cardAge', info: 27},
          {text: 'cardCity', info: 'Jerusalem'},
        ]}
      />,
    );
    expect(getByText('cardAge')).toBeTruthy();
    expect(getByText('27')).toBeTruthy();
    expect(getByText('cardCity')).toBeTruthy();
    expect(getByText('Jerusalem')).toBeTruthy();
  });

  it('navigates to the Wizard in edit mode when the edit button is pressed', async () => {
    const {getByLabelText} = await render(<SelectedCard card={card} details={[]} />);
    await fireEvent.press(getByLabelText('edit'));
    expect(mockNavigate).toHaveBeenCalledWith('Wizard', {
      mode: 'edit',
      profileId: card.profileId,
      card,
    });
  });

  it('hides the actions block when isShowActions is false', async () => {
    const {queryByLabelText} = await render(
      <SelectedCard card={card} details={[]} isShowActions={false} />,
    );
    expect(queryByLabelText('edit')).toBeNull();
  });

  it('shows the meeting button when isShowMeetingButton is true and calls onMeetingPress', async () => {
    const onMeetingPress = jest.fn();
    const {getByLabelText} = await render(
      <SelectedCard
        card={card}
        details={[]}
        isShowMeetingButton
        onMeetingPress={onMeetingPress}
      />,
    );
    await fireEvent.press(getByLabelText('meeting'));
    expect(onMeetingPress).toHaveBeenCalled();
  });

  it('shows the meeting button when onMeetingPress is provided even without the flag', async () => {
    const onMeetingPress = jest.fn();
    const {getByLabelText} = await render(
      <SelectedCard card={card} details={[]} onMeetingPress={onMeetingPress} />,
    );
    expect(getByLabelText('meeting')).toBeTruthy();
  });

  it('does not show the meeting button by default', async () => {
    const {queryByLabelText} = await render(
      <SelectedCard card={card} details={[]} />,
    );
    expect(queryByLabelText('meeting')).toBeNull();
  });
});
