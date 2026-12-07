import type { Locator, Page } from '@playwright/test';

import { 작성상자 } from '../components/compose.component.js';
import { 내비게이션, 창, 펼침메뉴 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';
import type { 첨부파일 } from '../helpers/media-file.helper.js';

export interface 게시결과 {
  상태: number;
  id: string;
}

export class 작성화면 {
  static readonly 주소 = '/home';

  readonly 메뉴: 내비게이션;
  readonly 작성: 작성상자;
  readonly 영역: Locator;
  readonly 본문입력칸: Locator;
  readonly 경고입력칸: Locator;
  readonly 공개범위: Locator;
  readonly 언어: Locator;
  readonly 미디어추가: Locator;
  readonly 설문추가: Locator;
  readonly 설문제거: Locator;
  readonly 열람주의추가: Locator;
  readonly 열람주의제거: Locator;
  readonly 게시: Locator;
  readonly 답장제출: Locator;
  readonly 수정제출: Locator;
  readonly 취소: Locator;
  readonly 남은글자수: Locator;
  readonly 첨부수정들: Locator;
  readonly 처리중: Locator;
  readonly 인용취소: Locator;
  readonly 자동완성항목들: Locator;
  readonly 첫옵션: Locator;
  readonly 둘째옵션: Locator;
  readonly 투표기간: Locator;
  readonly 투표형식: Locator;
  readonly 예약게시: Locator;
  readonly 임시저장목록: Locator;
  readonly 뜬창: 창;
  readonly 메뉴목록: 펼침메뉴;
  readonly 알림띠: Locator;
  readonly 열기링크: Locator;
  readonly 홈영역: Locator;
  readonly 홈글들: 글목록;
  readonly 언어목록: Locator;
  readonly 언어검색칸: Locator;
  readonly 공개범위선택: Locator;
  readonly 인용정책선택: Locator;
  readonly 공개범위창제목: Locator;
  readonly 대체텍스트칸: Locator;
  readonly 다시표시안함: Locator;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.작성 = new 작성상자(page);
    this.영역 = page.getByRole('region', { name: '새 게시물' });
    this.본문입력칸 = this.영역.getByRole('textbox', { name: '지금 무슨 생각을 하고 있나요?' });
    this.경고입력칸 = this.영역.getByRole('textbox', { name: '내용 경고 (선택사항)' });
    this.공개범위 = this.작성.공개범위;
    this.언어 = this.작성.언어;
    this.미디어추가 = this.영역.getByRole('button', { name: '이미지, 영상, 오디오 파일 추가' });
    this.설문추가 = this.영역.getByRole('button', { name: '설문 추가', exact: true });
    this.설문제거 = this.영역.getByRole('button', { name: '설문 제거', exact: true });
    this.열람주의추가 = this.영역.getByRole('button', { name: '열람 주의 문구 추가', exact: true });
    this.열람주의제거 = this.영역.getByRole('button', { name: '열람주의 제거', exact: true });
    this.게시 = this.영역.getByRole('button', { name: '게시', exact: true });
    this.답장제출 = this.영역.getByRole('button', { name: '답장', exact: true });
    this.수정제출 = this.영역.getByRole('button', { name: '수정', exact: true }).last();
    this.취소 = this.영역.getByRole('button', { name: '취소', exact: true });
    this.남은글자수 = this.작성.남은글자수;
    this.첨부수정들 = this.영역.getByRole('button', { name: '수정', exact: true });
    this.처리중 = this.영역.getByText('처리 중…').first();
    this.인용취소 = this.영역.getByRole('button', { name: '인용 취소' });
    this.자동완성항목들 = this.영역.getByRole('button', { name: /@qa_user/ });
    this.첫옵션 = this.영역.getByRole('textbox', { name: '1번째 옵션' });
    this.둘째옵션 = this.영역.getByRole('textbox', { name: '2번째 옵션' });
    this.투표기간 = this.영역.getByRole('combobox', { name: '투표 기간' });
    this.투표형식 = this.영역.getByRole('combobox', { name: '형식' });
    this.예약게시 = this.영역.getByRole('button', { name: /예약/ });
    this.임시저장목록 = this.영역.getByText(/임시 저장/).first();
    this.뜬창 = new 창(page);
    this.메뉴목록 = new 펼침메뉴(page);
    this.알림띠 = page.getByRole('status').first();
    this.열기링크 = page.getByRole('status').getByText('열기', { exact: true }).first();
    this.홈영역 = page.getByRole('region', { name: '홈' });
    this.홈글들 = new 글목록(page, this.홈영역);
    this.언어목록 = page.getByRole('listbox').filter({ has: page.getByRole('option', { name: /\(Afar\)/ }) });
    this.언어검색칸 = page.getByPlaceholder('언어 검색…');
    this.공개범위선택 = this.뜬창.상자.getByRole('button', { name: /^공개 범위/ });
    this.인용정책선택 = this.뜬창.상자.getByRole('button', { name: /^인용할 수 있는 사람/ });
    this.공개범위창제목 = this.뜬창.상자.getByRole('heading', { name: '공개범위와 반응' });
    this.대체텍스트칸 = this.뜬창.상자.getByRole('textbox', { name: '시각 장애가 있는 사람들을 위한 설명을 작성하세요…' });
    this.다시표시안함 = this.뜬창.상자.getByRole('checkbox', { name: '이 메시지를 다시 표시하지 않음' });
  }

  문구(글: string): Locator {
    return this.영역.getByText(글).first();
  }

  창문구(글: string): Locator {
    return this.뜬창.상자.getByText(글).first();
  }

  창제목(글: string): Locator {
    return this.page.getByRole('dialog').getByRole('heading', { name: 글 }).first();
  }

  알림(글: string): Locator {
    return this.page.getByRole('status').getByText(글).first();
  }

  선택지(이름: string): Locator {
    return this.page.getByRole('option', { name: new RegExp(`^${이름}( |$)`) }).first();
  }

  공개범위선택지(이름: string): Locator {
    return this.page.getByRole('listbox').getByRole('option', { name: new RegExp(`^${이름}( |$)`) }).first();
  }

  화면문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  홈문구(글: string): Locator {
    return this.홈영역.getByText(글).first();
  }

  홈글카드문구(글자: string, 문구: string): Locator {
    return this.홈글들.모두.filter({ hasText: 글자 }).getByText(문구).first();
  }

  인용글(글: string): Locator {
    return this.영역.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(작성화면.주소);
    await this.메뉴.그려질때까지();
    await this.본문입력칸.waitFor();
  }

  async 그려질때까지(): Promise<void> {
    await this.본문입력칸.waitFor();
  }

  async 쓰기(글: string): Promise<void> {
    await this.본문입력칸.fill(글);
  }

  async 한글자씩쓰기(글: string): Promise<void> {
    await this.본문입력칸.click();
    await this.본문입력칸.pressSequentially(글, { delay: 5 });
  }

  async 경고쓰기(글: string): Promise<void> {
    await this.경고입력칸.fill(글);
  }

  async 단축키(키: string): Promise<void> {
    await this.page.keyboard.press(키);
  }

  async 입력칸에서키(키: string): Promise<void> {
    await this.본문입력칸.press(키);
  }

  async 입력칸초점인가(): Promise<boolean> {
    return this.본문입력칸.evaluate((칸) => 칸 === document.activeElement);
  }

  async 글자수넘침인가(): Promise<boolean> {
    return this.남은글자수.evaluate((칸) => {
      const 색 = getComputedStyle(칸).color.match(/\d+/g)?.map(Number) ?? [0, 0, 0];
      return (색[0] ?? 0) > 150 && (색[0] ?? 0) > (색[1] ?? 0) * 1.5;
    });
  }

  async 공개범위창열기(): Promise<void> {
    await this.공개범위.click();
    await this.공개범위창제목.waitFor();
  }

  async 공개범위고르기(이름: string): Promise<void> {
    await this.공개범위선택.click();
    await this.공개범위선택지(이름).click();
    await this.page.getByRole('listbox').waitFor({ state: 'detached' });
  }

  async 인용정책열기(): Promise<void> {
    await this.인용정책선택.click();
    await this.page.getByRole('listbox').waitFor();
  }

  async 공개범위저장(): Promise<void> {
    await this.뜬창.버튼('저장').click();
    await this.공개범위창제목.waitFor({ state: 'detached' });
  }

  async 공개범위바꾸기(이름: string): Promise<void> {
    await this.공개범위창열기();
    await this.공개범위고르기(이름);
    await this.공개범위저장();
  }

  async 잠긴공개범위누르기(): Promise<void> {
    await this.공개범위.click({ force: true });
  }

  async 언어목록열기(): Promise<void> {
    await this.언어.click();
    await this.언어목록.waitFor();
  }

  async 열람주의켜기(): Promise<void> {
    await this.열람주의추가.click();
    await this.경고입력칸.waitFor();
  }

  async 설문켜기(): Promise<void> {
    await this.설문추가.click();
    await this.첫옵션.waitFor();
  }

  async 설문누르기(): Promise<void> {
    await this.설문추가.click();
  }

  async 설문억지로누르기(): Promise<void> {
    await this.설문추가.click({ force: true });
  }

  async 초점빼기(): Promise<void> {
    await this.page.evaluate(() => {
      const 지금 = document.activeElement;
      if (지금 instanceof HTMLElement) 지금.blur();
    });
  }

  async 공개범위누르기(): Promise<void> {
    await this.공개범위.click();
  }

  async 언어누르기(): Promise<void> {
    await this.언어.click();
  }

  async 열람주의누르기(): Promise<void> {
    await this.열람주의추가.click();
  }

  async 공개범위목록열기(): Promise<void> {
    await this.공개범위선택.click();
    await this.page.getByRole('listbox').waitFor();
  }

  async 목록닫기(): Promise<void> {
    await this.공개범위선택.click();
    await this.page.getByRole('listbox').waitFor({ state: 'detached' });
  }

  async 고른값(상자: Locator): Promise<string> {
    return 상자.evaluate((칸) => (칸 instanceof HTMLSelectElement ? (칸.selectedOptions[0]?.textContent ?? '') : ''));
  }

  언어버튼(이름: string): Locator {
    return this.영역.getByRole('button', { name: 이름, exact: true });
  }

  async 본문값기다리기(): Promise<string> {
    await this.본문입력칸.evaluate(
      (칸) =>
        new Promise<void>((끝, 실패) => {
          const 시작 = Date.now();
          const 보기 = (): void => {
            if (칸 instanceof HTMLTextAreaElement && 칸.value.trim() !== '') 끝();
            else if (Date.now() - 시작 > 10_000) 실패(new Error('본문 입력칸이 10초 안에 채워지지 않았다'));
            else requestAnimationFrame(보기);
          };
          보기();
        }),
    );
    return this.본문입력칸.inputValue();
  }

  async 남은글자수기다리기(값: string): Promise<void> {
    await this.남은글자수.filter({ hasText: new RegExp(`^${값}$`) }).waitFor();
  }

  async 공개범위표시기다리기(이름: string): Promise<void> {
    await this.공개범위.filter({ hasText: 이름 }).waitFor();
  }

  async 답장될때까지(): Promise<void> {
    await this.답장제출.waitFor();
  }

  async 수정될때까지(): Promise<void> {
    await this.수정제출.waitFor();
  }

  async 인용될때까지(): Promise<void> {
    await this.인용취소.waitFor();
  }

  async 알림글(): Promise<string> {
    const 띠 = this.page.getByRole('status', { includeHidden: true }).first();
    return ((await 띠.textContent({ timeout: 2_000 }).catch(() => '')) ?? '').trim();
  }

  async 첨부하고번호(파일: 첨부파일): Promise<string> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v2/media');
    await this.첨부하기([파일]);
    const 끝 = await 응답;
    return ((await 끝.json().catch(() => ({}))) as { id?: string }).id ?? '';
  }

  async 대체텍스트완료(): Promise<number> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'PUT' && /^\/api\/v1\/media\/\d+$/.test(new URL(r.url()).pathname));
    await this.뜬창.버튼('완료').click();
    return (await 응답).status();
  }

  async 대체텍스트길이(): Promise<number> {
    return this.대체텍스트칸.evaluate((칸) => (칸 instanceof HTMLTextAreaElement ? 칸.value.length : -1));
  }

  async 게시하고응답기다리기(한도: number): Promise<게시결과 | null> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/statuses', { timeout: 한도 }).catch(() => null);
    await this.게시.click();
    const 끝 = await 응답;
    if (!끝) return null;
    const 본문 = (await 끝.json().catch(() => ({}))) as { id?: string };
    return { 상태: 끝.status(), id: 본문.id ?? '' };
  }

  async 설문채우기(첫째: string, 둘째: string): Promise<void> {
    await this.첫옵션.fill(첫째);
    await this.둘째옵션.fill(둘째);
  }

  async 새로고침(): Promise<void> {
    await this.page.reload();
    await this.본문입력칸.waitFor();
  }

  async 뒤로가기(): Promise<void> {
    await this.page.goBack().catch(() => null);
  }

  async 알림뜰때까지(한도: number): Promise<boolean> {
    return this.알림띠.filter({ hasText: /\S/ }).waitFor({ timeout: 한도 }).then(
      () => true,
      () => false,
    );
  }

  async 다시표시안함체크(): Promise<void> {
    await this.다시표시안함.check();
  }

  async 창게시누르기(): Promise<void> {
    await this.뜬창.버튼(/게시|공유/).click();
  }

  async 다른주소로떠나기(경로: string): Promise<{ 떴다: boolean; 문구: string }> {
    let 떴다 = false;
    let 문구 = '';
    this.page.once('dialog', async (창) => {
      떴다 = true;
      문구 = 창.message();
      await 창.dismiss();
    });
    await this.page.goto(경로).catch(() => null);
    return { 떴다, 문구 };
  }

  async 본문값(): Promise<string> {
    return this.본문입력칸.inputValue();
  }

  async 경고값(): Promise<string> {
    return this.경고입력칸.inputValue();
  }

  async 첨부하기(파일들: 첨부파일[]): Promise<void> {
    const 고르기 = this.page.waitForEvent('filechooser');
    await this.미디어추가.click();
    await (await 고르기).setFiles(파일들);
  }

  async 첨부될때까지(개수: number): Promise<void> {
    await this.첨부수정들.nth(개수 - 1).waitFor({ timeout: 20_000 });
  }

  async 대체텍스트창열기(): Promise<void> {
    await this.첨부수정들.first().click();
    await this.대체텍스트칸.waitFor();
  }

  async 대체텍스트쓰기(글: string): Promise<void> {
    await this.대체텍스트칸.fill(글);
  }

  async 게시누르기(): Promise<void> {
    await this.게시.click();
  }

  async 게시억지로누르기(): Promise<void> {
    await this.게시.click({ force: true });
  }

  async 게시하고응답(): Promise<게시결과> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/statuses');
    await this.게시.click();
    const 끝 = await 응답;
    const 본문 = (await 끝.json().catch(() => ({}))) as { id?: string };
    return { 상태: 끝.status(), id: 본문.id ?? '' };
  }

  async 창버튼으로게시(이름: string): Promise<게시결과> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/statuses');
    await this.뜬창.버튼(이름).click();
    const 끝 = await 응답;
    const 본문 = (await 끝.json().catch(() => ({}))) as { id?: string };
    return { 상태: 끝.status(), id: 본문.id ?? '' };
  }

  async 단축키로게시(): Promise<게시결과> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/statuses');
    await this.본문입력칸.press('Control+Enter');
    const 끝 = await 응답;
    const 본문 = (await 끝.json().catch(() => ({}))) as { id?: string };
    return { 상태: 끝.status(), id: 본문.id ?? '' };
  }

  async 게시두번누르기(): Promise<void> {
    await this.게시.dblclick();
  }

  async 수정하고응답(): Promise<number> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'PUT' && /^\/api\/v1\/statuses\/\d+$/.test(new URL(r.url()).pathname));
    await this.수정제출.click();
    return (await 응답).status();
  }
}
