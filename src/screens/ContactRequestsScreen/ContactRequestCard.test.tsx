import React from 'react';
import {Linking} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';
import ContactRequestCard, {ContactRequest} from './ContactRequestCard';

jest.mock('react-native/Libraries/Linking/Linking', () => ({
  __esModule: true,
  default: {
    openURL: jest.fn(() => Promise.resolve()),
  },
}));

const buildRequest = (
  overrides: Partial<ContactRequest> = {},
): ContactRequest => ({
  id: 'req-1',
  name: 'Yael Barak',
  email: 'yael@example.com',
  phone: '0521234567',
  message: 'Looking for a match for my son.',
  status: 'new',
  ...overrides,
});

describe('ContactRequestCard', () => {
  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('renders the request name, contact details and message', async () => {
    const {getByText} = await render(
      <ContactRequestCard
        request={buildRequest()}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    expect(getByText('Yael Barak')).toBeTruthy();
    expect(getByText('yael@example.com')).toBeTruthy();
    expect(getByText('0521234567')).toBeTruthy();
    expect(getByText('Looking for a match for my son.')).toBeTruthy();
    expect(getByText('contactRequestNew')).toBeTruthy();
  });

  it('falls back to the unknown label when the name is missing', async () => {
    const {getByText} = await render(
      <ContactRequestCard
        request={buildRequest({name: ''})}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    expect(getByText('unknown')).toBeTruthy();
  });

  it('renders the handled status badge for a handled request', async () => {
    const {getByText} = await render(
      <ContactRequestCard
        request={buildRequest({status: 'handled'})}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    expect(getByText('contactRequestHandled')).toBeTruthy();
  });

  it('shows the email failure message when the email failed to send', async () => {
    const {getByText} = await render(
      <ContactRequestCard
        request={buildRequest({emailSent: false, emailError: 'SMTP down'})}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    expect(getByText('contactRequestEmailFailed: SMTP down')).toBeTruthy();
  });

  it('does not show the email failure message when the email was sent', async () => {
    const {queryByText} = await render(
      <ContactRequestCard
        request={buildRequest({emailSent: true, emailError: 'SMTP down'})}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    expect(queryByText(/SMTP down/)).toBeNull();
  });

  it('opens the phone dialer with the normalized phone number', async () => {
    const {getByLabelText} = await render(
      <ContactRequestCard
        request={buildRequest({phone: '0521234567'})}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    await fireEvent.press(getByLabelText('call'));

    expect(Linking.openURL).toHaveBeenCalledWith('tel:0521234567');
  });

  it('opens WhatsApp with an israeli-formatted phone number', async () => {
    const {getByLabelText} = await render(
      <ContactRequestCard
        request={buildRequest({phone: '0521234567'})}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    await fireEvent.press(getByLabelText('whatsapp'));

    expect(Linking.openURL).toHaveBeenCalledWith(
      'whatsapp://send?phone=972521234567',
    );
  });

  it('opens the mail client with the trimmed email address', async () => {
    const {getByLabelText} = await render(
      <ContactRequestCard
        request={buildRequest({email: ' yael@example.com '})}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    await fireEvent.press(getByLabelText('email'));

    expect(Linking.openURL).toHaveBeenCalledWith('mailto:yael@example.com');
  });

  it('does not render contact action buttons when there is no phone or email', async () => {
    const {queryByLabelText} = await render(
      <ContactRequestCard
        request={buildRequest({phone: undefined, email: ''})}
        isUpdating={false}
        onUpdate={jest.fn()}
      />,
    );

    expect(queryByLabelText('call')).toBeNull();
    expect(queryByLabelText('whatsapp')).toBeNull();
    expect(queryByLabelText('email')).toBeNull();
  });

  it('calls onUpdate with the request when marking as read and handled', async () => {
    const onUpdate = jest.fn();
    const request = buildRequest();

    const {getByLabelText} = await render(
      <ContactRequestCard
        request={request}
        isUpdating={false}
        onUpdate={onUpdate}
      />,
    );

    await fireEvent.press(getByLabelText('markAsReadAndHandled'));

    expect(onUpdate).toHaveBeenCalledWith(request);
  });

  it('does not call onUpdate when the request is already handled', async () => {
    const onUpdate = jest.fn();

    const {getByLabelText} = await render(
      <ContactRequestCard
        request={buildRequest({status: 'handled'})}
        isUpdating={false}
        onUpdate={onUpdate}
      />,
    );

    await fireEvent.press(getByLabelText('markAsReadAndHandled'));

    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('does not call onUpdate while an update is already in progress', async () => {
    const onUpdate = jest.fn();

    const {getByLabelText} = await render(
      <ContactRequestCard
        request={buildRequest()}
        isUpdating
        onUpdate={onUpdate}
      />,
    );

    await fireEvent.press(getByLabelText('markAsReadAndHandled'));

    expect(onUpdate).not.toHaveBeenCalled();
  });
});
