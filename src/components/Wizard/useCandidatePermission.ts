import {useCallback, useState} from 'react';

// The parent's confirmation of the candidate's permission. It belongs to one
// candidate: starting another candidate resets it, and the server requires it
// again for every new candidate.
export const useCandidatePermission = () => {
  const [hasCandidatePermission, setHasCandidatePermission] = useState(false);

  const toggleCandidatePermission = useCallback(() => {
    setHasCandidatePermission(current => !current);
  }, []);

  const resetCandidatePermission = useCallback(() => {
    setHasCandidatePermission(false);
  }, []);

  return {
    hasCandidatePermission,
    toggleCandidatePermission,
    resetCandidatePermission,
  };
};
