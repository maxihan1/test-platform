import type { Locator, Page, Request } from '@playwright/test';

import { 머리줄 } from '../components/header.component.js';
import { 입력창 } from '../components/modal.component.js';
import { 토스트 } from '../components/toast.component.js';

export class 점검화면 {
  static readonly 주소 = '/maintenance';

  readonly 머리: 머리줄;
  readonly 창: 입력창;
  readonly 알림: 토스트;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 상태칩: Locator;
  readonly 상태줄: Locator;
  readonly 켜기스위치: Locator;
  readonly 안내칸: Locator;
  readonly 시작칸: Locator;
  readonly 끝칸: Locator;
  readonly 허용계정칸: Locator;
  readonly 안내글: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.머리 = new 머리줄(page);
    this.창 = new 입력창(page);
    this.알림 = new 토스트(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '점검', level: 1 });
    this.상태칩 = this.본문.getByText(/^(운영 중|점검 중|점검 예약)$/);
    this.상태줄 = this.본문.getByText(/^(마지막 변경 .+|아직 바꾼 적 없음)$/);
    this.켜기스위치 = this.본문.getByRole('checkbox', { name: '점검 켜기' });
    this.안내칸 = this.본문.getByLabel('게임에 보일 안내 (켤 때 1~300자)', { exact: true });
    this.시작칸 = this.본문.getByLabel('시작 (비우면 바로)', { exact: true });
    this.끝칸 = this.본문.getByLabel('끝 (비우면 끌 때까지)', { exact: true });
    this.허용계정칸 = this.본문.getByLabel('점검 중에도 들어올 게임 계정 번호 (쉼표로)', { exact: true });
    this.안내글 = this.본문.getByText('점검 중에는 비밀번호가 맞아도 로그인 응답이 503(MAINTENANCE)입니다. 이미 접속한 유저는 게임 서버가 처리합니다.', { exact: true });
    this.저장버튼 = this.본문.getByRole('button', { name: '저장', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(점검화면.주소);
    await this.그려질때까지();
  }

  async 그려질때까지(): Promise<void> {
    await this.저장버튼.waitFor();
    await this.상태칩.waitFor();
  }

  async 상태칩글(): Promise<string> {
    return (await this.상태칩.innerText()).trim();
  }

  async 상태칩바탕(): Promise<string> {
    return this.상태칩.evaluate((e) => getComputedStyle(e).backgroundColor);
  }

  async 상태줄글(): Promise<string> {
    return (await this.상태줄.innerText()).trim();
  }

  async 허용계정안내글(): Promise<string | null> {
    return this.허용계정칸.getAttribute('placeholder');
  }

  async 안내입력(글: string): Promise<void> {
    await this.안내칸.fill(글);
  }

  async 허용계정입력(글: string): Promise<void> {
    await this.허용계정칸.fill(글);
  }

  async 기간입력(시작: string, 끝: string): Promise<void> {
    await this.시작칸.fill(시작);
    await this.끝칸.fill(끝);
  }

  async 저장누르기(): Promise<void> {
    await this.저장버튼.click();
  }

  async 켜기체크후저장(): Promise<void> {
    await this.켜기스위치.check();
    await this.저장누르기();
    await this.창.창.waitFor();
  }

  async 켜기해제후저장(): Promise<void> {
    await this.켜기스위치.uncheck();
    await this.저장누르기();
    await this.창.창.waitFor();
  }

  async 창본문글(): Promise<string> {
    return (await this.창.본문.innerText()).trim();
  }

  async 창닫기(): Promise<void> {
    await this.창.버튼('닫기').click();
    await this.창.닫힐때까지();
  }

  async 켜기확정(): Promise<void> {
    await this.창.버튼('점검 켜기').click();
  }

  async 토스트뜨나(문구: string): Promise<boolean> {
    return this.알림.글(문구).first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
  }

  async 토스트사라질때까지(문구: string): Promise<void> {
    await this.알림.글(문구).first().waitFor({ state: 'detached', timeout: 10_000 });
  }

  async 저장될때까지(): Promise<void> {
    await this.알림.글('점검 설정을 저장했습니다').first().waitFor();
  }

  async 창이떠있나(): Promise<boolean> {
    return this.창.창.isVisible();
  }

  async 머리배지뜨나(): Promise<boolean> {
    return this.머리.점검배지.getByText('점검 중', { exact: true }).waitFor({ timeout: 10_000 }).then(() => true, () => false);
  }

  async 저장두번누르기(): Promise<void> {
    const 응답들: Promise<unknown>[] = [];
    const 듣기 = (r: Request): void => {
      if (r.method() === 'PUT' && r.url().endsWith('/api/ops/maintenance')) 응답들.push(r.response());
    };
    this.page.on('request', 듣기);
    try {
      await this.저장버튼.dblclick();
      await this.저장될때까지();
      await Promise.all(응답들);
    } finally {
      this.page.off('request', 듣기);
    }
  }

  async 저장하고바로새로고침(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'PUT' && r.url().endsWith('/api/ops/maintenance'));
    await this.저장누르기();
    await 응답;
    await this.page.reload();
    await this.그려질때까지();
  }

  async 저장하고뒤로가기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'PUT' && r.url().endsWith('/api/ops/maintenance'));
    await this.저장누르기();
    await 응답;
    await this.page.goBack();
  }
}
