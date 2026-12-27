export async function waitForWindowPermit(
  increment: () => Promise<[number, number]>,
  limit: number,
  sleep: (milliseconds: number) => Promise<void> = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)),
) {
  for (;;) {
    const [count, ttl] = await increment();
    if (count <= limit) return;
    await sleep(Math.max(1, ttl) * 1000);
    // Other requests may have filled the new window while we were asleep.
    // Always acquire a fresh permit before making the GitHub request.
  }
}
