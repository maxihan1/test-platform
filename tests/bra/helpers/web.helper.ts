import type { APIRequestContext, APIResponse } from '@playwright/test';

import { 계정번호찾기, 꼬리표 } from './api.helper.js';

export interface 받은화면 {
  상태: number;
  위치: string;
  html: string;
}

export interface 일회용계정 {
  가입상태: number;
  아이디: string;
  비밀번호: string;
  이메일: string;
  계정번호: number;
}

type 폼값 = Record<string, string>;

export async function 화면받기(request: APIRequestContext, 주소: string): Promise<받은화면> {
  const 응답 = await request.get(주소, { maxRedirects: 0 });
  return 화면풀기(응답);
}

export async function 화면풀기(응답: APIResponse): Promise<받은화면> {
  return { 상태: 응답.status(), 위치: 응답.headers()['location'] ?? '', html: await 응답.text() };
}

export function 위조방지토큰값(html: string): string {
  return /name="__RequestVerificationToken" type="hidden" value="([^"]+)"/.exec(html)?.[1] ?? '';
}

export async function 폼보내기(request: APIRequestContext, 폼주소: string, 보낼주소: string, 값: 폼값, 토큰넣기 = true): Promise<받은화면> {
  const 폼 = await 화면받기(request, 폼주소);
  const 보낼값 = 토큰넣기 ? { ...값, __RequestVerificationToken: 위조방지토큰값(폼.html) } : 값;
  return 화면풀기(await request.post(보낼주소, { form: 보낼값, maxRedirects: 0 }));
}

export function 새아이디(): string {
  return `qa-${꼬리표()}`;
}

export async function 웹가입(request: APIRequestContext, 값: Partial<Record<'UserName' | 'Email' | 'password' | 'repeatpassword', string>>, 토큰넣기 = true): Promise<받은화면> {
  const 아이디 = 값.UserName ?? 새아이디();
  const 비밀번호 = 값.password ?? `Pw-${꼬리표()}`;
  const 폼: 폼값 = {
    UserName: 아이디,
    Email: 값.Email ?? `${아이디}@example.invalid`,
    password: 비밀번호,
    repeatpassword: 값.repeatpassword ?? 비밀번호,
  };
  return 폼보내기(request, '/Account/Create', '/Account/Create', 폼, 토큰넣기);
}

export async function 일회용계정만들기(request: APIRequestContext, admin: APIRequestContext): Promise<일회용계정> {
  const 아이디 = 새아이디();
  const 비밀번호 = `Pw-${꼬리표()}`;
  const 이메일 = `${아이디}@example.invalid`;
  const 가입 = await 웹가입(request, { UserName: 아이디, Email: 이메일, password: 비밀번호 });
  return { 가입상태: 가입.상태, 아이디, 비밀번호, 이메일, 계정번호: await 계정번호찾기(admin, 아이디) };
}

export async function 웹로그인(request: APIRequestContext, 아이디: string, 비밀번호: string, 질의 = ''): Promise<받은화면> {
  return 폼보내기(request, '/Account/Login', `/Account/Login${질의}`, { username: 아이디, password: 비밀번호 });
}

export async function 정보수정제출(request: APIRequestContext, 이메일: string, 계정번호?: number): Promise<받은화면> {
  const 폼 = await 화면받기(request, '/Account/Edit');
  const 값: 폼값 = {
    Id: 계정번호 === undefined ? 숨은값(폼.html, 'Id') : String(계정번호),
    UserName: 숨은값(폼.html, 'UserName'),
    Email: 이메일,
    __RequestVerificationToken: 위조방지토큰값(폼.html),
  };
  return 화면풀기(await request.post('/Account/Edit', { form: 값, maxRedirects: 0 }));
}

export async function 비밀번호바꾸기제출(request: APIRequestContext, 값: Partial<Record<'OldPassword' | 'NewPassword' | 'ConfirmPassword', string>>): Promise<받은화면> {
  const 폼: 폼값 = {};
  for (const [이름, 글] of Object.entries(값)) if (글 !== undefined) 폼[이름] = 글;
  return 폼보내기(request, '/Account/ChangePassword', '/Account/ChangePassword', 폼);
}

export function 숨은값(html: string, 이름: string): string {
  const 칸 = new RegExp(`<input[^>]*name="${이름}"[^>]*>`).exec(html)?.[0] ?? '';
  return /value="([^"]*)"/.exec(칸)?.[1] ?? '';
}

function 글풀기(조각: string): string {
  return 조각
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&copy;/g, '©')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function 화면글(html: string): string {
  const 몸 = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? html;
  return 글풀기(몸.replace(/<script[\s\S]*?<\/script>/g, ' '));
}

export function 탭제목(html: string): string {
  return 글풀기(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '');
}

export function 태그글들(html: string, 태그: string): string[] {
  return [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(new RegExp(`<${태그}[^>]*>([\\s\\S]*?)</${태그}>`, 'g'))].map((m) => 글풀기(m[1] ?? ''));
}

export function 링크들(html: string): { 글: string; 주소: string }[] {
  return [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({
    글: 글풀기(m[2] ?? ''),
    주소: /href="([^"]*)"/.exec(m[1] ?? '')?.[1] ?? '',
  }));
}

export function 입력칸들(html: string): { 이름: string; 종류: string; 읽기전용: boolean }[] {
  return [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<input\b([^>]*)>/g)]
    .map((m) => m[1] ?? '')
    .filter((속성) => !/type="(hidden|submit)"/.test(속성))
    .map((속성) => ({ 이름: /name="([^"]*)"/.exec(속성)?.[1] ?? '', 종류: /type="([^"]*)"/.exec(속성)?.[1] ?? 'text', 읽기전용: /\breadonly\b/.test(속성) }));
}

export function 버튼글들(html: string): string[] {
  const 깨끗 = html.replace(/<!--[\s\S]*?-->/g, '');
  const 제출 = [...깨끗.matchAll(/<input\b[^>]*type="submit"[^>]*>/g)].map((m) => /value="([^"]*)"/.exec(m[0])?.[1] ?? '');
  const 단추 = [...깨끗.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) => 글풀기(m[1] ?? ''));
  const 링크단추 = [...깨끗.matchAll(/<a\b[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => 글풀기(m[1] ?? ''));
  return [...제출, ...단추, ...링크단추].filter((글) => 글 !== '');
}

export function 주소경로(위치: string): string {
  if (!URL.canParse(위치, 'http://x')) return 위치;
  const 주소 = new URL(위치, 'http://x');
  return `${주소.pathname}${주소.search}`;
}

export function 빨간알림있음(html: string): boolean {
  return /<[a-z]+\b[^>]*class="[^"]*\balert-danger\b[^"]*"/.test(html.replace(/<!--[\s\S]*?-->/g, ''));
}
