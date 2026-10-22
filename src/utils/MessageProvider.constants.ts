import Colors from './Colors';
import {MessageType} from './MessageProvider.types';

export const TYPE_STYLES: Record<
  MessageType,
  {accent: string; background: string; icon: string}
> = {
  success: {
    accent: Colors.success,
    background: Colors.successSoft,
    icon: '✓',
  },
  error: {
    accent: Colors.danger,
    background: Colors.dangerSoft,
    icon: '!',
  },
  info: {
    accent: Colors.info,
    background: Colors.softBlue,
    icon: 'i',
  },
};
