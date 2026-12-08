import type { Locator, Page, Request, Response } from '@playwright/test';

import { 머리줄 } from '../components/header.component.js';
import { 입력창 } from '../components/modal.component.js';
import { 쪽넘기기 } from '../components/pager.component.js';
import { 토스트 } from '../components/toast.component.js';

const 목록주소 = '/api/ops/users';
const 상세주소 = /^\/api\/ops\/users\/\d+$/;

export class 유저화면 {
  static readonly 주소 = '/users';

  readonly 머리: 머리줄;
  readonly 알림: 토스트;
  readonly 창: 입력창;
  readonly 쪽: 쪽넘기기;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 검색칸: Locator;
  readonly 총인원: Locator;
  readonly 유저표: Locator;
  readonly 유저열이름들: Locator;
  readonly 유저줄들: Locator;
  readonly 빈문구: Locator;
  readonly 찾을수없음: Locator;
  readonly 상세제목: Locator;
  readonly 상세닫기: Locator;
  readonly 캐릭터제목: Locator;
  readonly 캐릭터표: Locator;
  readonly 캐릭터열이름들: Locator;
  readonly 캐릭터줄들: Locator;
  readonly 캐릭터없음: Locator;
  readonly 지급링크: Locator;
  readonly 제재제목: Locator;
  readonly 제재표: Locator;
  readonly 제재열이름들: Locator;
  readonly 제재줄들: Locator;
  readonly 제재없음: Locator;
  readonly 기간칸: Locator;
  readonly 기간선택지들: Locator;
  readonly 사유칸: Locator;
  readonly 해제사유칸: Locator;
  readonly 확인창: Locator;

