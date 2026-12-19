import type { APIRequestContext } from '@playwright/test';

const 운영 = 'https://bossroom-api.maxihan.com/opsapi';

export interface 봇줄 {
  type: string;
  data: Record<string, unknown>;
}

export interface 접속상태 {
  scene: string;
  clients: number;
  players: { user: string; name: string; level: number; bot: boolean }[];
  bots: string[];
}

async function 본문(응답: Awaited<ReturnType<APIRequestContext['get']>>, 무엇: string): Promise<unknown> {
  if (!응답.ok()) throw new Error(`${무엇} 실패: ${String(응답.status())} ${await 응답.text()}`);
  return 응답.json();
}

async function 보내기(admin: APIRequestContext, 경로: string, 자료: Record<string, unknown>, 무엇: string): Promise<Record<string, unknown>> {
  const 답 = (await 본문(await admin.post(경로, { data: 자료 }), 무엇)) as Record<string, unknown>;
  if (답['ok'] === false) throw new Error(`${무엇} 거절: ${JSON.stringify(답)}`);
  return 답;
}

export async function 접속읽기(admin: APIRequestContext): Promise<접속상태> {
  return (await 본문(await admin.get('/test/state'), '접속 상태 읽기')) as 접속상태;
}

export async function 방로비로(admin: APIRequestContext): Promise<void> {
  await 보내기(admin, '/test/lobby', {}, '방을 로비로 되돌리기');
}

export async function 봇켜기(admin: APIRequestContext, 아이디: string, 비밀번호: string): Promise<string> {
  await 보내기(admin, '/test/bot/start', { user: 아이디, pass: 비밀번호 }, `봇 켜기(${아이디})`);
  return 아이디;
}

export async function 손님봇켜기(admin: APIRequestContext, 이름: string): Promise<string> {
  await 보내기(admin, '/test/bot/start', { bot: 이름 }, `손님 봇 켜기(${이름})`);
  return 이름;
}

export async function 봇시키기(admin: APIRequestContext, 봇: string, 명령: string): Promise<void> {
  await 보내기(admin, '/test/bot/do', { bot: 봇, cmd: 명령 }, `봇 명령(${봇} ${명령})`);
}

export async function 봇기록(admin: APIRequestContext, 봇: string): Promise<봇줄[]> {
  const 답 = (await 본문(await admin.get(`/test/bot/log?bot=${encodeURIComponent(봇)}`), `봇 기록 읽기(${봇})`)) as { lines?: 봇줄[] };
  return 답.lines ?? [];
}

export async function 봇기록기다리기(admin: APIRequestContext, 봇: string, 맞나: (줄: 봇줄) => boolean, 한도초 = 15): Promise<봇줄 | null> {
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    const 맞은 = (await 봇기록(admin, 봇)).filter(맞나);
    if (맞은.length > 0) return 맞은[맞은.length - 1] ?? null;
  }
  return null;
}

export async function 봇끄기(admin: APIRequestContext, 봇: string): Promise<void> {
  await 보내기(admin, '/test/bot/stop', { bot: 봇 }, `봇 끄기(${봇})`);
}

export async function 봇모두끄기(admin: APIRequestContext): Promise<void> {
  await 보내기(admin, '/test/bot/stop', { all: true }, '봇 모두 끄기');
}

export async function 실패걸기(admin: APIRequestContext, 경로글: string, 횟수 = 1): Promise<void> {
  await 보내기(admin, '/test/fail', { path: 경로글, count: 횟수 }, `요청 실패 걸기(${경로글})`);
}

export async function 접속끊기(admin: APIRequestContext, 아이디: string, 상태 = 'HostEndedSession'): Promise<void> {
  await 보내기(admin, '/test/kick', { user: 아이디, status: 상태 }, `접속 끊기(${아이디})`);
}

