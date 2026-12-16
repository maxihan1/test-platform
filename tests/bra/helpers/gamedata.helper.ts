import type { APIRequestContext, APIResponse } from '@playwright/test';

import { 꼬리표, 본문읽기 } from './api.helper.js';
import { 새아이디, 일회용계정만들기 } from './web.helper.js';

type 본문 = Record<string, unknown>;

export interface 만든결과 {
  상태: number;
  번호: number;
}

export interface 서버로그인결과 {
  상태: number;
  계정번호: number;
  토큰: string;
}

export interface 아이템행 {
  행번호: number;
  아이템번호: string;
  저장데이터: string;
}

export async function 서버로그인(request: APIRequestContext, 공유비밀: string): Promise<APIResponse> {
  return request.post('/api/serverlogin', { data: { SharedSecret: 공유비밀 } });
}

export async function 서버토큰받기(request: APIRequestContext, 공유비밀: string): Promise<서버로그인결과> {
  const 응답 = await 서버로그인(request, 공유비밀);
  const 값 = await 본문읽기(응답);
  return { 상태: 응답.status(), 계정번호: Number(값.accountId ?? -1), 토큰: String(값.token ?? '') };
}

export async function 데이터호출(request: APIRequestContext, 토큰: string, 경로: string, 본문값: 본문 | string = {}): Promise<APIResponse> {
  const headers = { Authorization: `Bearer ${토큰}`, 'Content-Type': 'application/json' };
  const data = typeof 본문값 === 'string' ? 본문값 : JSON.stringify(본문값);
  return request.post(경로, { headers, data });
}

export function 없는번호(): number {
  return 2_000_000_000 + Math.floor(Math.random() * 100_000_000);
}

async function 번호받기(응답: APIResponse): Promise<만든결과> {
  const 값 = await 본문읽기(응답);
  return { 상태: 응답.status(), 번호: Number(값.id ?? -1) };
}

async function 배열칸(응답: APIResponse, 칸: string): Promise<본문[]> {
  if (응답.status() !== 200) throw new Error(`${응답.url()} 목록 응답이 200 이 아니다(${String(응답.status())}): ${(await 응답.text()).slice(0, 100)}`);
  const 값 = await 본문읽기(응답);
  const 줄들 = 값[칸];
  return Array.isArray(줄들) ? (줄들 as 본문[]) : [];
}

export async function 캐릭터만들기(request: APIRequestContext, 토큰: string, 계정번호: number, 이름: string, 저장데이터 = ''): Promise<만든결과> {
  const 값 = 저장데이터 === '' ? JSON.stringify({ CharacterSaveData: { CharacterId: 0, CharacterName: 이름, CharacterLevel: 1 } }) : 저장데이터;
  return 번호받기(await 데이터호출(request, 토큰, '/api/createplayercharacter', { AccountId: 계정번호, Name: 이름, SaveData: 값 }));
}

export async function 캐릭터지우기(request: APIRequestContext, 토큰: string, 번호: number): Promise<APIResponse | null> {
  if (번호 < 0) return null;
  return 데이터호출(request, 토큰, '/api/deleteplayercharacter', { Id: 번호 });
}

export async function 계정캐릭터목록(request: APIRequestContext, 토큰: string, 계정번호: number): Promise<본문[]> {
  return 배열칸(await 데이터호출(request, 토큰, '/api/getplayercharacters', { AccountId: 계정번호 }), 'playerCharacters');
}

export async function 모든캐릭터목록(request: APIRequestContext, 토큰: string): Promise<본문[]> {
  return 배열칸(await 데이터호출(request, 토큰, '/api/getallplayercharacters'), 'playerCharacters');
}

export async function 친구목록들(request: APIRequestContext, 토큰: string): Promise<본문[]> {
  return 배열칸(await 데이터호출(request, 토큰, '/api/getfriendlists'), 'friendLists');
}

export function QA길드데이터(이름: string, 멤버번호들: number[] = []): string {
  return JSON.stringify({ GuildId: 0, GuildName: 이름, LeaderPlayerCharacterId: 멤버번호들[0] ?? 0, MemberList: 멤버번호들.map((CharacterId) => ({ CharacterId, Rank: 1 })) });
}

export async function 길드만들기(request: APIRequestContext, 토큰: string, 저장데이터: string): Promise<만든결과> {
  return 번호받기(await 데이터호출(request, 토큰, '/api/createguild', { SaveData: 저장데이터 }));
}

export async function 길드지우기(request: APIRequestContext, 토큰: string, 번호: number): Promise<APIResponse | null> {
  if (번호 < 0) return null;
  return 데이터호출(request, 토큰, '/api/deleteguild', { Id: 번호 });
}

export async function 길드목록(request: APIRequestContext, 토큰: string): Promise<본문[]> {
  return 배열칸(await 데이터호출(request, 토큰, '/api/getguilds'), 'guilds');
}

export function QA경매저장데이터(가격 = 100): string {
  return JSON.stringify({ SellerPlayerCharacterId: 0, AuctionItemId: 0, ItemInstanceIds: [], CurrencyAmount: 가격, Memo: 새아이디() });
}

