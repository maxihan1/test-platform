// 웹 보조 묶음마다 일반 회원 N 계정 나누기 검사. 묶음마다 다른 계정 · heal- 은 같은 묶음 · main 은 원래 계정 · 모자라면 같이 쓰고 알림
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 자식환경 } from './authoring-run3.js';
import { 웹묶음계정, 케이스가쓴계정번호들 } from './authoring-web-accounts.js';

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
