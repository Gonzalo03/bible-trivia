export interface IOptionsBuilderService {
  build(target: string, count: number): Promise<string[]>;
}
