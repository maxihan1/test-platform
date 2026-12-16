import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 스크롤해서찾기 } from '@platform/kit/parts';

import { 계정줄, 앱id } from '../helpers/app.helper.js';
import { 설정줄누르기, 제목줄글자 } from '../helpers/system.helper.js';
import { 마스토돈소개화면 } from './about-mastodon.page.js';
import { 계정설정화면 } from './account-settings.page.js';
import { 동작화면 } from './behavior.page.js';
import { 디스플레이화면 } from './display.page.js';
import { 시작화면 } from './start.page.js';

export class 설정화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/설정';
  static readonly 앵커 = 제목줄글자('설정');
  static readonly 홈설정버튼 = '~설정';
  static readonly 줄제목 = 앱id('title');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 설정화면.앵커, 시간);
  }

  async 홈에서열기(시간 = 15_000): Promise<void> {
    if (!(await 뜰때까지(this.driver, 설정화면.홈설정버튼, 시간))) throw new Error('[홈] 화면 설정 아이콘이 안 보인다');
    await this.driver.$(설정화면.홈설정버튼).click();
    if (!(await this.떴나(시간))) throw new Error(`설정 아이콘을 누른 뒤 ${String(시간)}ms 안에 [설정] 화면이 안 떴다`);
  }

  async 줄글자들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 설정화면.줄제목, 10_000))) return [];
    return 글자들(this.driver, 설정화면.줄제목);
  }

  async 굴려서줄글자읽기(글자: string): Promise<string> {
    const 줄 = await 스크롤해서찾기(this.driver, 글자, { 목록: 'list' });
    return 줄.getText();
  }

  async 항목누르기(제목: string): Promise<void> {
    await 설정줄누르기(this.driver, 제목);
  }

  async 계정줄누르기(아이디: string, 시간 = 15_000): Promise<void> {
    await 설정줄누르기(this.driver, 계정줄(아이디));
    if (!(await new 계정설정화면(this.driver).떴나(시간))) throw new Error(`계정 줄을 누른 뒤 ${String(시간)}ms 안에 [계정 설정] 화면이 안 떴다`);
  }

  async 계정추가읽기(): Promise<string> {
    return this.굴려서줄글자읽기('계정 추가');
  }

  async 계정추가누르기(): Promise<void> {
    const 줄 = await 스크롤해서찾기(this.driver, '계정 추가', { 목록: 'list' });
    await 줄.click();
  }

  async 시작화면떴나(시간 = 30_000): Promise<boolean> {
    return new 시작화면(this.driver).떴나(시간);
  }

  async 동작열기(시간 = 15_000): Promise<void> {
    await 설정줄누르기(this.driver, '동작');
    if (!(await new 동작화면(this.driver).떴나(시간))) throw new Error(`[동작] 화면이 ${String(시간)}ms 안에 안 떴다`);
  }

  async 동작열기다시누르며(횟수 = 3, 한번시간 = 10_000): Promise<void> {
    for (let i = 0; i < 횟수; i++) {
      await 설정줄누르기(this.driver, '동작');
      if (await new 동작화면(this.driver).떴나(한번시간)) return;
      if (!(await this.떴나(3_000))) break;
    }
    throw new Error(`[동작] 줄을 ${String(횟수)}번 눌러도 [동작] 화면이 안 떴다`);
  }

  async 디스플레이열기(시간 = 15_000): Promise<void> {
    await 설정줄누르기(this.driver, '디스플레이');
    if (!(await new 디스플레이화면(this.driver).떴나(시간))) throw new Error(`[디스플레이] 화면이 ${String(시간)}ms 안에 안 떴다`);
  }

  async 마스토돈소개열기(시간 = 15_000): Promise<void> {
    await 설정줄누르기(this.driver, 'Mastodon에 대해');
    if (!(await new 마스토돈소개화면(this.driver).떴나(시간))) throw new Error(`[Mastodon에 대해] 화면이 ${String(시간)}ms 안에 안 떴다`);
  }
}
