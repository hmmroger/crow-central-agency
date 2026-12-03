/** Push-based async iterable. Items pushed before {@link close} are still yielded; pushes after it are rejected. */
export class AsyncInputChannel<T extends object> implements AsyncIterable<T> {
  private readonly pending: T[] = [];
  private waiter?: () => void;
  private closed = false;

  public push(item: T): boolean {
    if (this.closed) {
      return false;
    }

    this.pending.push(item);
    this.wake();
    return true;
  }

  public close(): void {
    this.closed = true;
    this.wake();
  }

  public async *[Symbol.asyncIterator](): AsyncGenerator<T, void, undefined> {
    while (true) {
      const item = this.pending.shift();
      if (item) {
        yield item;
        continue;
      }

      if (this.closed) {
        return;
      }

      await new Promise<void>((resolve) => {
        this.waiter = resolve;
      });
    }
  }

  private wake(): void {
    const waiter = this.waiter;
    this.waiter = undefined;
    waiter?.();
  }
}
