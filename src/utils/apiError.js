/**
 * Extracts a human-readable error message from Axios / API / standard Error objects.
 * Prevents raw "Request failed with status code XXX" messages when the backend provides a message.
 */
export function getApiErrorMessage(err, fallback = 'Operation failed') {
  if (!err) return fallback;
  if (typeof err === 'string') return err.trim() || fallback;

  const responseMessage = err?.response?.data?.message;
  if (typeof responseMessage === 'string' && responseMessage.trim()) {
    return responseMessage.trim();
  }

  const responseError = err?.response?.data?.error;
  if (typeof responseError === 'string' && responseError.trim()) {
    return responseError.trim();
  }

  const message = err?.message;
  if (typeof message === 'string' && message.trim() && !/^Request failed with status code \d+$/i.test(message.trim())) {
    return message.trim();
  }

  return fallback;
}
