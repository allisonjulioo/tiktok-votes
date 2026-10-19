export class LocalTallyStorage {
  constructor(key) {
    this.key = key;
  }

  load() {
    try {
      return JSON.parse(localStorage.getItem(this.key));
    } catch {
      return null;
    }
  }

  save(tally) {
    try {
      localStorage.setItem(this.key, JSON.stringify(tally));
    } catch {}
  }
}

export class MemoryTallyStorage {
  load() {
    return null;
  }

  save() {}
}
