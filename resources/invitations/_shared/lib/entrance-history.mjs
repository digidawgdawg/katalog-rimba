const histories = new WeakMap();

/** History belongs to the reader's DOM lifetime, not a preference or live-edit effect. */
export function entranceHistoryFor(reader) {
    const seen = histories.get(reader) ?? new WeakSet();
    histories.set(reader, seen);
    return seen;
}
