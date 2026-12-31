import React from 'react';
import {Modal} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';
import MatchCard from './MatchCard';
import {MatchCardType} from './MatchCard.type';
import {getAllByType} from '../../testUtils/hostQueries';

const baseCard: MatchCardType = {
  name: 'Yael Cohen',
  age: 27,
  height: '1.65',
  status: 'singleStatus',
  images: [],
  numOfChildren: 0,
  gender: 'female',
  phone: '0501234567',
  matcherPhone: '0509876543',
  city: 'Jerusalem',
  matcherName: 'Dina',
};

describe('MatchCard', () => {
  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(<MatchCard {...baseCard} />);
    expect(getByText('Yael Cohen')).toBeTruthy();
  });

  it('renders the always-visible detail rows', async () => {
    const {getByText} = await render(<MatchCard {...baseCard} />);
    expect(getByText('cardAge')).toBeTruthy();
    expect(getByText('27')).toBeTruthy();
    expect(getByText('cardHeight')).toBeTruthy();
    expect(getByText('cardCity')).toBeTruthy();
    expect(getByText('Jerusalem')).toBeTruthy();
    expect(getByText('cardMatchmaker')).toBeTruthy();
    expect(getByText('Dina')).toBeTruthy();
  });

  it('hides the worldview row unless isShowMoreInfo is set', async () => {
    const {queryByText, rerender} = await render(<MatchCard {...baseCard} />);
    expect(queryByText('cardWorldview')).toBeNull();

    await rerender(<MatchCard {...baseCard} isShowMoreInfo />);
    expect(queryByText('cardWorldview')).toBeTruthy();
  });

  it('shows a status pill built from the status', async () => {
    const {getAllByText} = await render(<MatchCard {...baseCard} />);
    expect(getAllByText('singleStatusFemale').length).toBeGreaterThan(0);
  });

  it('does not show info buttons unless isShowInfoButtons is set', async () => {
    const {queryByText} = await render(<MatchCard {...baseCard} />);
    expect(queryByText('whatsapp')).toBeNull();
  });

  it('shows the share/contact action buttons when isShowInfoButtons is set', async () => {
    const {getByText, queryByText} = await render(
      <MatchCard {...baseCard} isShowInfoButtons />,
    );
    expect(getByText('whatsapp')).toBeTruthy();
    expect(getByText('email')).toBeTruthy();
    expect(getByText('share')).toBeTruthy();
    expect(queryByText('candidate')).toBeNull();
  });

  it('shows the candidate call button only when the current user can see the phone', async () => {
    const {getByText} = await render(
      <MatchCard
        {...baseCard}
        isShowInfoButtons
        currentUserRole="admin"
        currentUserId="matchmaker-1"
        assignedMatchmaker="matchmaker-1"
      />,
    );
    expect(getByText('candidate')).toBeTruthy();
  });

  it('toggles the shareWithoutImages checkbox', async () => {
    const {getByLabelText} = await render(
      <MatchCard {...baseCard} isShowInfoButtons />,
    );
    const checkbox = getByLabelText('shareWithoutImages');
    expect(checkbox.props.accessibilityState.checked).toBe(false);
    await fireEvent.press(checkbox);
    expect(checkbox.props.accessibilityState.checked).toBe(true);
  });

  it('renders without crashing when isImagePreviewEnabled is set', async () => {
    const {getByText} = await render(
      <MatchCard
        {...baseCard}
        images={['https://example.com/a.jpg']}
        isImagePreviewEnabled
      />,
    );
    expect(getByText('Yael Cohen')).toBeTruthy();
  });

  it('does not open the image preview by default', async () => {
    await render(<MatchCard {...baseCard} />);
    const visibleModal = getAllByType(Modal).find(
      instance => instance.props.visible,
    );
    expect(visibleModal).toBeUndefined();
  });

  it('shows the photo chosen as the default', async () => {
    const images = [
      'https://example.test/a.jpg',
      'https://example.test/b.jpg',
    ];
    const shown = (screen: Awaited<ReturnType<typeof render>>) =>
      JSON.stringify(screen.toJSON());

    const chosen = await render(
      <MatchCard {...baseCard} images={images} mainImageIndex={1} />,
    );
    expect(shown(chosen)).toContain('b.jpg');
    expect(shown(chosen)).not.toContain('a.jpg');

    const stale = await render(
      <MatchCard {...baseCard} images={images} mainImageIndex={5} />,
    );
    expect(shown(stale)).toContain('a.jpg');
  });
});
