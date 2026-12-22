// Free instances can take a minute to wake. Retry reads, never replay writes.
export async function remoteJson(url, options = {}, fetcher = (...args) => fetch(...args), policy = {}) {
  const read = (options.method || 'GET').toUpperCase() === 'GET';
  const budget = policy.budgetMs ?? (read ? 90000 : 25000);
  const deadline = Date.now() + budget;
  let attempt = 0;
  while (true) {
    let retry = false;
    try {
      const timeout = AbortSignal.timeout(Math.max(1, Math.min(policy.requestMs ?? 25000, deadline - Date.now())));
      const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
      const response = await fetcher(url, { ...options, cache: 'no-store', signal });
      let body;
      try { body = await response.json(); } catch { body = null; }
      // Structured API errors are already from the running app, not a sleeping proxy.
      retry = read && !body?.error && ([502, 503, 504].includes(response.status) || (response.ok && body === null));
      if (!retry) return { response, body };
    } catch (error) {
      if (options.signal?.aborted || !read || !['AbortError', 'TimeoutError', 'TypeError'].includes(error.name)) throw error;
      retry = true;
    }
    const remaining = deadline - Date.now();
    if (!retry || remaining <= 0) throw Error('server_starting');
    const delay = Math.min(policy.retryMs ?? Math.min(1500 * 2 ** attempt++, 8000), remaining);
    await new Promise(resolve => setTimeout(resolve, delay));
    if (Date.now() >= deadline) throw Error('server_starting');
  }
}