export async function 경매물품만들기(request: APIRequestContext, 토큰: string, 저장데이터: string): Promise<만든결과> {
  return 번호받기(await 데이터호출(request, 토큰, '/api/createauctionitem', { SaveData: 저장데이터 }));
}

export async function 경매물품지우기(request: APIRequestContext, 토큰: string, 번호: number): Promise<APIResponse | null> {
  if (번호 < 0) return null;
  return 데이터호출(request, 토큰, '/api/deleteauctionitem', { Id: 번호 });
}

export async function 경매물품목록(request: APIRequestContext, 토큰: string): Promise<본문[]> {
  return 배열칸(await 데이터호출(request, 토큰, '/api/getauctionitems'), 'auctionItems');
}

export function 새아이템번호(): string {
  return `9${Date.now().toString().padStart(13, '0')}${Math.floor(Math.random() * 10_000).toString().padStart(4, '0')}`;
}

export function QA아이템저장데이터(아이템번호: string, 덧: 본문 = {}): string {
  const 값 = { ItemName: '체력 물약', DisplayName: '체력 물약', ItemQuality: 'Common', DropLevel: 1, ItemInstanceId: 0, RandomSecondaryStatIndexes: [], GainCurrencyName: '', GainCurrencyAmount: 0, Memo: 새아이디(), ...덧 };
  return JSON.stringify(값).replace('"ItemInstanceId":0', `"ItemInstanceId":${아이템번호}`);
}

function 아이템본문(아이템번호: string, 저장데이터?: string): string {
  const 저장 = 저장데이터 === undefined ? '' : `,"SaveData":${JSON.stringify(저장데이터)}`;
  return `{"ItemInstanceId":${아이템번호}${저장}}`;
}

export async function 아이템인스턴스만들기(request: APIRequestContext, 토큰: string, 아이템번호: string, 저장데이터: string): Promise<만든결과> {
  return 번호받기(await 데이터호출(request, 토큰, '/api/createiteminstance', 아이템본문(아이템번호, 저장데이터)));
}

export async function 아이템인스턴스저장(request: APIRequestContext, 토큰: string, 아이템번호: string, 저장데이터: string): Promise<APIResponse> {
  return 데이터호출(request, 토큰, '/api/saveiteminstance', 아이템본문(아이템번호, 저장데이터));
}

export async function 아이템인스턴스지우기(request: APIRequestContext, 토큰: string, 아이템번호: string): Promise<APIResponse | null> {
  if (아이템번호 === '') return null;
  return 데이터호출(request, 토큰, '/api/deleteiteminstance', 아이템본문(아이템번호));
}

export async function 아이템인스턴스모두지우기(request: APIRequestContext, 토큰: string, 아이템번호: string): Promise<void> {
  if (아이템번호 === '') return;
  for (let 남은 = (await 아이템행찾기(request, 토큰, 아이템번호)).length; 남은 > 0; 남은 -= 1) {
    await 아이템인스턴스지우기(request, 토큰, 아이템번호);
  }
}

export async function 아이템목록글(request: APIRequestContext, 토큰: string): Promise<{ 상태: number; 글: string }> {
  const 응답 = await 데이터호출(request, 토큰, '/api/getiteminstances');
  return { 상태: 응답.status(), 글: await 응답.text() };
}

export function 아이템행뽑기(글: string, 아이템번호: string): 아이템행[] {
  const 꼴 = new RegExp(`\\{"id":(\\d+),"itemInstanceId":(${아이템번호}),"saveData":("(?:[^"\\\\]|\\\\.)*")\\}`, 'g');
  return [...글.matchAll(꼴)].map((m) => ({ 행번호: Number(m[1]), 아이템번호: m[2] ?? '', 저장데이터: JSON.parse(m[3] ?? '""') as string }));
}

export async function 아이템행찾기(request: APIRequestContext, 토큰: string, 아이템번호: string): Promise<아이템행[]> {
  return 아이템행뽑기((await 아이템목록글(request, 토큰)).글, 아이템번호);
}

export function QA우편저장데이터(덧: 본문 = {}): string {
  return JSON.stringify({ MessageId: 0, Sender: 'qa', Recipient: 'qa', Subject: `[QA] 우편 ${꼬리표()}`, Body: '', AttachmentSlots: [], CurrencyAmount: 0, IsRead: false, ...덧 });
}

export async function 우편만들기(request: APIRequestContext, 토큰: string, 캐릭터번호: number, 저장데이터: string): Promise<만든결과> {
  return 번호받기(await 데이터호출(request, 토큰, '/api/createmailmessage', { PlayerCharacterId: 캐릭터번호, SaveData: 저장데이터 }));
}

export async function 우편지우기(request: APIRequestContext, 토큰: string, 번호: number): Promise<APIResponse | null> {
  if (번호 < 0) return null;
  return 데이터호출(request, 토큰, '/api/deletemailmessage', { Id: 번호 });
}

