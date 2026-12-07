import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 뜰때까지, 사라질때까지 } from '@platform/kit/parts';

import { 꾸러미, 목록안글자, 목록안글자포함, 서버 } from './app.helper.js';
import { 부모안글자들 } from './locator.helper.js';
import { 토큰받기 } from './login-inject.helper.js';
import type { 계정 } from './mastodon-api.helper.js';
import { 목록관리열기, 목록만들기열기, 뜨는메뉴항목누르기, 확인창있으면누르기 } from './profile.helper.js';
import { 필터편집화면 } from '../pages/filter-edit.page.js';
import { 목록관리화면 } from '../pages/lists.page.js';
import { 목록편집화면 } from '../pages/list-edit.page.js';

const 선택창항목 = (글자: string): string =>
  `android=new UiSelector().resourceId("android:id/select_dialog_listview").childSelector(new UiSelector().text(${JSON.stringify(글자)}))`;
const 확인창버튼들 = 'android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().className("android.widget.Button"))';
const 버튼칸 = 'new UiSelector().className("android.widget.Button")';
const 범위화면제목 = `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().text("를 뮤트"))`;
export const 범위항목들 = ['홈 & 리스트', '알림', '공개 타임라인', '스레드 & 답글', '프로필'] as const;

function 범위줄(항목: string): string {
  const 순서 = (범위항목들 as readonly string[]).indexOf(항목);
  if (순서 < 0) throw new Error(`[를 뮤트] 화면에 없는 범위 항목이다 — "${항목}"`);
  return `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().checkable(true).index(${String(순서)}))`;
}

export async function 서버게시물수(누구: 계정): Promise<number> {
  const { token } = await 토큰받기(누구.아이디, 누구.암호);
  const 경로 = '/api/v1/accounts/verify_credentials';
  const res = await fetch(new URL(경로, `https://${서버}`), { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) });
  const 받은글 = await res.text();
  if (!res.ok) throw new Error(`GET ${경로} 실패 — HTTP ${String(res.status)} ${받은글.slice(0, 200)}`);
  const 값 = JSON.parse(받은글) as { statuses_count?: unknown };
  if (typeof 값.statuses_count !== 'number') throw new Error(`GET ${경로} 응답에 statuses_count 숫자가 없다 — ${받은글.slice(0, 200)}`);
  return 값.statuses_count;
}

export async function 앱목록만들기(driver: AppDriver, 이름: string): Promise<void> {
  await 목록만들기열기(driver);
  const 만들기 = new 목록편집화면(driver);
  await 만들기.이름넣기(이름);
  await 만들기.만들기누르기();
  const 넘어감 = await 될때까지(driver, async () => (await 만들기.단계읽기()) !== '2개 중 1번째 단계', 15_000);
  if (!넘어감) throw new Error(`목록 "${이름}" [만들기]를 눌렀지만 15초 안에 1단계 화면을 벗어나지 않았다`);
  await 목록관리열기(driver);
  if (!(await new 목록관리화면(driver).목록보이나(이름, 15_000))) throw new Error(`목록 "${이름}"을 만들었지만 [목록 관리] 화면에 안 보인다`);
}

export async function 앱목록있게(driver: AppDriver, 이름: string): Promise<void> {
  await 목록관리열기(driver);
  if (await new 목록관리화면(driver).목록보이나(이름, 3_000)) return;
  await 앱목록만들기(driver, 이름);
}

export async function 앱목록지우기(driver: AppDriver, 이름: string | readonly string[]): Promise<number> {
  const 이름들 = typeof 이름 === 'string' ? [이름] : 이름;
  await 목록관리열기(driver);
  const 목록관리 = new 목록관리화면(driver);
  let 지움 = 0;
  for (const 하나 of 이름들) {
    let 번 = 0;
    while (await 목록관리.목록보이나(하나, 3_000)) {
      await 목록관리.옵션누르기(하나);
      await 뜨는메뉴항목누르기(driver, '리스트 삭제');
      if (!(await 확인창있으면누르기(driver, 10_000))) throw new Error(`목록 "${하나}" [리스트 삭제] 뒤 확인 팝업이 안 떴다`);
      if (!(await 목록관리.떴나())) throw new Error(`목록 "${하나}"을 삭제한 뒤 [목록 관리] 화면으로 안 돌아왔다`);
      지움 += 1;
      번 += 1;
      if (번 > 5) throw new Error(`목록 "${하나}"을 5번 삭제했지만 아직 남아 있다`);
    }
  }
  return 지움;
}

export async function 확인창버튼글들(driver: AppDriver, 시간 = 5_000): Promise<string[]> {
  if (!(await 뜰때까지(driver, 확인창버튼들, 시간))) return [];
  return 부모안글자들(driver, 'android:id/buttonPanel', 버튼칸);
}

export async function 선택창항목보일때까지(driver: AppDriver, 글자: string, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, 선택창항목(글자), 시간);
}

export async function 범위창열기(driver: AppDriver): Promise<void> {
  await new 필터편집화면(driver).줄누르기('를 뮤트');
  if (!(await 뜰때까지(driver, 범위화면제목, 10_000))) throw new Error('[필터 편집] 범위 줄을 눌렀지만 [를 뮤트] 화면이 안 떴다');
}

export async function 범위항목보이나(driver: AppDriver, 항목: string, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, 범위줄(항목), 시간);
}

export async function 범위항목체크됐나(driver: AppDriver, 항목: string): Promise<boolean> {
  if (!(await 범위항목보이나(driver, 항목))) throw new Error(`[를 뮤트] 화면에 "${항목}" 줄이 안 보인다`);
  return (await driver.$(범위줄(항목)).getAttribute('checked')) === 'true';
}

export async function 범위항목누르기(driver: AppDriver, 항목: string): Promise<void> {
  const 이전 = await 범위항목체크됐나(driver, 항목);
  await driver.$(범위줄(항목)).click();
  const 됨 = await 될때까지(driver, async () => (await 범위항목체크됐나(driver, 항목)) !== 이전, 5_000);
  if (!됨) throw new Error(`[를 뮤트] 화면 "${항목}"을 눌렀지만 체크 상태가 그대로다`);
}

export async function 범위창확인(driver: AppDriver): Promise<void> {
  await driver.back();
  if (!(await 사라질때까지(driver, 범위화면제목, 10_000))) throw new Error('[를 뮤트] 화면에서 뒤로 갔지만 10초 안에 안 닫혔다');
}

export async function 범위고르기(driver: AppDriver, 고를것: readonly string[]): Promise<void> {
  await 범위창열기(driver);
  for (const 항목 of 범위항목들) {
    if ((await 범위항목체크됐나(driver, 항목)) !== 고를것.includes(항목)) await 범위항목누르기(driver, 항목);
  }
  await 범위창확인(driver);
}

export async function 항목창힌트포함보이나(driver: AppDriver, 칸: '라벨' | '내용', 글자: string, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, 목록안글자포함(글자, 칸 === '라벨' ? 'label_wrap' : 'value_wrap'), 시간);
}

export async function 도구줄글자보이나(driver: AppDriver, 글자: string, 시간 = 15_000): Promise<boolean> {
  return 뜰때까지(driver, 목록안글자(글자, 'toolbar'), 시간);
}
