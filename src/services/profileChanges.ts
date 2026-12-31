// Tells listeners that a card was created, changed or deleted on the server, so
// that what they show from the cards can be read again. Meetings are stored on
// the cards, so this covers scheduling, editing and cancelling one.

type Listener = () => void;

const listeners = new Set<Listener>();

export const onProfilesChanged = (listener: Listener) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const notifyProfilesChanged = () => {
  listeners.forEach(listener => {
    try {
      listener();
    } catch {
      // One failing listener must not stop the others.
    }
  });
};

export const isProfileWrite = (method?: string, url?: string) =>
  ['post', 'put', 'patch', 'delete'].includes(String(method).toLowerCase()) &&
  /^\/api\/profiles(\/|\?|$)/.test(String(url));
