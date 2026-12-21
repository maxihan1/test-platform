// 웹 보조 묶음마다 일반 회원 N 계정 나누기 검사. 묶음마다 다른 계정 · heal- 은 같은 묶음 · main 은 원래 계정 · 모자라면 같이 쓰고 알림
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 자식환경 } from './authoring-run3.js';
import { 같이도나, 두곳나누기, 둘째곳계정, 웹묶음계정, 케이스가쓴계정번호들 } from './authoring-web-accounts.js';

const 주소 = 'https://social.example.com';
const 줄 = (role: string, loginId: string) => ({ baseUrl: 주소, role, loginId, loginPassword: 'pw' });
const 계정글 = JSON.stringify([줄('일반 회원', 'qa_user1'), 줄('일반 회원 2', 'qa_user2'), 줄('관리자', 'admin')]);

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
});
const 폴더 = () => {
  const d = mkdtempSync(join(tmpdir(), 'web-accounts-'));
  자리들.push(d);
  return d;
};
const 아이디 = (글: string | undefined) => (JSON.parse(글 ?? '[]') as { role: string; loginId: string }[]).find((a) => a.role === '일반 회원')?.loginId;

describe('웹묶음계정: 웹 보조 묶음마다 일반 회원 N 계정 (2026-12-06 사용자)', () => {
  it('묶음마다 다른 계정을 주고, 같은 묶음 · heal- 은 같은 계정이며 관리자 줄은 그대로다', () => {
    const d = 폴더();
    const a = 웹묶음계정(d, 'login', 계정글, 주소)!;
    const b = 웹묶음계정(d, 'profile', 계정글, 주소)!;
    expect([아이디(a.글), 아이디(b.글)]).toEqual(['qa_user2', 'qa_user1']);
    expect(아이디(웹묶음계정(d, 'heal-login', 계정글, 주소)!.글)).toBe('qa_user2');
    expect(a.말).toContain('qa_user2');
    expect(JSON.parse(a.글!)).toContainEqual(줄('관리자', 'admin'));
  });

  it('계정이 모자라면 앞 묶음과 같은 계정을 쓰고 알린다', () => {
    const d = 폴더();
    웹묶음계정(d, 'a', 계정글, 주소);
    웹묶음계정(d, 'b', 계정글, 주소);
    const c = 웹묶음계정(d, 'c', 계정글, 주소)!;
    expect(아이디(c.글)).toBe('qa_user2');
    expect(c.말).toContain('a');
    expect(웹묶음계정(d, 'b', 계정글, 주소)!.말).toContain('main');
  });

  it('케이스가 계정 칸에 직접 적은 일반 회원 N 은 묶음에 주지 않는다. 남는 것이 원래 계정뿐이면 나누지 않는다', () => {
    const 쓴 = 케이스가쓴계정번호들(["defineCase({ tcId: 'A' }).meta({ account: '일반 회원 2' })", "x({ account: '관리자' })"]);
    expect([...쓴]).toEqual([2]);
    expect(웹묶음계정(폴더(), 'a', 계정글, 주소, 쓴)).toBeNull();
  });

  it('Playwright 자식 환경은 묶음 계정이 있을 때만 PLATFORM_ACCOUNTS 를 덮는다', () => {
    expect(자식환경({ PLATFORM_ACCOUNTS: '원래' }, '/r', 'x', { 느림: false, 계정: '묶음' }).PLATFORM_ACCOUNTS).toBe('묶음');
    expect(자식환경({ PLATFORM_ACCOUNTS: '원래' }, '/r', 'x', { 느림: false }).PLATFORM_ACCOUNTS).toBe('원래');
  });

  it('main · 일반 회원 N 이 없는 줄 · 계정 없음은 나누지 않는다(null)', () => {
    const d = 폴더();
    expect(웹묶음계정(d, 'main', 계정글, 주소)).toBeNull();
    expect(웹묶음계정(d, 'x', JSON.stringify([줄('일반 회원', 'qa_user1')]), 주소)).toBeNull();
    expect(웹묶음계정(d, 'x', undefined, 주소)).toBeNull();
  });
});

describe('둘째곳계정 · 같이도나 · 두곳나누기: 웹 마지막 실행의 두 번째 브라우저 (작성-에이전트.md "웹 마지막 실행은 일반 회원 계정이 둘이면" · AHI-F2-05)', () => {
  it('두 번째 곳은 케이스가 직접 쓰지 않은 가장 작은 일반 회원 N 이고, 일반 회원 자리에 그 계정을 넣는다', () => {
    const 셋 = JSON.stringify([줄('일반 회원', 'qa_user1'), 줄('일반 회원 3', 'qa_user3'), 줄('일반 회원 2', 'qa_user2'), 줄('관리자', 'admin')]);
    const 둘째 = 둘째곳계정(셋, 주소, new Set())!;
    expect({ 번호: 둘째.번호, 이름: 둘째.이름, 아이디: 아이디(둘째.글) }).toEqual({ 번호: 2, 이름: '일반 회원 2 · qa_user2', 아이디: 'qa_user2' });
    expect(JSON.parse(둘째.글!)).toContainEqual(줄('관리자', 'admin'));
    expect(둘째곳계정(셋, 주소, new Set([2]))?.번호).toBe(3);
  });

  it('일반 회원 N 이 없거나 원래 계정과 아이디가 같거나 케이스가 다 쓰면 null 이라 한 곳에서 실행한다', () => {
    expect(둘째곳계정(계정글, 주소, new Set([2]))).toBeNull();
    expect(둘째곳계정(JSON.stringify([줄('일반 회원', 'qa_user1'), 줄('일반 회원 2', 'qa_user1')]), 주소, new Set())).toBeNull();
    expect(둘째곳계정(undefined, 주소, new Set())).toBeNull();
  });

  it('계정 칸이 일반 회원뿐이거나 없는 파일만 같이 실행한다. 일회용 · 일반 회원 N · 다른 역할을 쓰면 한 곳에서만 실행한다', () => {
    expect(같이도나('')).toBe(true);
    expect(같이도나("id: z.string().meta({ account: '일반 회원' })")).toBe(true);
    expect(같이도나("a.meta({ account: '일반 회원' }); b.meta({ account: '관리자' })")).toBe(false);
    expect(같이도나("x.meta({ account: '일회용 · 2단계 인증' })")).toBe(false);
    expect(같이도나('x.meta({ account: "일반 회원 2" })')).toBe(false);
  });

  it('파일은 앞에서부터 어림 시간이 덜 찬 곳에 넣는다', () => {
    expect(두곳나누기(['a', 'b', 'c', 'd'], () => 1)).toEqual([['a', 'c'], ['b', 'd']]);
    const 시간: Record<string, number> = { a: 10, b: 1, c: 1, d: 1 };
    expect(두곳나누기(['a', 'b', 'c', 'd'], (f) => 시간[f]!)).toEqual([['a'], ['b', 'c', 'd']]);
  });
});
