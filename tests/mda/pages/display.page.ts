import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

import { 설정줄누르기, 설정줄부제읽기, 설정줄스위치있나, 설정줄스위치켜졌나, 제목줄글자 } from '../helpers/system.helper.js';

export class 디스플레이화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/디스플레이';
  static readonly 앵커 = 제목줄글자('디스플레이');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 디스플레이화면.앵커, 시간);
  }

  async 항목누르기(제목: string): Promise<void> {
    await 설정줄누르기(this.driver, 제목);
  }

  async 항목값읽기(제목: string): Promise<string> {
    return 설정줄부제읽기(this.driver, 제목);
  }

  async 스위치켜졌나(제목: string): Promise<boolean> {
    return 설정줄스위치켜졌나(this.driver, 제목);
  }

  async 스위치있나(제목: string): Promise<boolean> {
    return 설정줄스위치있나(this.driver, 제목);
  }
}
