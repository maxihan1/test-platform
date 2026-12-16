import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 스크롤해서찾기 } from '@platform/kit/parts';

import { 목록안글자, 앱id } from '../helpers/app.helper.js';
import { 설정줄누르기, 설정줄부제읽기, 설정줄켜졌나 } from '../helpers/system.helper.js';
import { 서버소개화면 } from './about-server.page.js';
import { 게시기본값화면 } from './post-defaults.page.js';
import { 프라이버시설정화면 } from './privacy-settings.page.js';

export class 계정설정화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap';
  static readonly 앵커 = 목록안글자('계정 관리');
  static readonly 제목 = 앱id('real_title');
  static readonly 줄제목 = 앱id('title');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 계정설정화면.앵커, 시간);
  }

  async 제목읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 계정설정화면.제목, 10_000))) return '';
    return this.driver.$(계정설정화면.제목).getText();
  }

  async 줄글자들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 계정설정화면.줄제목, 10_000))) return [];
    return 글자들(this.driver, 계정설정화면.줄제목);
  }

  async 항목까지굴리기(제목: string): Promise<void> {
    await 스크롤해서찾기(this.driver, 제목, { 목록: 'list' });
  }

  async 항목누르기(제목: string): Promise<void> {
    await 설정줄누르기(this.driver, 제목);
  }

  async 항목부제읽기(제목: string): Promise<string> {
    return 설정줄부제읽기(this.driver, 제목);
  }

  async 항목켜졌나(제목: string): Promise<boolean> {
    return 설정줄켜졌나(this.driver, 제목);
  }

  async 게시기본값열기(시간 = 15_000): Promise<void> {
    await 설정줄누르기(this.driver, '게시 기본값');
    if (!(await new 게시기본값화면(this.driver).떴나(시간))) throw new Error(`[게시 기본값] 화면이 ${String(시간)}ms 안에 안 떴다`);
  }

  async 프라이버시열기(시간 = 15_000): Promise<void> {
    await 설정줄누르기(this.driver, '프라이버시와 노출 범위');
    if (!(await new 프라이버시설정화면(this.driver).떴나(시간))) throw new Error(`[프라이버시와 노출 범위] 화면이 ${String(시간)}ms 안에 안 떴다`);
  }

  async 서버소개열기(시간 = 15_000): Promise<void> {
    await 설정줄누르기(this.driver, '이 서버에 대해서');
    if (!(await new 서버소개화면(this.driver).떴나(시간))) throw new Error(`[이 서버에 대해서] 화면이 ${String(시간)}ms 안에 안 떴다`);
  }

  async 로그아웃누르기(): Promise<void> {
    await 설정줄누르기(this.driver, '로그아웃');
  }

  async 계정삭제누르기(): Promise<void> {
    await 설정줄누르기(this.driver, '계정 삭제');
  }
}