export async function 계정되돌리기(admin: APIRequestContext, 아이디: string, 비밀번호: string, 방식: 'base' | 'new' | 'raw' = 'base', 더할것: Record<string, unknown> = {}): Promise<void> {
  await 보내기(admin, '/test/reset', { user: 아이디, pass: 비밀번호, mode: 방식, ...더할것 }, `계정 되돌리기(${아이디} ${방식})`);
}

export async function 기록없는첨부우편(admin: APIRequestContext, 아이디: string, 비밀번호: string, 제목: string): Promise<void> {
  await 보내기(admin, '/test/mail', { user: 아이디, pass: 비밀번호, cmd: 제목 }, '기록에 없는 첨부 우편 넣기');
}

export interface 계정 {
  id: number;
  suspended: boolean;
  chatMuted: boolean;
}

export async function 계정번호(admin: APIRequestContext, 아이디: string): Promise<계정> {
  const 답 = (await 본문(await admin.get(`${운영}/users?q=${encodeURIComponent(아이디)}`), `계정 찾기(${아이디})`)) as { items: (계정 & { userName: string })[] };
  const 하나 = 답.items.find((u) => u.userName === 아이디);
  if (하나 === undefined) throw new Error(`계정 찾기(${아이디}) — 결과 없음`);
  return 하나;
}

export interface 캐릭터 {
  id: number;
  level: number;
  골드: number;
  가방: Record<string, number>;
}

export async function 캐릭터읽기(admin: APIRequestContext, 이름: string): Promise<캐릭터> {
  const 답 = (await 본문(await admin.get(`${운영}/characters?q=${encodeURIComponent(이름)}`), `캐릭터 읽기(${이름})`)) as { id: number; name: string; level: number; currencies?: { CurrencyName: string; Amount: number }[]; items?: Record<string, number> }[];
  const 하나 = 답.find((c) => c.name === 이름);
  if (하나 === undefined) throw new Error(`캐릭터 읽기(${이름}) — 결과 없음`);
  return { id: 하나.id, level: 하나.level, 골드: 하나.currencies?.find((c) => c.CurrencyName === 'Gold')?.Amount ?? 0, 가방: 하나.items ?? {} };
}

export async function 우편지급(admin: APIRequestContext, 이름: string, 제목: string, 아이템: { itemName: string; quantity: number }[], 골드 = 0): Promise<number> {
  const 누구 = await 캐릭터읽기(admin, 이름);
  await 보내기(admin, `${운영}/grants`, { characterIds: [누구.id], subject: 제목, body: 'QA 지급', items: 아이템, currencyAmount: 골드, reason: '[QA] 자동 시험 지급' }, `우편 지급(${제목})`);
  return (await 제목으로지급찾기(admin, 제목)).id;
}

export interface 지급 {
  id: number;
  subject: string;
  mails: { characterName: string; mailMessageId: number; status: string }[];
}

export async function 지급이력(admin: APIRequestContext, 개수 = 20): Promise<지급[]> {
  const 답 = (await 본문(await admin.get(`${운영}/grants?size=${String(개수)}`), '지급 이력 읽기')) as { items: 지급[] };
  return 답.items;
}

export async function 제목으로지급찾기(admin: APIRequestContext, 제목: string): Promise<지급> {
  const 하나 = (await 지급이력(admin, 30)).find((g) => g.subject === 제목);
  if (하나 === undefined) throw new Error(`지급 이력에 「${제목}」 이 없다`);
  return 하나;
}

export async function 지급회수(admin: APIRequestContext, 지급번호: number): Promise<void> {
  await 보내기(admin, `${운영}/grants/${String(지급번호)}/recall`, { reason: 'QA 회수' }, `지급 회수(${지급번호})`);
}

export async function 제재걸기(admin: APIRequestContext, 아이디: string, 종류: 'SUSPEND' | 'CHAT_MUTE', 사유 = 'QA', 끝시각?: string): Promise<string> {
  const 누구 = await 계정번호(admin, 아이디);
  const 답 = await 보내기(admin, `${운영}/users/${String(누구.id)}/sanctions`, { type: 종류, reason: 사유, ...(끝시각 === undefined ? {} : { endsAt: 끝시각 }) }, `제재 걸기(${아이디} ${종류})`);
  return String(답['id'] ?? '');
}

