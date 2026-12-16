import type { AppDriver } from '@platform/kit/app';

import { 꾸러미 } from './app.helper.js';

const 긴id = (이름: string): string => (이름.includes(':id/') ? 이름 : `${꾸러미}:id/${이름}`);

export function 부모안id(부모: string, 이름: string): string {
  return `android=new UiSelector().resourceId("${긴id(부모)}").childSelector(new UiSelector().resourceId("${긴id(이름)}"))`;
}

export function 부모안클래스(부모: string, 클래스: string, 순서 = 0): string {
  return `android=new UiSelector().resourceId("${긴id(부모)}").childSelector(new UiSelector().className("${클래스}").instance(${String(순서)}))`;
}

export function 메뉴항목(글자: string): string {
  return `android=new UiSelector().resourceId("android:id/title").text(${JSON.stringify(글자)})`;
}

export const 메뉴목록 = 'android=new UiSelector().className("android.widget.ListView")';

export function 부모안순서(부모: string, 자식: string, 순서: number): string {
  return `android=new UiSelector().resourceId("${긴id(부모)}").childSelector(${자식}.instance(${String(순서)}))`;
}

export function 부모안클래스글자(부모: string, 클래스: string, 글자: string): string {
  return `android=new UiSelector().resourceId("${긴id(부모)}").childSelector(new UiSelector().className("${클래스}").text(${JSON.stringify(글자)}))`;
}

const 태그꼴 = /<(\/?)([\w.$-]+)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>/g;
const 속성꼴 = /([\w:.-]+)="([^"]*)"/g;
const 이름글자: Record<string, string> = { quot: '"', apos: "'", amp: '&', lt: '<', gt: '>' };

const 글풀기 = (글: string): string =>
  글.replace(/&(?:#(\d+)|#x([0-9a-fA-F]+)|(\w+));/g, (전부: string, 십: string | undefined, 십육: string | undefined, 이름: string | undefined) => {
    if (십 !== undefined) return String.fromCodePoint(Number(십));
    if (십육 !== undefined) return String.fromCodePoint(parseInt(십육, 16));
    return 이름글자[이름 ?? ''] ?? 전부;
  });

function 속성들(글: string): Map<string, string> {
  const 값 = new Map<string, string>();
  for (const m of 글.matchAll(속성꼴)) 값.set(m[1]!, 글풀기(m[2]!));
  return 값;
}

function 화면구조에서부모안요소들(화면구조: string, 부모: string, 클래스: string): { 글: string; id: string }[] {
  const 부모id = 긴id(부모);
  const 찾은것: { 글: string; id: string }[] = [];
  let 깊이 = 0;
  for (const m of 화면구조.matchAll(태그꼴)) {
    const 닫음 = m[1] === '/';
    const 혼자 = m[4] === '/';
    if (깊이 === 0) {
      if (!닫음 && !혼자 && 속성들(m[3] ?? '').get('resource-id') === 부모id) 깊이 = 1;
      continue;
    }
    if (닫음) {
      깊이 -= 1;
      if (깊이 === 0) break;
      continue;
    }
    const 값 = 속성들(m[3] ?? '');
    if ((값.get('class') ?? m[2]) === 클래스 && 값.get('displayed') !== 'false') 찾은것.push({ 글: 값.get('text') ?? '', id: 값.get('resource-id') ?? '' });
    if (!혼자) 깊이 += 1;
  }
  return 찾은것;
}

export async function 부모안요소들읽기(driver: AppDriver, 부모: string, 클래스: string): Promise<{ 글: string; id: string }[]> {
  return 화면구조에서부모안요소들(await driver.getPageSource(), 부모, 클래스);
}

export async function 부모안글자들(driver: AppDriver, 부모: string, 자식: string, 최대 = 40): Promise<string[]> {
  const 글: string[] = [];
  for (let 번 = 0; 번 < 최대; 번 += 1) {
    const 요소 = driver.$(부모안순서(부모, 자식, 번));
    if (!(await 요소.isExisting())) break;
    글.push(await 요소.getText());
  }
  return 글;
}
