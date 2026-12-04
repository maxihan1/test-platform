import type { GameDriver } from '@platform/kit';

export async function 무적켜기(game: GameDriver): Promise<void> {
  await game.setupCall('/Lumikantle', 'Lumikantle.SetInvincible', [true]);
}

export async function 무적끄기(game: GameDriver): Promise<void> {
  await game.setupCall('/Lumikantle', 'Lumikantle.SetInvincible', [false]);
}

export async function 작은슬라임불러내기(game: GameDriver): Promise<void> {
  await game.setupCall("/PooledObjectsRoot/*/*[contains(@name,'MonsterSlime_')][0]", 'MonsterAI.SpawnSlime', []);
}

export async function 비홀더불러내기(game: GameDriver): Promise<void> {
  await game.setupCall("/PooledObjectsRoot/*/*[contains(@name,'MonsterMimic_')][0]", 'MonsterAI.SpawnBeholder', []);
}

export async function 식물칸비우기(game: GameDriver): Promise<void> {
  await game.setupCall('/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel', 'TowerSelectUI.ClearSelectedPlants', []);
}

export async function 식물칸커서처음으로(game: GameDriver): Promise<void> {
  await game.setupCall('/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel', 'TowerSelectUI.SetSlotCursor', [0]);
}