export async function 제재모두풀기(admin: APIRequestContext, 아이디: string): Promise<void> {
  const 누구 = await 계정번호(admin, 아이디);
  const 답 = (await 본문(await admin.get(`${운영}/users/${String(누구.id)}`), `계정 읽기(${아이디})`)) as { sanctions?: { id: number; releasedAt: string | null; endsAt: string | null }[] };
  for (const s of (답.sanctions ?? []).filter((x) => x.releasedAt === null && (x.endsAt === null || Date.parse(x.endsAt) > Date.now()))) {
    await 보내기(admin, `${운영}/sanctions/${String(s.id)}/release`, { reason: 'QA 해제' }, `제재 풀기(${String(s.id)})`);
  }
}

export async function 점검켜기(admin: APIRequestContext, 문구: string, 허용계정: number[] = [], 끝시각: string | null = null): Promise<void> {
  const 답 = await admin.put(`${운영}/maintenance`, { data: { enabled: true, message: 문구, startsAt: null, endsAt: 끝시각, allowedAccountIds: 허용계정 } });
  if (!답.ok()) throw new Error(`점검 켜기 실패: ${String(답.status())} ${await 답.text()}`);
}

export async function 점검끄기(admin: APIRequestContext): Promise<void> {
  const 답 = await admin.put(`${운영}/maintenance`, { data: { enabled: false, message: '', startsAt: null, endsAt: null, allowedAccountIds: [] } });
  if (!답.ok()) throw new Error(`점검 끄기 실패: ${String(답.status())} ${await 답.text()}`);
}

export async function 공지올리기(admin: APIRequestContext, 제목: string, 본문글: string): Promise<string> {
  const 답 = await 보내기(admin, `${운영}/notices`, { title: 제목, body: 본문글, startsAt: null, endsAt: null, enabled: true }, `공지 올리기(${제목})`);
  return String(답['id'] ?? '');
}

export async function QA공지모두지우기(admin: APIRequestContext): Promise<void> {
  const 들 = (await 본문(await admin.get(`${운영}/notices`), '공지 목록')) as { id: number; title: string }[];
  for (const n of 들.filter((x) => x.title.startsWith('[QA]'))) {
    const r = await admin.delete(`${운영}/notices/${String(n.id)}`);
    if (!r.ok() && r.status() !== 404) throw new Error(`공지 지우기 실패: ${String(r.status())} ${await r.text()}`);
  }
}

export async function 아는아이템(admin: APIRequestContext): Promise<string[]> {
  const 답 = (await 본문(await admin.get(`${운영}/items/known`), '아이템 이름 후보 읽기')) as { items?: (string | { name: string })[] } | (string | { name: string })[];
  const 들 = Array.isArray(답) ? 답 : (답.items ?? []);
  return 들.map((x) => (typeof x === 'string' ? x : x.name));
}


export interface 로그인값 {
  아이디: string;
  비밀번호: string;
}

export function 계정꺼내기(아이디: string | undefined, 비밀번호: string | undefined, 역할: string): 로그인값 {
  if (아이디 === undefined || 아이디 === '' || 비밀번호 === undefined || 비밀번호 === '') throw new Error(`${역할} 계정 값이 비었다 — 대상 서버 줄에 그 역할 계정을 넣는다`);
  return { 아이디, 비밀번호 };
}

export async function 기준으로되돌리기(admin: APIRequestContext, 되돌릴계정: 로그인값[]): Promise<void> {
  await 봇모두끄기(admin);
  await 점검끄기(admin);
  await QA공지모두지우기(admin);
  for (const 누구 of 되돌릴계정) {
    await 제재모두풀기(admin, 누구.아이디);
    await 계정되돌리기(admin, 누구.아이디, 누구.비밀번호, 'base');
  }
  await 방로비로(admin);
}

