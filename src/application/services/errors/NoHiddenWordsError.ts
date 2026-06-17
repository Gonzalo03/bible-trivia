export class NoHiddenWordsError extends Error {
  constructor() {
    super('No hidden words remaining');
    this.name = 'NoHiddenWordsError';
  }
}
