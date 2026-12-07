import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

import { 앱id } from '../helpers/app.helper.js';
import { 설정줄누르기, 설정줄부제읽기, 설정줄켜졌나, 제목줄글자 } from '../helpers/system.helper.js';

export class 게시기본값화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/게시 기본값';
  static readonly 앵커 = 제목줄글자('게시 기본값');
  static readonly 안내 = 앱id('text');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 게시기본값화면.앵커, 시간);
  }

  async 안내읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 게시기본값화면.안내, 10_000))) return '';
    return this.driver.$(게시기본값화면.안내).getText();
  }

  async 항목누르기(제목: string): Promise<void> {
    await 설정줄누르기(this.driver, 제목);
  }

  async 항목값읽기(제목: string): Promise<string> {
    return 설정줄부제읽기(this.driver, 제목);
  }

  async 항목켜졌나(제목: string): Promise<boolean> {
    return 설정줄켜졌나(this.driver, 제목);
  }
}
