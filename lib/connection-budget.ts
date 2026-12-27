// Request-local: never share pending I/O or waiters across Worker invocations.
export class ConnectionBudget {
  private active = 0;
  private readonly waiting: Array<() => void> = [];
  constructor(private readonly maximum = 4) {}

  async acquire(): Promise<() => void> {
    if (this.active >= this.maximum) await new Promise<void>(resolve => this.waiting.push(resolve));
    else this.active++;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    };
  }
}
