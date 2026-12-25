import { setTimeout as sleep } from "node:timers/promises";

const attempts = 3;
const defaultWaitSeconds = 1;
// A page that waits longer than this is worse than one that says it failed.
const longestWaitSeconds = 5;

// A fetch that sends a read again when the host is over its rate limit (429) or not ready (503), after the seconds of its
// Retry-After. The client's timeout covers the waits too, through the signal.
export function retrying(send: typeof fetch): typeof fetch {
  return async (input, init) => {
    for (let attempt = 1; ; attempt++) {
      const response = await send(input, init);
      if ((response.status !== 429 && response.status !== 503) || attempt === attempts) {
        return response;
      }
      const header = response.headers.get("retry-after")?.trim();
      const seconds = header && /^\d+$/.test(header) ? Number(header) : defaultWaitSeconds;
      if (seconds > longestWaitSeconds) {
        return response;
      }
      // Read rather than cancelled, which would close the connection.
      await response.arrayBuffer();
      await sleep(seconds * 1000, undefined, { signal: init?.signal ?? undefined });
    }
  };
}
