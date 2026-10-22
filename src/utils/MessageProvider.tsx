import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {useLanguage} from './LanguageProvider';
import {
  clearErrorMessageHandler,
  setErrorMessageHandler,
} from './MessageManager';
import {MessageContextType, MessageOptions} from './MessageProvider.types';
import MessageModal from './MessageModal';

const MessageContext = createContext<MessageContextType>({
  showMessage: () => {},
  hideMessage: () => {},
});

export const MessageProvider = ({children}: {children: React.ReactNode}) => {
  const {isRTL, t} = useLanguage();
  const [messageOptions, setMessageOptions] = useState<MessageOptions | null>(
    null,
  );

  const hideMessage = useCallback(() => {
    setMessageOptions(null);
  }, []);

  const showMessage = useCallback((options: MessageOptions) => {
    setMessageOptions({
      type: 'info',
      autoDismissMs: options.type === 'success' ? 2400 : false,
      ...options,
    });
  }, []);

  useEffect(() => {
    setErrorMessageHandler(messageKey => {
      showMessage({type: 'error', message: t(messageKey)});
    });

    return clearErrorMessageHandler;
  }, [showMessage, t]);

  useEffect(() => {
    if (!messageOptions?.autoDismissMs) {
      return;
    }

    const timer = setTimeout(hideMessage, messageOptions.autoDismissMs);

    return () => clearTimeout(timer);
  }, [hideMessage, messageOptions]);

  const contextValue = useMemo(
    () => ({
      showMessage,
      hideMessage,
    }),
    [hideMessage, showMessage],
  );

  const handleConfirm = async () => {
    const onConfirm = messageOptions?.onConfirm;

    hideMessage();
    await onConfirm?.();
  };

  const handleClose = async () => {
    const onClose = messageOptions?.onClose;

    hideMessage();
    await onClose?.();
  };

  const handleCancel = async () => {
    const onCancel = messageOptions?.onCancel;

    hideMessage();
    await onCancel?.();
  };

  return (
    <MessageContext.Provider value={contextValue}>
      {children}

      {messageOptions ? (
        <MessageModal
          messageOptions={messageOptions}
          isRTL={isRTL}
          t={t}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          onClose={handleClose}
        />
      ) : null}
    </MessageContext.Provider>
  );
};

export const useMessage = () => useContext(MessageContext);
