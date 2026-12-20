export type Colors = Partial<Record<'rim' | 'deep' | 'core' | 'streak' | 'wisp', string>>
type Options = {colors?: Colors, speed?: number, density?: number}
export function createTunnel(canvas: HTMLCanvasElement, options?: Options): {
  start(): void
  boost(): void
  flash(ms?: number): void
  idle(): void
  cruise(): void
  arrive(): void
  stop(): void
  resize(): void
  destroy(): void
  readonly reduced: boolean
}
export function playTunnel(options?: Options & {duration?: number, parent?: HTMLElement, arrive?: boolean}): Promise<void>
