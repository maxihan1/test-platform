import { 글자들, 끌어놓기, 될때까지, 뜰때까지, 보이나, 사라질때까지, 요소안에서밀기, 줄찾기 } from '@platform/kit/parts';

const 꾸러미 = 'com.google.android.calculator';
const 아이디 = (이름: string): string => `id=${꾸러미}:id/${이름}`;

const 키주소: Record<string, string> = {
  '0': '~0',
  '1': '~1',
  '2': '~2',
  '3': '~3',
  '4': '~4',
  '5': '~5',
  '6': '~6',
  '7': '~7',
  '8': '~8',
  '9': '~9',
  '+': '~더하기',
  '−': '~빼기',
  '×': '~곱하기',
  '÷': '~나누기',
  '.': '~소수점',
  '%': '~퍼센트',
  '(': '~소괄호 열기 또는 닫기',
  ')': '~소괄호 열기 또는 닫기',
  '=': '~등호',
  '√': '~제곱근',
  '^': '~거듭제곱',
  '!': '~팩토리얼',
  'e': '~오일러의 수',
};

const 과학용키 = [
  '~제곱근',
  '~원주율(파이)',
  '~거듭제곱',
  '~팩토리얼',
  아이디('toggle_mode'),
  '~사인',
  '~코사인',
  '~탄젠트',
  아이디('toggle_inv'),
  '~오일러의 수',
  '~자연 로그',
  '~로그',
];

export class 계산기화면 {
  static readonly 주소 = 'app:com.android.calculator2.Calculator/결과 없음';
  static readonly 꾸러미 = 꾸러미;

  readonly 수식칸 = 아이디('formula');
  readonly 미리보기칸 = 아이디('result_preview');
  readonly 결과칸 = 아이디('result_final');
  readonly 기록줄 = 아이디('history_layout');
  readonly 기록결과 = 아이디('history_result');
  readonly 기록식 = 아이디('history_formula');
  readonly 날짜머리 = 아이디('history_date');
  readonly 현재수식머리 = 아이디('current_expression_header');
  readonly 빈기록글칸 = `android=new UiSelector().resourceId("${꾸러미}:id/empty_history_view").childSelector(new UiSelector().className("android.widget.TextView").instance(0))`;
  readonly 기록손잡이 = 아이디('drag_handle_view_for_history');
  readonly 기록접힘버튼 = 아이디('history_toggle_button');
  readonly 기록펼침버튼 = 아이디('history_toggle_button_filled');
  readonly 추가옵션버튼 = '~추가 옵션';
  readonly 과학용표시버튼 = '~과학용 버튼 표시';
  readonly 과학용숨기기버튼 = '~과학용 버튼 숨기기';
  readonly 표준패드 = 아이디('standard_pad');
  readonly 계산화면 = 아이디('display');
  readonly 각도버튼 = 아이디('toggle_mode');
  readonly 모두지우기키 = '~모두 지우기';
  readonly 등호키 = '~등호';
  readonly 삭제키 = '~삭제';

  constructor(private readonly driver: WebdriverIO.Browser) {}

