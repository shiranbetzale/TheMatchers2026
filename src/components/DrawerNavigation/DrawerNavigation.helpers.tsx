import React from 'react';

import ArchiveIcon from '../../assets/images/orderBy.svg';
import CalendarIcon from '../../assets/images/datePicker.svg';
import CardsIcon from '../../assets/images/cards.svg';
import ContactIcon from '../../assets/images/phone.svg';
import EditIcon from '../../assets/images/edit.svg';
import EmailIcon from '../../assets/images/email.svg';
import MenuIcon from '../../assets/images/menu.svg';
import UserAddIcon from '../../assets/images/userAdd.svg';

export const iconProps = {width: 18, height: 18};

export const getDrawerIcon = (routeName: string) => {
  switch (routeName) {
    case 'Wizard':
      return <EditIcon {...iconProps} />;
    case 'AllCardsScreen':
    case 'MyCardsScreen':
    case 'MatchCardsScreen':
      return <CardsIcon {...iconProps} />;
    case 'ArchiveScreen':
      return <ArchiveIcon {...iconProps} />;
    case 'MeetingCalendarScreen':
      return <CalendarIcon {...iconProps} />;
    case 'ContactScreen':
      return <ContactIcon {...iconProps} />;
    case 'ContactRequestsScreen':
      return <EmailIcon {...iconProps} />;
    case 'LogsScreen':
      return <MenuIcon {...iconProps} />;
    case 'EditFormScreen':
      return <EditIcon {...iconProps} />;
    case 'UsersList':
    case 'RegisterUserScreen':
      return <UserAddIcon {...iconProps} />;
    case 'HomeScreen':
    case 'MainScreen':
    default:
      return <MenuIcon {...iconProps} />;
  }
};

// A contact request counts as unhandled until an admin marks it as handled.
export const countUnhandledContactRequests = (
  requests: {status?: string}[] | undefined,
) => (requests ?? []).filter(request => request.status !== 'handled').length;
