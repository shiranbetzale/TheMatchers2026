import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import LegalLinks from './LegalLinks';
import {LanguageProvider} from '../../utils/LanguageProvider';

const renderLinks = async () =>
  await render(
    <LanguageProvider>
      <LegalLinks />
    </LanguageProvider>,
  );

describe('LegalLinks', () => {
  it('opens the terms document in an in-app modal instead of the browser', async () => {
    const {getByText, queryByText} = await renderLinks();

    expect(queryByText('עדכון אחרון: 30 בדצמבר 2026')).toBeNull();

    fireEvent.press(getByText('תנאי שימוש'));

    await waitFor(() =>
      expect(queryByText('עדכון אחרון: 30 בדצמבר 2026')).toBeTruthy(),
    );
    expect(queryByText('1. תיאור השירות')).toBeTruthy();
  });

  it('opens the privacy policy in an in-app modal', async () => {
    const {getByText, queryByText} = await renderLinks();

    fireEvent.press(getByText('מדיניות פרטיות'));

    await waitFor(() =>
      expect(queryByText('עדכון אחרון: 17 ביולי 2026')).toBeTruthy(),
    );
  });
});
