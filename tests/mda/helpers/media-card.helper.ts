import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 뜰때까지, 먼저뜨는것, 보이나, 토스트글, 폰파일있나 } from '@platform/kit/parts';

import { 마스토돈소개화면 } from '../pages/about-mastodon.page.js';
import { 글쓰기첨부 } from '../pages/compose-media.page.js';
import { 미디어뷰어화면 } from '../pages/media-viewer.page.js';
import { 설정화면 } from '../pages/settings.page.js';
import { 꾸러미, 누르기, 밀며보일때까지 } from './app.helper.js';
import { type 계정, 사람최근글 } from './mastodon-api.helper.js';
import { 확인창있으면누르기 } from './profile.helper.js';
import { 홈으로 } from './timeline.helper.js';

const 화면안글자 = (글자: string): string =>
  `android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`;
const 목록안id = (이름: string): string => `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/${이름}"))`;
const 창확인 = 'id=android:id/button1';
const 시트확인 = `id=${꾸러미}:id/btn_confirm`;
const 창문구 = 'id=android:id/message';
const 시스템토스트 = '//android.widget.Toast';

export async function 안내글자떴나(driver: AppDriver, 글자: string, 시간 = 10_000): Promise<boolean> {
  return 될때까지(
    driver,
    async () => {
      if (await 보이나(driver, 화면안글자(글자))) return true;
      if ((await 토스트글(driver, 시스템토스트, 1_000)).includes(글자)) return true;
      return (await 글자들(driver, 창문구)).some((글) => 글.includes(글자));
    },
    시간,
  );
}

export async function 설명창떴나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return (await 먼저뜨는것(driver, { 창: 창확인, 시트: 시트확인 }, 시간)) !== undefined;
}

export async function 설명창확인글읽기(driver: AppDriver, 시간 = 5_000): Promise<string> {
  const 뜬것 = await 먼저뜨는것(driver, { 창: 창확인, 시트: 시트확인 }, 시간);
  if (뜬것 === undefined) return '';
  return driver.$(뜬것 === '창' ? 창확인 : 시트확인).getText();
}


export async function 상세첫미디어누르기(driver: AppDriver, 시간 = 15_000): Promise<void> {
  await 누르기(driver, 목록안id('photo'), 시간);
}

export async function 상세첫미디어로뷰어열기(driver: AppDriver, 시간 = 15_000): Promise<void> {
  await 상세첫미디어누르기(driver, 시간);
  if (!(await new 미디어뷰어화면(driver).떴나(시간))) throw new Error('글 상세 첫 미디어를 눌렀지만 [미디어 뷰어] 화면이 안 떴다');
}

export async function 상세링크카드열기(driver: AppDriver, 시간 = 15_000): Promise<void> {
  await 누르기(driver, 목록안id('title'), 시간);
}

export async function 미디어캐시비우기(driver: AppDriver): Promise<void> {
  await 홈으로(driver);
  const 설정 = new 설정화면(driver);
  await 설정.홈에서열기();
  await 설정.마스토돈소개열기();
  const 소개 = new 마스토돈소개화면(driver);
  if (!(await 소개.떴나())) throw new Error('[Mastodon에 대해] 화면이 안 떠 미디어 캐시를 못 지운다');
  if (await 소개.캐시지우기켜졌나()) {
    await 소개.캐시지우기누르기();
    await 확인창있으면누르기(driver, 5_000);
  }
  await 홈으로(driver);
}

export async function 첨부대체텍스트버튼보이나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, 글쓰기첨부.재시도, 시간);
}

export async function 프로필글패턴까지굴리기(driver: AppDriver, 패턴: string, 시간 = 15_000): Promise<boolean> {
  const 주소 = `android=new UiSelector().resourceId("${꾸러미}:id/scroller").childSelector(new UiSelector().textMatches(${JSON.stringify(패턴)}))`;
  if (await 밀며보일때까지(driver, 'scroller', 주소)) return true;
  return 뜰때까지(driver, 주소, 시간);
}

const 다운로드폴더 = '/sdcard/Download';

export async function 글첫미디어파일이름(누구: 계정, 글주소: string): Promise<string> {
  const 사용자명 = /\/@([^/@]+)\//.exec(글주소)?.[1];
  if (사용자명 === undefined) throw new Error(`글 주소에서 사용자명을 못 읽었다 — ${글주소}`);
  const 글 = (await 사람최근글(누구, 사용자명)).find((g) => g.url === 글주소);
  const 이름 = 글?.media_attachments?.[0]?.url?.split('/').pop() ?? '';
  if (이름 === '') throw new Error(`${글주소} 글의 첫 미디어 주소를 못 읽었다`);
  return 이름;
}

export async function 다운로드파일수(driver: AppDriver, 이름: string): Promise<number> {
  if (!(await 폰파일있나(driver, 다운로드폴더, 이름))) return 0;
  const 점 = 이름.lastIndexOf('.');
  const [앞, 뒤] = 점 < 0 ? [이름, ''] : [이름.slice(0, 점), 이름.slice(점)];
  let 수 = 1;
  while (수 < 100 && ((await 폰파일있나(driver, 다운로드폴더, `${앞} (${String(수)})${뒤}`)) || (await 폰파일있나(driver, 다운로드폴더, `${앞}-${String(수)}${뒤}`)))) 수 += 1;
  return 수;
}
