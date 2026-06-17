export interface IDistractorService {
  buildDistractors(target: string, count: number): Promise<string[]>;
}
