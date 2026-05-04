export class ConsoleBuffer {
    entries;
    capacity;
    start = 0;
    count = 0;
    overflowCount = 0;
    constructor(capacity = 500) {
        this.capacity = capacity;
        this.entries = new Array(capacity);
    }
    append(entry) {
        const nextIndex = (this.start + this.count) % this.capacity;
        this.entries[nextIndex] = entry;
        if (this.count < this.capacity) {
            this.count += 1;
            return;
        }
        this.start = (this.start + 1) % this.capacity;
        this.overflowCount += 1;
    }
    listEntries(options = {}) {
        const entries = this.readEntries();
        const filteredEntries = filterEntries(entries, options.since);
        return limitEntries(filteredEntries, options.limit);
    }
    clear() {
        this.start = 0;
        this.count = 0;
        this.overflowCount = 0;
        this.entries.fill(undefined);
    }
    get size() {
        return this.count;
    }
    get droppedEntries() {
        return this.overflowCount;
    }
    readEntries() {
        const entries = [];
        for (let index = 0; index < this.count; index += 1) {
            const entry = this.entries[(this.start + index) % this.capacity];
            if (entry !== undefined) {
                entries.push(entry);
            }
        }
        return entries;
    }
}
function filterEntries(entries, since) {
    if (since === undefined) {
        return entries;
    }
    return entries.filter((entry) => entry.timestamp >= since);
}
function limitEntries(entries, limit) {
    if (limit === undefined || entries.length <= limit) {
        return entries;
    }
    return entries.slice(entries.length - limit);
}
