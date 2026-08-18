export class RateLimiter {
  private queue: number[] = [];
  constructor(private maxPerMinute: number = 60) {}
  async acquire(): Promise<void> {
    const now = Date.now();
    this.queue = this.queue.filter(t=> now - t < 60000);
    if (this.queue.length >= this.maxPerMinute) {
      const oldest = this.queue[0];
      const wait = 60000 - (now - oldest) + 50;
      await new Promise(r=>setTimeout(r, wait));
      return this.acquire();
    }
    this.queue.push(now);
  }
}
export class ConcurrencyLimiter {
  private running = 0;
  private waiters: (()=>void)[] = [];
  constructor(private limit: number) {}
  async acquire() {
    if (this.running < this.limit) { this.running++; return; }
    await new Promise<void>(r=> this.waiters.push(r));
    this.running++;
  }
  release() {
    this.running = Math.max(0, this.running-1);
    const w = this.waiters.shift();
    if (w) w();
  }
}
