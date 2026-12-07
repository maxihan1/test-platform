import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 줄찾기 } from '@platform/kit/parts';

import { 설정줄스위치있나, 설정줄스위치켜졌나, 제목줄글자 } from '../helpers/system.helper.js';

export class 프라이버시설정화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/프라이버시와 노출 범위';
  static readonly 앵커 = 제목줄글자('프라이버시와 노출 범위');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프라이버시설정화면.앵커, 시간);
  }

  async 스위치있나(제목: string): Promise<boolean> {
    return 설정줄스위치있나(this.driver, 제목);
  }

  async 스위치켜졌나(제목: string): Promise<boolean> {
    return 설정줄스위치켜졌나(this.driver, 제목);
  }

  async 스위치누르기(제목: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 제목, { 목록: 'list' });
    await 줄.$('android=new UiSelector().className("android.widget.Switch")').click();
  }
}
