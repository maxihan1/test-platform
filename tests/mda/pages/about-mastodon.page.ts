import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 스크롤해서찾기 } from '@platform/kit/parts';

import { 설정줄누르기, 설정줄부제읽기, 설정줄켜졌나, 제목줄글자 } from '../helpers/system.helper.js';

export class 마스토돈소개화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/Mastodon에 대해';
  static readonly 앵커 = 제목줄글자('Mastodon에 대해');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 마스토돈소개화면.앵커, 시간);
  }

  async 항목누르기(제목: string): Promise<void> {
    await 설정줄누르기(this.driver, 제목);
  }

  async 캐시크기읽기(): Promise<string> {
    return 설정줄부제읽기(this.driver, '미디어 캐시 지우기');
  }

  async 캐시지우기켜졌나(): Promise<boolean> {
    return 설정줄켜졌나(this.driver, '미디어 캐시 지우기');
  }

  async 캐시지우기누르기(): Promise<void> {
    await 설정줄누르기(this.driver, '미디어 캐시 지우기');
  }

  async 버전줄읽기(): Promise<string> {
    const 줄 = await 스크롤해서찾기(this.driver, '안드로이드용 마스토돈', { 목록: 'list' });
    return 줄.getText();
  }

  async 버전줄누르기(): Promise<void> {
    const 줄 = await 스크롤해서찾기(this.driver, '안드로이드용 마스토돈', { 목록: 'list' });
    await 줄.click();
  }
}
