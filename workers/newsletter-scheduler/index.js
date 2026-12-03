const endpoint = 'https://theananyashow.com/api/newsletter/poll';

export default {
  async scheduled(_event, env) {
    const token = env.NEWSLETTER_SCHEDULER_TOKEN;
    if (typeof token !== 'string' || !/^[a-f0-9]{32,128}$/i.test(token)) {
      throw new Error('The newsletter scheduler requires its encrypted token');
    }
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'error',
      signal: AbortSignal.timeout(150000),
    });
    await response.body?.cancel();
    if (!response.ok) throw new Error(`Newsletter poll returned HTTP ${response.status}`);
  },
};
