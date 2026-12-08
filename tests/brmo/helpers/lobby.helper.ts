import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { 가방창, type 장착칸 } from '../pages/bag.page.js';
import { 로비화면 } from '../pages/lobby.page.js';
import { 퀘스트창 } from '../pages/quest.page.js';
import { GM퀘스트채우기, GM퀘스트처음, 손님봇켜기 } from './game-state.helper.js';

export async function 임프보상받은상태로(game: GameDriver): Promise<void> {
  const 창 = await 퀘스트창.열기(game);
  if ((await 창.받음글('임프 30마리 처치')) === '받음') return;
  await GM퀘스트처음(game);
  await GM퀘스트채우기(game);
  const 다시 = await 퀘스트창.열기(game);
  await 다시.받기버튼기다리기('임프 30마리 처치', '켜짐');
  await 다시.보상받기('임프 30마리 처치');
}

export async function 로비카드확정상태로(game: GameDriver, admin: APIRequestContext, 아이디: string, 자리: number, 손님봇: string): Promise<void> {
  const 로비 = await 로비화면.열기(game);
  if ((await 로비.접속인원글()) === '1명 접속 중') {
    await 손님봇켜기(admin, 손님봇);
    await 로비.접속인원글기다리기('2명 접속 중');
  }
  if ((await 로비.준비글()) === '준비 취소') return;
  await 로비.카드고르기(자리);
  await 로비.카드이름글기다리기(자리, 아이디);
  await 로비.준비누르기();
  await 로비.준비글기다리기('준비 취소');
}

export async function 장착상태로(game: GameDriver, 이름: string, 칸: 장착칸): Promise<가방창> {
  const 가방 = await 가방창.열기(game);
  if ((await 가방.칸아이템(칸)) === 이름) return 가방;
  await 가방.장착(이름);
  await 가방.칸아이템기다리기(칸, 이름);
  return 가방;
}