  constructor(private readonly page: Page) {
    this.머리 = new 머리줄(page);
    this.알림 = new 토스트(page);
    this.창 = new 입력창(page);
    this.쪽 = new 쪽넘기기(page);
    this.본문 = page.getByRole('main');
    this.제목 = page.getByRole('heading', { name: '유저 · 제재', level: 1 });
    this.검색칸 = page.getByRole('searchbox', { name: '검색' });
    this.총인원 = page.getByText(/^총 [\d,]+명$/);
    this.유저표 = this.본문.getByRole('table').filter({ has: page.getByRole('columnheader', { name: '아이디', exact: true }) });
    this.유저열이름들 = this.유저표.getByRole('columnheader');
    this.유저줄들 = this.유저표.getByRole('row').filter({ has: page.getByRole('cell') });
    this.빈문구 = this.본문.getByText('조건에 맞는 유저가 없습니다', { exact: true });
    this.찾을수없음 = this.본문.getByText('유저를 찾을 수 없습니다', { exact: true });
    this.상세제목 = this.본문.getByRole('heading', { level: 2 });
    this.상세닫기 = this.본문.getByRole('button', { name: '닫기', exact: true });
    this.캐릭터제목 = this.본문.getByRole('heading', { level: 3, name: /^캐릭터 \d+$/ });
    this.캐릭터표 = this.본문.getByRole('table').filter({ has: page.getByRole('columnheader', { name: '종족', exact: true }) });
    this.캐릭터열이름들 = this.캐릭터표.getByRole('columnheader');
    this.캐릭터줄들 = this.캐릭터표.getByRole('row').filter({ has: page.getByRole('cell') });
    this.캐릭터없음 = this.본문.getByText('캐릭터가 없습니다', { exact: true });
    this.지급링크 = this.캐릭터표.getByRole('link', { name: '지급', exact: true }).first();
    this.제재제목 = this.본문.getByRole('heading', { level: 3, name: /^제재 이력 \d+$/ });
    this.제재표 = this.본문.getByRole('table').filter({ has: page.getByRole('columnheader', { name: '처리', exact: true }) });
    this.제재열이름들 = this.제재표.getByRole('columnheader');
    this.제재줄들 = this.제재표.getByRole('row').filter({ has: page.getByRole('cell') });
    this.제재없음 = this.본문.getByText('제재 이력이 없습니다', { exact: true });
    this.기간칸 = page.getByRole('dialog').getByRole('combobox', { name: '기간', exact: true });
    this.기간선택지들 = this.기간칸.getByRole('option');
    this.사유칸 = page.getByRole('dialog').getByRole('textbox', { name: /^사유 \(1~200자/ });
    this.해제사유칸 = page.getByRole('dialog').getByRole('textbox', { name: /^해제 사유/ });
    this.확인창 = page.getByRole('dialog', { name: '확인', exact: true });
  }

  줄(아이디: string): Locator {
    return this.유저줄들.filter({ has: this.page.getByRole('button', { name: 아이디, exact: true }) });
  }

  아이디버튼(아이디: string): Locator {
    return this.유저표.getByRole('button', { name: 아이디, exact: true });
  }

  줄버튼(아이디: string, 이름: string): Locator {
    return this.줄(아이디).getByRole('button', { name: 이름, exact: true });
  }

  첫줄버튼(이름: string): Locator {
    return this.유저줄들.getByRole('button', { name: 이름, exact: true }).first();
  }

  제재창(제목: string): Locator {
    return this.page.getByRole('dialog', { name: 제목, exact: true });
  }

  창안내(글: string): Locator {
    return this.page.getByRole('dialog').getByText(글, { exact: true });
  }

  확인창글(글: string): Locator {
    return this.확인창.getByText(글);
  }

  이력줄(사유: string): Locator {
    return this.제재줄들.filter({ hasText: 사유 });
  }

  이력해제버튼(사유: string): Locator {
    return this.이력줄(사유).getByRole('button', { name: '해제', exact: true });
  }

  상세머리글(글: string): Locator {
    return this.상세제목.getByText(글, { exact: true });
  }

  지급칩(캐릭터이름: string): Locator {
    return this.page.getByRole('button', { name: `${캐릭터이름} 빼기`, exact: true });
  }

  private 총인원글(수: number): Locator {
    return this.page.getByText(`총 ${수.toLocaleString('ko-KR')}명`, { exact: true });
  }

  private 목록응답(): Promise<Response> {
    return this.page.waitForResponse((r) => r.request().method() === 'GET' && new URL(r.url()).pathname === 목록주소);
  }

  private 상세응답(): Promise<Response> {
    return this.page.waitForResponse((r) => r.request().method() === 'GET' && 상세주소.test(new URL(r.url()).pathname));
  }

  private async 두프레임(): Promise<void> {
    await this.page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝()))));
  }

  private async 목록그려질때까지(응답: Response): Promise<void> {
    const 몸 = (await 응답.json()) as { total: number };
    await this.총인원글(몸.total).waitFor();
    await this.두프레임();
  }

  async 열기(조건: { q?: string; id?: number } = {}): Promise<void> {
    const 묻기 = new URLSearchParams();
    if (조건.q !== undefined) 묻기.set('q', 조건.q);
    if (조건.id !== undefined) 묻기.set('id', String(조건.id));
    const 목록 = this.목록응답();
    const 상세 = 조건.id === undefined ? undefined : this.상세응답();
    await this.page.goto(묻기.size > 0 ? `${유저화면.주소}?${묻기.toString()}` : 유저화면.주소);
    if (상세 === undefined) {
      await this.목록그려질때까지(await 목록);
      return;
    }
    await 목록;
    await 상세;
    await this.상세제목.or(this.찾을수없음).waitFor();
    await this.두프레임();
  }

  async 다시불러오기(): Promise<void> {
    const 목록 = this.목록응답();
    const 상세있음 = new URL(this.page.url()).searchParams.has('id');
    const 상세 = 상세있음 ? this.상세응답() : undefined;
    await this.page.reload();
    await this.목록그려질때까지(await 목록);
    if (상세 !== undefined) {
      await 상세;
      await this.두프레임();
    }
  }

  async 뒤로가기(): Promise<void> {
    await this.page.goBack();
  }

  주소글(): string {
    const 주소 = new URL(this.page.url());
    return `${주소.pathname}${주소.search}`;
  }

  주소값(이름: string): string | null {
    return new URL(this.page.url()).searchParams.get(이름);
  }

  async 검색(글: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => {
      const 주소 = new URL(r.url());
      return r.request().method() === 'GET' && 주소.pathname === 목록주소 && 주소.searchParams.get('q') === 글.trim();
    });
    await this.검색칸.fill(글);
    await this.목록그려질때까지(await 응답);
  }

  async 다음누르기(): Promise<void> {
    const 응답 = this.목록응답();
    await this.쪽.다음.click();
    await 응답;
    await this.두프레임();
  }

  async 이전누르기(): Promise<void> {
    const 응답 = this.목록응답();
    await this.쪽.이전.click();
    await 응답;
    await this.두프레임();
  }

  async 끝쪽까지가기(): Promise<void> {
    const 끝 = Number((await this.쪽.쪽표시.innerText()).split('/')[1]?.trim() ?? '1');
    for (let 쪽 = 1; 쪽 < 끝; 쪽 += 1) await this.다음누르기();
  }

  async 보일때까지넘기기(대상: Locator): Promise<void> {
    const 끝 = Number((await this.쪽.쪽표시.innerText()).split('/')[1]?.trim() ?? '1');
    for (let 쪽 = 1; 쪽 < 끝 && !(await 대상.isVisible()); 쪽 += 1) await this.다음누르기();
  }

  async 상세누르기(대상: Locator): Promise<void> {
    const 응답 = this.상세응답();
    await 대상.click();
    await 응답;
    await this.두프레임();
  }

  async 상세닫기누르기(): Promise<void> {
    await this.상세닫기.click();
    await this.두프레임();
  }

  async 창열기(대상: Locator, 제목: string): Promise<void> {
    await 대상.click();
    await this.제재창(제목).waitFor();
  }

  async 기간고르기(이름: string): Promise<void> {
    await this.기간칸.selectOption({ label: 이름 });
  }

  async 기간칸진입(): Promise<void> {
    await this.기간칸.focus();
  }

  async 사유넣기(글: string): Promise<void> {
    await this.사유칸.fill(글);
  }

  async 해제사유넣기(글: string): Promise<void> {
    await this.해제사유칸.fill(글);
  }

  async 창버튼누르기(이름: string): Promise<void> {
    const 보냄 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname.startsWith('/api/ops/'));
    await this.창.버튼(이름).click();
    await 보냄;
  }

  async 창버튼두번누르기(이름: string): Promise<void> {
    const 보낸것: Promise<unknown>[] = [];
    const 듣기 = (요청: Request): void => {
      if (요청.method() === 'POST' && new URL(요청.url()).pathname.startsWith('/api/ops/')) 보낸것.push(요청.response());
    };
    this.page.on('request', 듣기);
    const 목록 = this.목록응답();
    try {
      await this.창.버튼(이름).dblclick();
      await 목록;
      await this.두프레임();
      await Promise.all(보낸것);
    } finally {
      this.page.off('request', 듣기);
    }
  }

  async 확인창버튼누르기(이름: string): Promise<void> {
    await this.창.버튼(이름).click();
  }

  async 창닫기(): Promise<void> {
    await this.창.버튼('닫기').click();
    await this.창.닫힐때까지();
  }

  async 해제버튼누르고다시그려질때까지(대상: Locator): Promise<void> {
    const 목록 = this.목록응답();
    await 대상.click();
    await 목록.then(
      () => this.두프레임(),
      () => undefined,
    );
  }

  async 누르기(대상: Locator): Promise<void> {
    await 대상.click();
  }

  async 창버튼누르고다시그려질때까지(이름: string): Promise<void> {
    const 상세열림 = await this.상세제목.isVisible();
    const 보냄 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname.startsWith('/api/ops/'));
    const 목록 = this.목록응답();
    const 상세 = 상세열림 ? this.상세응답() : undefined;
    await this.창.버튼(이름).click();
    await 보냄;
    await 목록;
    if (상세 !== undefined) await 상세;
    await this.두프레임();
  }

  async 창닫고다시그려질때까지(): Promise<void> {
    const 상세열림 = await this.상세제목.isVisible();
    const 목록 = this.목록응답();
    const 상세 = 상세열림 ? this.상세응답() : undefined;
    await this.창.버튼('닫기').click();
    await 목록;
    if (상세 !== undefined) await 상세;
    await this.창.닫힐때까지();
    await this.두프레임();
  }

  async 상세아이디(): Promise<string> {
    if (!(await this.상세제목.isVisible())) return '';
    return (await this.상세제목.innerText()).trim().split(/\s+/)[0] ?? '';
  }

  async 상세상태칩글(): Promise<string> {
    if (!(await this.상세제목.isVisible())) return '';
    return this.상세제목.evaluate((제목) => (제목.nextElementSibling?.textContent ?? '').trim());
  }

  async 고른기간글(): Promise<string> {
    return this.기간칸.evaluate((칸) => ((칸 as HTMLSelectElement).selectedOptions[0]?.textContent ?? '').trim());
  }

  캐릭터지급링크(이름: string): Locator {
    return this.캐릭터줄들.filter({ has: this.page.getByRole('cell', { name: 이름, exact: true }) }).getByRole('link', { name: '지급', exact: true });
  }

  적용중이력줄(사유: string): Locator {
    return this.이력줄(사유).filter({ has: this.page.getByText('적용 중', { exact: true }) });
  }

  async 보일때까지(대상: Locator): Promise<boolean> {
    return 대상.waitFor({ timeout: 10_000 }).then(
      () => true,
      () => false,
    );
  }

  async 사라질때까지(대상: Locator): Promise<boolean> {
    return 대상.waitFor({ state: 'hidden', timeout: 10_000 }).then(
      () => true,
      () => false,
    );
  }

  private async 열글(표열: Locator, 줄: Locator, 열: string): Promise<string> {
    const 열들 = (await 표열.allInnerTexts()).map((글) => 글.trim());
    const 자리 = 열들.indexOf(열);
    if (자리 < 0) throw new Error(`열 ${열} 이 없다 — ${열들.join(', ')}`);
    return ((await 줄.getByRole('cell').allInnerTexts())[자리] ?? '').trim();
  }

  async 유저칸글(아이디: string, 열: string): Promise<string> {
    return this.열글(this.유저열이름들, this.줄(아이디), 열);
  }

  async 유저열글들(열: string): Promise<string[]> {
    const 글들: string[] = [];
    for (const 줄 of await this.유저줄들.all()) 글들.push(await this.열글(this.유저열이름들, 줄, 열));
    return 글들;
  }

  async 캐릭터칸글(이름: string, 열: string): Promise<string> {
    return this.열글(this.캐릭터열이름들, this.캐릭터줄들.filter({ has: this.page.getByRole('cell', { name: 이름, exact: true }) }), 열);
  }

  async 이력칸글(사유: string, 열: string): Promise<string> {
    return this.열글(this.제재열이름들, this.이력줄(사유), 열);
  }

  async 첫이력칸글(열: string): Promise<string> {
    return this.열글(this.제재열이름들, this.제재줄들.first(), 열);
  }

  async 열이름글(표열: Locator): Promise<string> {
    return (await 표열.allInnerTexts())
      .map((글) => 글.trim())
      .filter((글) => 글 !== '')
      .join(', ');
  }

  async 본문글(): Promise<string> {
    return (await this.본문.innerText()).trim();
  }

  async 시각글(밀리초: number): Promise<string> {
    return this.page.evaluate((t) => {
      const d = new Date(t);
      const 두 = (n: number): string => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${두(d.getMonth() + 1)}-${두(d.getDate())} ${두(d.getHours())}:${두(d.getMinutes())}`;
    }, 밀리초);
  }
}
