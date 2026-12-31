const CODE_KEYS: Record<string, string> = {
  active_meeting_exists: 'activeMeetingExists',
  candidate_unavailable: 'candidateUnavailable',
  partner_already_linked: 'partnerAlreadyLinked',
  partner_forbidden: 'partnerForbidden',
  partner_sync_required: 'partnerSyncRequired',
  profile_changed: 'profileChanged',
};

// The translation key for a meeting save that the server refused.
export const getMeetingErrorKey = (error: unknown) => {
  const response = (error as {response?: {status?: number; data?: any}})
    ?.response;
  const byCode = CODE_KEYS[String(response?.data?.error || '')];

  if (byCode) {
    return byCode;
  }

  if (response?.status === 403) {
    return 'errorProfileAccessDenied';
  }

  return response?.status === 404 ? 'profileNotFoundForUpdate' : 'errorServer';
};
