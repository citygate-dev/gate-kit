import type {Colors} from './citygate-tunnel.js'
export function showWaiting(options?: {text?: string, colors?: Colors, parent?: HTMLElement, minimum?: number}): {
  status(message: string): void
  done(): Promise<void>
  fail(message: string): void
  remove(): void
}
