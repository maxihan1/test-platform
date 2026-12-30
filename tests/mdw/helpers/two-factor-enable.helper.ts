import type { Page } from '@playwright/test';

import { 이단계인증화면 } from '../pages/two-factor.page.js';
import { 이단계인증끄기, 일회용코드 } from './two-factor.helper.js';

async function 다음코드칸까지(): Promise<void> {
  const 지금칸 = Math.floor(Date.now() / 30_000);
  while (Math.floor((Date.now() - 1_500) / 30_000) <= 지금칸) {
    await new Promise((끝) => setTimeout(끝, 250));
  }
}

export async function 이단계인증활성화(창: Page, 암호: string | undefined): Promise<{ 비밀: string; 복구코드: string[] }> {
  if (!암호) throw new Error('2단계 인증을 켤 계정 암호가 비었다');
  const 화면 = new 이단계인증화면(창);
  await 화면.열기();
  await 화면.보안확인(암호);
  await 화면.설정.or(화면.비활성화).first().waitFor();
  if (await 화면.비활성화.isVisible()) await 이단계인증끄기(창, 암호);
  await 화면.설정누르기(암호);
  const 거절 = 화면.본문.getByText('코드가 올바르지 않습니다').first();
  for (let 번 = 1; ; 번 += 1) {
    const 비밀 = await 화면.비밀읽기();
    await 화면.활성화누르기(await 일회용코드(비밀, 번 === 1 ? 0 : 1));
    await 화면.복구코드들.first().or(거절).waitFor();
    if (await 화면.복구코드들.first().isVisible()) return { 비밀, 복구코드: (await 화면.복구코드들.allInnerTexts()).map((글) => 글.trim()) };
    if (번 >= 3) throw new Error('2단계 인증 코드가 세 번 다 거절됐다. 서버와 이 컴퓨터의 시각을 본다');
    if (번 === 2) await 다음코드칸까지();
  }
}