export async function 우편조회(request: APIRequestContext, 토큰: string, 번호: number): Promise<{ 상태: number; 글: string; 값: 본문 }> {
  const 응답 = await 데이터호출(request, 토큰, '/api/getmailmessage', { MessageId: 번호 });
  return { 상태: 응답.status(), 글: await 응답.text(), 값: await 본문읽기(응답) };
}

export async function 캐릭터우편목록(request: APIRequestContext, 토큰: string, 캐릭터번호: number): Promise<본문[]> {
  return 배열칸(await 데이터호출(request, 토큰, '/api/getmailmessages', { PlayerCharacterId: 캐릭터번호 }), 'mailMessages');
}

export interface 일회용캐릭터 {
  계정번호: number;
  캐릭터: number;
}

export async function 일회용캐릭터준비(request: APIRequestContext, admin: APIRequestContext, 토큰: string): Promise<일회용캐릭터> {
  const 계정번호 = (await 일회용계정만들기(request, admin)).계정번호;
  if (계정번호 < 0) return { 계정번호, 캐릭터: -1 };
  return { 계정번호, 캐릭터: (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호 };
}

export async function QA캐릭터준비(request: APIRequestContext, 토큰: string): Promise<일회용캐릭터> {
  const 계정번호 = 없는번호();
  return { 계정번호, 캐릭터: (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호 };
}

export function QA캐릭터데이터(이름: string, 아이템번호들: string[] = []): string {
  const 기본 = JSON.stringify({ CharacterSaveData: { CharacterId: 0, CharacterName: 이름, CharacterLevel: 1 } });
  const 아이템들 = 아이템번호들.map((번호) => QA아이템저장데이터(번호)).join(',');
  return `${기본.slice(0, -1)},"ItemInstanceListSaveData":{"ItemInstances":[${아이템들}]}}`;
}

export async function 캐릭터저장(request: APIRequestContext, 토큰: string, 번호: number, 이름: string, 저장데이터: string): Promise<APIResponse> {
  return 데이터호출(request, 토큰, '/api/saveplayercharacter', { Id: 번호, Name: 이름, SaveData: 저장데이터 });
}

export async function 길드저장(request: APIRequestContext, 토큰: string, 번호: number, 저장데이터: string): Promise<APIResponse> {
  return 데이터호출(request, 토큰, '/api/saveguild', { Id: 번호, SaveData: 저장데이터 });
}

export async function 친구목록저장(request: APIRequestContext, 토큰: string, 캐릭터번호: number, 저장데이터: string): Promise<APIResponse> {
  return 데이터호출(request, 토큰, '/api/savefriendlist', { PlayerCharacterId: 캐릭터번호, SaveData: 저장데이터 });
}

export async function 경매물품저장(request: APIRequestContext, 토큰: string, 번호: number, 저장데이터: string): Promise<APIResponse> {
  return 데이터호출(request, 토큰, '/api/saveauctionitem', { Id: 번호, SaveData: 저장데이터 });
}

export async function 첫첨부가져가기(request: APIRequestContext, 토큰: string, 우편번호: number): Promise<APIResponse> {
  const { 값 } = await 우편조회(request, 토큰, 우편번호);
  const 글 = String(값.saveData ?? '');
  const 꼴 = /("AttachmentSlots":\[)\{[^{}]*\},?/;
  if (!꼴.test(글)) throw new Error(`우편 ${String(우편번호)} 의 saveData 에 첨부 칸이 없다: ${글.slice(0, 100)}`);
  return 데이터호출(request, 토큰, '/api/savemailmessage', { Id: 우편번호, SaveData: 글.replace(꼴, '$1') });
}

export async function 제한상태조회(request: APIRequestContext, 토큰: string, 계정번호: number): Promise<{ 상태: number; 값: 본문 }> {
  const 응답 = await 데이터호출(request, 토큰, '/api/getaccountrestrictions', { AccountId: 계정번호 });
  return { 상태: 응답.status(), 값: await 본문읽기(응답) };
}

export function 저장데이터풀기(글: string): 본문 {
  const 앞 = 글.trim();
  if (!앞.startsWith('{')) return {};
  let 값: unknown;
  try {
    값 = JSON.parse(앞) as unknown;
  } catch (오류) {
    throw new Error(`저장 데이터를 JSON 으로 못 읽었다: ${앞.slice(0, 100)}`, { cause: 오류 });
  }
  return typeof 값 === 'object' && 값 !== null && !Array.isArray(값) ? (값 as 본문) : {};
}

export function 저장데이터칸(글: unknown, ...경로: string[]): unknown {
  if (typeof 글 !== 'string') return undefined;
  let 값: unknown = 저장데이터풀기(글);
  for (const 칸 of 경로) {
    if (값 === null || typeof 값 !== 'object' || Array.isArray(값)) return undefined;
    값 = (값 as 본문)[칸];
  }
  return 값;
}

export function 길드멤버번호들(저장데이터: unknown): number[] {
  const 멤버 = 저장데이터칸(저장데이터, 'MemberList');
  return Array.isArray(멤버) ? (멤버 as { CharacterId?: unknown }[]).map((m) => Number(m.CharacterId)) : [];
}