  async 떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, this.등호키, 시간);
  }

  async 열기(): Promise<void> {
    await this.driver.activateApp(꾸러미);
    if (!(await this.떴나(15_000))) throw new Error('계산기 화면이 15초 안에 뜨지 않았다');
  }

  async 앞에있나(): Promise<boolean> {
    return (await this.driver.queryAppState(꾸러미)) === 4;
  }

  async 뒤로가기(): Promise<void> {
    await this.driver.back();
  }

  async 지금앱(): Promise<string> {
    return this.driver.getCurrentPackage();
  }

  async 누르기(주소: string): Promise<void> {
    if (!(await 뜰때까지(this.driver, 주소, 10_000))) throw new Error(`${주소} 가 10초 안에 보이지 않았다`);
    await this.driver.$(주소).click();
  }

  private async 지금글(): Promise<string> {
    if (await 보이나(this.driver, this.수식칸)) return (await this.수식()) ?? '';
    return (await this.글하나(this.결과칸)) ?? '';
  }

  async 키만누르기(글자: string): Promise<void> {
    const 주소 = 키주소[글자];
    if (주소 === undefined) throw new Error(`키만누르기: 키패드에 없는 글자다 — ${글자}`);
    await this.누르기(주소);
  }

  async 식입력(식: string): Promise<void> {
    for (const 글자 of Array.from(식)) {
      const 이전 = await this.지금글();
      await this.키만누르기(글자);
      const 바뀜 = await 될때까지(this.driver, async () => (await this.지금글()) !== 이전, 5_000);
      if (!바뀜) throw new Error(`식입력: ${글자} 키를 눌러도 5초 안에 수식 칸이 바뀌지 않았다(지금 "${이전}")`);
    }
  }

  async 함수키(이름: '사인' | '로그' | '자연 로그'): Promise<void> {
    await this.누르기(`~${이름}`);
  }

  async 모두지우기(): Promise<void> {
    await this.누르기(this.모두지우기키);
    if (!(await 될때까지(this.driver, () => this.수식비었나(), 10_000))) throw new Error('모두지우기: 10초 안에 수식 칸이 비지 않았다');
  }

  async 식맞추기(식: string): Promise<void> {
    await this.모두지우기();
    if (식 !== '') await this.식입력(식);
  }

  async 등호(): Promise<void> {
    await this.누르기(this.등호키);
  }

  async 계산해두기(식: string): Promise<void> {
    await this.식맞추기(식);
    await this.등호();
    if (!(await 뜰때까지(this.driver, this.결과칸, 10_000))) throw new Error(`계산해두기: ${식} 을 등호로 계산한 결과가 10초 안에 뜨지 않았다`);
  }

  async 한글자지우기(): Promise<void> {
    await this.누르기(this.삭제키);
  }

  private async 글하나(주소: string): Promise<string | null> {
    const 글 = await 글자들(this.driver, 주소);
    return 글.length === 0 ? null : (글[글.length - 1] ?? null);
  }

  async 수식(): Promise<string | null> {
    return this.글하나(this.수식칸);
  }

  async 수식비었나(): Promise<boolean> {
    if (!(await 보이나(this.driver, this.수식칸))) return false;
    const 글 = await this.수식();
    return 글 === null || 글 === '' || 글 === '수식 없음';
  }

  async 수식비워질때까지(): Promise<boolean> {
    return 될때까지(this.driver, () => this.수식비었나(), 10_000);
  }

  async 미리보기(): Promise<string | null> {
    if (!(await 뜰때까지(this.driver, this.미리보기칸, 5_000))) return null;
    const 칸 = this.driver.$(this.미리보기칸);
    const 글 = await 칸.getText();
    if (글 !== '') return 글;
    const 설명 = await 칸.getAttribute('content-desc');
    return 설명 === null || 설명 === '' ? null : 설명;
  }

  async 결과(): Promise<string | null> {
    if (!(await 뜰때까지(this.driver, this.결과칸, 10_000))) return null;
    return this.글하나(this.결과칸);
  }

  async 기록줄결과(): Promise<string | null> {
    return this.글하나(this.기록결과);
  }

  async 기록결과수(): Promise<number> {
    return (await 글자들(this.driver, this.기록결과)).length;
  }

  async 기록식들(): Promise<string | null> {
    const 글 = await 글자들(this.driver, this.기록식);
    return 글.length === 0 ? null : 글.join(', ');
  }

  async 날짜머리글(): Promise<string | null> {
    if (!(await 뜰때까지(this.driver, this.날짜머리, 5_000))) return null;
    return this.글하나(this.날짜머리);
  }

  async 현재수식머리글(): Promise<string | null> {
    return this.글하나(this.현재수식머리);
  }

  async 빈기록글(): Promise<string | null> {
    if (!(await 뜰때까지(this.driver, this.빈기록글칸, 3_000))) return null;
    return this.글하나(this.빈기록글칸);
  }

  async 기록펼쳤나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, this.현재수식머리, 시간);
  }

  async 기록접혔나(시간 = 5_000): Promise<boolean> {
    return 사라질때까지(this.driver, this.현재수식머리, 시간);
  }

  async 기록모드버튼선택(): Promise<void> {
    if (await 보이나(this.driver, this.기록펼침버튼)) await this.누르기(this.기록펼침버튼);
    else await this.누르기(this.기록접힘버튼);
  }

  async 기록펼치기(): Promise<void> {
    if (await 보이나(this.driver, this.현재수식머리)) return;
    await this.누르기(this.기록접힘버튼);
    if (!(await this.기록펼쳤나(10_000))) throw new Error('기록펼치기: 10초 안에 기록 영역이 펼쳐지지 않았다');
  }

  async 기록접기(): Promise<void> {
    for (let 남은 = 3; 남은 > 0 && (await 보이나(this.driver, this.현재수식머리)); 남은--) {
      await this.기록모드버튼선택();
      await this.기록접혔나(5_000);
    }
    if (await 보이나(this.driver, this.현재수식머리)) throw new Error('기록접기: 기록 모드 버튼을 세 번 눌러도 기록 영역이 접히지 않았다');
  }

  async 기록줄누르기(): Promise<void> {
    await this.누르기(this.기록줄);
  }

  async 계산화면아래로밀기(): Promise<void> {
    await 뜰때까지(this.driver, this.계산화면, 10_000);
    await 요소안에서밀기(this.driver, this.계산화면, '아래');
  }

  async 기록손잡이아래로밀기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, this.기록손잡이, 10_000))) throw new Error('[기록 더보기…] 손잡이가 10초 안에 보이지 않았다');
    await 끌어놓기(this.driver, this.기록손잡이, this.등호키);
  }

  async 기록결과누르기(값: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 값, { 목록: 'history_recycler_view' });
    await 줄.click();
  }

  async 과학용펼쳤나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, this.과학용숨기기버튼, 시간);
  }

  async 과학용펼치기(): Promise<void> {
    if (await 보이나(this.driver, this.과학용숨기기버튼)) return;
    await this.누르기(this.과학용표시버튼);
    if (!(await this.과학용펼쳤나(10_000))) throw new Error('과학용펼치기: 10초 안에 과학용 버튼이 펼쳐지지 않았다');
  }

  async 과학용접기(): Promise<void> {
    if (!(await 보이나(this.driver, this.과학용숨기기버튼))) return;
    await this.누르기(this.과학용숨기기버튼);
    if (!(await 뜰때까지(this.driver, this.과학용표시버튼, 10_000))) throw new Error('과학용접기: 10초 안에 과학용 버튼이 접히지 않았다');
  }

  async 과학용표시버튼선택(): Promise<void> {
    await this.누르기(this.과학용표시버튼);
  }

  async 과학용접혔나(): Promise<boolean> {
    return 뜰때까지(this.driver, this.과학용표시버튼, 5_000);
  }

  async 과학용키다보이나(): Promise<boolean> {
    if (!(await this.과학용펼쳤나(10_000))) return false;
    for (const 주소 of 과학용키) if (!(await 보이나(this.driver, 주소))) return false;
    return true;
  }

  async 키이름(아이디이름: string): Promise<string | null> {
    const 주소 = 아이디(아이디이름);
    if (!(await 뜰때까지(this.driver, 주소, 5_000))) return null;
    const 설명 = await this.driver.$(주소).getAttribute('content-desc');
    return 설명 === null || 설명 === '' ? null : 설명;
  }

  async 각도버튼이름(): Promise<string | null> {
    return this.키이름('toggle_mode');
  }

  async 각도버튼선택(): Promise<void> {
    await this.누르기(this.각도버튼);
  }

  async 도로되돌리기(): Promise<void> {
    if ((await this.각도버튼이름()) === '도로 전환') await this.각도버튼선택();
  }

  async 라디안으로맞추기(): Promise<void> {
    if ((await this.각도버튼이름()) === '라디안으로 전환') await this.각도버튼선택();
    if (!(await 뜰때까지(this.driver, '~도로 전환', 10_000))) throw new Error('라디안으로맞추기: 10초 안에 각도 단위가 라디안으로 바뀌지 않았다');
  }

  async 역함수켜기(): Promise<void> {
    await this.누르기('~역함수 표시');
  }

  async 역함수끄기(): Promise<void> {
    if (await 보이나(this.driver, '~역함수 숨기기')) {
      await this.누르기('~역함수 숨기기');
      if (!(await 뜰때까지(this.driver, '~역함수 표시', 10_000))) throw new Error('역함수끄기: 10초 안에 역함수가 꺼지지 않았다');
    }
  }

  async 숫자키다보이나(): Promise<boolean> {
    for (const 숫자 of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']) if (!(await 보이나(this.driver, `~${숫자}`))) return false;
    return true;
  }

  async 사칙연산키다보이나(): Promise<boolean> {
    for (const 주소 of ['~더하기', '~빼기', '~곱하기', '~나누기']) if (!(await 보이나(this.driver, 주소))) return false;
    return true;
  }

  async 기능키다보이나(): Promise<boolean> {
    for (const 주소 of [this.모두지우기키, '~소괄호 열기 또는 닫기', '~퍼센트', '~소수점', this.삭제키, this.등호키]) if (!(await 보이나(this.driver, 주소))) return false;
    return true;
  }

  async 보이는가(주소: string): Promise<boolean> {
    return 보이나(this.driver, 주소);
  }

  async 키패드가로로넓은가(): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, this.표준패드, 10_000))) return false;
    const 크기 = await this.driver.$(this.표준패드).getSize();
    return 크기.width > 크기.height;
  }

  async 안보일때까지(주소: string, 시간 = 10_000): Promise<boolean> {
    return 사라질때까지(this.driver, 주소, 시간);
  }
}
