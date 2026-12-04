import type { GameDriver } from '@platform/kit';

export async function 읽을길없음(_game: GameDriver, 무엇: string): Promise<boolean> {
  throw new Error(`읽을 칸을 못 찾음: ${무엇}`);
}
