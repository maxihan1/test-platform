// 기기 성능 실행의 곁일 — PC 줄 잠금 · 실행 빌드 설치 · 직접 플레이면 게임 켜기 · 폰 빌드 고정 · 케이스 재료 읽기 · 받은 줄 뒤처리(실행 시간 · 사양 · 열 제한 로그) (도메인/성능 §3.9 「기기 성능: PC 게임과 측정 정의」). deviceRun.ts 가 300줄을 넘어 떼어 냈다

import { type 대상줄, 대상줄읽기 } from '../authoring/reverse.js';
import { type 빌드행, 빌드링크, 빌드파일자리, 최신빌드 } from '../execution/buildFile.js';
import { 팜주소 } from '../execution/farm.js';
import { 깐다, 켠다 } from '../execution/pcFarm.js';
import { 최신PC빌드파일 } from '../execution/pcTrial.js';
import { PC를바로잡는다 } from '../execution/phone.js';
import { type 도는단위, 단위로펼친다 } from './deviceProc.js';
import type { 기록기, 읽음 } from './deviceRecorder.js';
import { 열상태이름 } from './deviceStats.js';
import { 사양채우기, 실행시간채우기 } from './deviceStore.js';
import * as 표 from './store.js';
import type { DeviceRunConfig } from './types.js';

/** 게임이면 앱 실행 시간을 SDK 응답까지로 재고, PC 게임이면 PC 길을 탄다 */
export async function 종류읽기(serviceId: number): Promise<{ 게임: boolean; PC: boolean }> {
  const 줄 = (await (await 표.풀()).query<{ kind: string; game_platform: string | null }>('SELECT kind, game_platform FROM service WHERE id = $1', [serviceId])).rows[0];
  const 게임 = 줄?.kind === 'GAME';
  return { 게임, PC: 게임 && 줄?.game_platform === 'windows' };
}

/**
 * 정식 실행 · 테스트 실행과 같은 PC 줄에 선다. 측정을 만들 때 비어 있었어도 그 사이에 다른 실행이 들어왔을 수 있어 기다리지 않고 오류다.
 * 잡았으면 곧바로 잡았다고 알린다 — 빌드를 못 찾아 던져도 닫을 때 놓게
 */
export async function PC잡기(run: { serviceId: number; env: string }, 잡았다: () => void): Promise<{ zip: string; 게임: string | null }> {
  if (!PC를바로잡는다()) throw new Error('다른 실행이 Windows PC 를 쓰는 중입니다');
  잡았다();
  const zip = await 최신PC빌드파일(run.serviceId, run.env);
  if (zip === null) throw new Error('Windows 빌드가 없습니다');
  return { zip, 게임: null };
}

/** 잡은 PC 에 실행 빌드를 깔고, 직접 플레이면 게임을 켜 둔다. 케이스로 잴 때는 케이스가 켠다 (§3.9 「PC 게임」 · 2026-11-27 PERF-F2 시작 질문) */
export async function PC준비(runId: number, drive: DeviceRunConfig['drive'], pc: { zip: string; 게임: string | null }, d: { serial: string; model: string; rec: 기록기 }): Promise<void> {
  const 팜 = 팜주소();
  if (팜 === undefined) throw new Error('Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않습니다');
  // 잡은 주인과 같은 토큰이어야 VISION 이 깔기 · 켜기를 받는다
  const 토큰 = await d.rec.팜토큰();
  const 깔음 = await 깐다(팜, d.serial, pc.zip, 토큰);
  if ('까닭' in 깔음) throw new Error(깔음.까닭);
  pc.게임 = 깔음.게임;
  await 표.로그(runId, `Windows 빌드를 설치했습니다 — ${d.model}`);
  if (drive === 'MANUAL') await 켠다(팜, d.serial, 깔음.게임, 토큰);
}

/**
 * 폰 앱 · 게임 측정이 쓸 빌드 — 측정을 시작할 때 그 줄의 최신 빌드로 고정한다(PC 와 같은 규칙). VISION 폰에 측정 전에 설치할 원본(올린 APK · 회사 저장소 주소)도 같이 낸다.
 * 빌드가 없으면 지금처럼 app_path 로 돌고 설치하지 않는다 (§3.9 "기기 성능" "업로드한 빌드")
 */
export async function 폰빌드(serviceId: number, env: string): Promise<{ 빌드: 빌드행 | null; apk?: string }> {
  const 빌드 = await 최신빌드(await 표.풀(), serviceId, env);
  const apk = 빌드?.appUrl ?? (빌드?.hasFile === true ? 빌드파일자리(빌드.id) : undefined);
  return { 빌드, ...(apk !== undefined && { apk }) };
}

export interface 조작재료 {
  줄: 대상줄;
  단위들: 도는단위[];
  빌드: 빌드행 | null;
}

export async function 조작재료읽기(run: 표.실행행, cfg: DeviceRunConfig, PC: boolean, 빌드: 빌드행 | null): Promise<조작재료> {
  const 줄 = await 대상줄읽기(run.serviceId, run.env);
  // PC 는 앱 파일 대신 깐 게임 이름을 보낸다
  if (줄 === null || (!PC && 빌드링크(빌드, 줄.appPath) === null)) throw new Error('대상 서버 줄이나 앱 파일이 없어졌습니다');
  const { 단위들, 뺀 } = await 단위로펼친다(await 표.풀(), cfg.caseIds, 줄.계정들);
  for (const id of 뺀) await 표.로그(run.id, `${id} 는 테스트 프로시저에서 빠져 실행하지 않습니다`, 'WARN');
  if (단위들.length === 0) throw new Error('선택한 케이스가 모두 테스트 프로시저에서 빠져 실행할 케이스가 없습니다');
  return { 줄, 단위들, 빌드 };
}

interface 뒤처리기기 {
  index: number;
  model: string;
  오프셋: number;
  실행시간씀: boolean;
  사양씀: boolean;
  열알림: boolean;
}

/** 새 줄을 받은 뒤 — 앱 실행 시간 · PC 사양을 한 번 쓰고, 열 상태가 처음 1(LIGHT) 이상이 된 초를 실행 로그에 남긴다 (§3.9 「배터리 온도 · 열 상태」) */
export async function 읽은뒤(runId: number, d: 뒤처리기기, r: 읽음): Promise<void> {
  if (r.launchMs !== null && !d.실행시간씀) {
    d.실행시간씀 = true;
    await 실행시간채우기(runId, d.index, r.launchMs);
  }
  if (r.spec !== null && !d.사양씀) {
    d.사양씀 = true;
    await 사양채우기(runId, d.index, r.spec);
  }
  if (d.열알림) return;
  const 열 = r.rows.find((x) => typeof x.thermalStatus === 'number' && Number.isInteger(x.thermalStatus) && x.thermalStatus >= 1 && x.thermalStatus <= 6);
  if (열 === undefined) return;
  d.열알림 = true;
  await 표.로그(runId, `${d.model} 이 ${열.sec + d.오프셋}초에 열 제한(${열상태이름[열.thermalStatus as number] ?? ''})에 들어갔습니다`, 'WARN');
}
