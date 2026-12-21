// appFns.test.ts 가 쓰는 가짜 앱 화면 파일 — WebdriverIO 명령을 부른 화면 파일 함수 이름이 절차 기록에 남는 형태를 본다

import type { AppDriver } from '../../app.js';

export class 홈화면 {
  constructor(private readonly driver: AppDriver) {}

  static async 열기(driver: AppDriver): Promise<홈화면> {
    await driver.$('~홈').click();
    return new 홈화면(driver);
  }

  async 알림열기(): Promise<void> {
    await Promise.resolve();
    await this.driver.$('~알림').click();
  }

  async 제목읽기(): Promise<string> {
    const 제목 = await this.driver.$('~제목');
    return 제목.getText();
  }

  async 없는것누르기(): Promise<void> {
    await this.driver.$('~없음').click();
  }

  async 팝업있으면닫기(): Promise<void> {
    const 팝업 = this.driver.$('~없음');
    if (await 팝업.isExisting()) await 팝업.click();
  }

  async 가려진것삼키고닫기(): Promise<void> {
    await this.driver.$('~가려진').click().catch(() => undefined);
    await this.driver.$('~닫기').click();
  }

  async 늦게뜬것누르기(): Promise<void> {
    await this.driver.$('~늦게').click();
  }

  async 목록에서눌러보기(): Promise<void> {
    await this.가려진항목눌러보기();
    await this.driver.$('~닫기').click();
  }

  async 가려진항목눌러보기(): Promise<void> {
    await this.driver.$('~목록').$('~가려진').click().catch(() => undefined);
  }

  async 손짓으로눌러보기(): Promise<void> {
    const 버튼 = await this.driver.$('~가려진');
    await this.driver.execute('mobile: clickGesture', { elementId: 버튼.elementId }).catch(() => undefined);
  }

  async 사라진것눌러보기(): Promise<void> {
    await this.driver.$('~사라진').click().catch(() => undefined);
  }

  async 열릴때까지(): Promise<void> {
    await this.driver.waitUntil(async () => false, { timeout: 100, interval: 20, timeoutMsg: '홈 화면이 그려지지 않았다' });
  }

  async 없는것기다리기(): Promise<void> {
    await this.driver.$('~없음').waitForDisplayed({ timeout: 200 });
  }
}
