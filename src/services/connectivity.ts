// A successful response from the server is the clearest sign that the network
// is back. Listeners use it to retry work that was kept for later, such as a
// pending sign-out. Kept in its own module so the API client and the retry
// queue do not import each other.

type Listener = () => void;

const listeners = new Set<Listener>();

export const onRequestSucceeded = (listener: Listener) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const notifyRequestSucceeded = () => {
  listeners.forEach(listener => {
    try {
      listener();
    } catch {
      // One failing listener must not stop the others.
    }
  });
};