export interface 사람칸 {
  user?: string;
  level?: number;
  job?: string;
  weapon?: string | null;
  armor?: string | null;
  accessory?: string | null;
  npc?: string;
}

export interface 로그줄 {
  seq: number;
  at?: string;
  kind: 'hit' | 'heal' | 'kill' | 'item' | 'levelup' | string;
  players?: number;
  from?: 사람칸;
  to?: 사람칸;
  by?: 사람칸;
  skill?: string;
  value?: number;
  hpBefore?: number;
  npc?: string;
  gold?: number;
  exp?: number;
  party?: number;
  item?: string;
  count?: number;
}

export async function 로그읽기(admin: APIRequestContext, since: number | null): Promise<{ last: number; lines: 로그줄[] }> {
  const 응답 = await admin.get(`/test/log?since=${String(since ?? 999999)}`);
  if (!응답.ok()) throw new Error(`미션 로그 읽기 실패: ${String(응답.status())} ${await 응답.text()}`);
  const 답 = (await 응답.json()) as { ok?: boolean; last: number; lines?: 로그줄[] };
  if (답.ok === false) throw new Error(`미션 로그 읽기 거절: ${JSON.stringify(답)}`);
  const 줄들 = since === null ? [] : (답.lines ?? []);
  const 첫줄 = 줄들[0];
  if (since !== null && 첫줄 !== undefined && 첫줄.seq !== since + 1) throw new Error(`게임 로그 줄이 빠졌습니다 (since ${String(since)} · 첫 줄 ${String(첫줄.seq)})`);
  return { last: 답.last, lines: 줄들 };
}

const 내것 = (칸: 사람칸 | undefined, 아이디: string): boolean => 칸?.user === 아이디;

export function 내줄들(줄들: readonly 로그줄[], 아이디: string): 로그줄[] {
  return 줄들.filter((줄) => 내것(줄.from, 아이디) || 내것(줄.to, 아이디) || 내것(줄.by, 아이디));
}

export function 준피해(줄들: readonly 로그줄[], 아이디: string, 적?: string, 스킬?: string): 로그줄[] {
  return 줄들.filter((줄) => 줄.kind === 'hit' && 내것(줄.from, 아이디) && (적 === undefined || 줄.to?.npc === 적) && (스킬 === undefined || 줄.skill === 스킬));
}

export function 받은피해(줄들: readonly 로그줄[], 아이디: string, 적?: string): 로그줄[] {
  return 줄들.filter((줄) => 줄.kind === 'hit' && 내것(줄.to, 아이디) && (적 === undefined || 줄.from?.npc === 적));
}

export function 회복줄(줄들: readonly 로그줄[], 아이디: string): 로그줄[] {
  return 줄들.filter((줄) => 줄.kind === 'heal' && 내것(줄.to, 아이디));
}

export function 처치줄(줄들: readonly 로그줄[], 아이디: string, 적?: string): 로그줄[] {
  return 줄들.filter((줄) => 줄.kind === 'kill' && 내것(줄.by, 아이디) && (적 === undefined || 줄.npc === 적));
}

export function 아이템줄(줄들: readonly 로그줄[], 아이디: string): 로그줄[] {
  return 줄들.filter((줄) => 줄.kind === 'item' && 내것(줄.by, 아이디));
}

export function 레벨업줄(줄들: readonly 로그줄[], 아이디: string): 로그줄[] {
  return 줄들.filter((줄) => 줄.kind === 'levelup' && 내것(줄.by, 아이디));
}

export function 설명안되는줄(줄들: readonly 로그줄[], 아이디: string, 인원: number): string[] {
  return 내줄들(줄들, 아이디)
    .filter((줄) => !['hit', 'heal', 'kill', 'item', 'levelup'].includes(줄.kind) || (줄.players !== undefined && 줄.players !== 인원))
    .map((줄) => JSON.stringify(줄));
}
