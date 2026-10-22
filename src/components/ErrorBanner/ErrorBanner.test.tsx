import React from 'react';
import {render} from '@testing-library/react-native';
import ErrorBanner from './ErrorBanner';

describe('ErrorBanner', () => {
  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(<ErrorBanner message="somethingWentWrong" />);
    expect(getByText('somethingWentWrong')).toBeTruthy();
  });

  it('defaults to the error variant icon', async () => {
    const {getByText} = await render(<ErrorBanner message="oops" />);
    expect(getByText('!')).toBeTruthy();
  });

  it('shows the info icon for the info variant', async () => {
    const {getByText} = await render(<ErrorBanner message="fyi" variant="info" />);
    expect(getByText('i')).toBeTruthy();
  });

  it('shows the warning icon for the warning variant', async () => {
    const {getByText} = await render(
      <ErrorBanner message="careful" variant="warning" />,
    );
    expect(getByText('!')).toBeTruthy();
  });

  it('prefers an explicit icon over the variant default', async () => {
    const {getByText} = await render(
      <ErrorBanner message="custom" variant="info" icon="?" />,
    );
    expect(getByText('?')).toBeTruthy();
  });

  it('renders with alert accessibility role', async () => {
    const {getByRole} = await render(<ErrorBanner message="oops" />);
    expect(getByRole('alert')).toBeTruthy();
  });
});
