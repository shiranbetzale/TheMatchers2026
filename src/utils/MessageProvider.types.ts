export type MessageType = 'success' | 'error' | 'info';

export type MessageOptions = {
  type?: MessageType;
  title?: string;
  message: string;
  autoDismissMs?: number | false;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void | Promise<void>;
  onClose?: () => void | Promise<void>;
};

export type MessageContextType = {
  showMessage: (options: MessageOptions) => void;
  hideMessage: () => void;
};
