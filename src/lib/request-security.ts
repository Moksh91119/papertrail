export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");

  // Non-browser clients such as curl may not send Origin.
  // Browser requests with an Origin must match the request host.
  if (!origin) {
    return true;
  }

  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);

    return (
      originUrl.protocol === requestUrl.protocol &&
      originUrl.host === requestUrl.host
    );
  } catch {
    return false;
  }
}
