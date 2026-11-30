import type { GameDriver } from '@platform/kit';

export type 랭킹조작안내 = { 인원: string; 페이지: string; 닫기키: string; 닫기: string };

const 태그뗌 = (글: string): string => 글.replace(/<[^>]*>/g, '');

export class 랭킹창 {
  static readonly 주소 = 'game:CharSelectLocal/CharSelectLocal UI Canvas/LeaderboardPanel';

  private static readonly 인원탭 = [1, 2, 3, 4].map((n) => `/CharSelectLocal UI Canvas/LeaderboardPanel/Header/PlayerTabs/Tab${n}/Label`);
  private static readonly 제목 = '//*[@name=LeaderboardPanel]//*[@name=Title]';
  private static readonly 맵이름 = '//*[@name=LeaderboardPanel]//*[@name=MapName]';
  private static readonly 내기록 = '//*[@name=LeaderboardPanel]//*[@name=MyRecordLabel]';
  private static readonly 볼수없음 = '/CharSelectLocal UI Canvas/LeaderboardPanel/States/Unavailable/Text';
  private static readonly 닫기버튼 = '//*[@name=LeaderboardPanel]//*[@name=Close]';
  private static readonly 안내 = {
    인원: '//*[@name=LeaderboardPanel]//*[@name=TabLabel]',
    페이지: '//*[@name=LeaderboardPanel]//*[@name=PageLabel]',
    닫기키: '//*[@name=LeaderboardPanel]//*[@name=CloseKey_Text]',
    닫기: '//*[@name=LeaderboardPanel]//*[@name=CloseLabel]',
  };

  constructor(private readonly game: GameDriver) {}

  async 떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(랭킹창.인원탭[0] as string, { timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 닫혔나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(랭킹창.인원탭[0] as string, { gone: true, timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 열기(한도ms = 10_000): Promise<void> {
    await this.game.waitFor(랭킹창.인원탭[0] as string, { timeoutMs: 한도ms });
  }

  async 제목읽기(): Promise<string> {
    return 태그뗌(await this.game.text(랭킹창.제목));
  }

  async 맵이름읽기(): Promise<string> {
    return 태그뗌(await this.game.text(랭킹창.맵이름));
  }

  async 인원탭읽기(): Promise<string[]> {
    const 글: string[] = [];
    for (const 주소 of 랭킹창.인원탭) 글.push(태그뗌(await this.game.text(주소)));
    return 글;
  }

  async 내기록읽기(): Promise<string> {
    return 태그뗌(await this.game.text(랭킹창.내기록));
  }

  async 안내글읽기(): Promise<string> {
    return 태그뗌(await this.game.text(랭킹창.볼수없음));
  }

  async 안내글떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(랭킹창.볼수없음, { timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 조작안내읽기(): Promise<랭킹조작안내> {
    return {
      인원: 태그뗌(await this.game.text(랭킹창.안내.인원)),
      페이지: 태그뗌(await this.game.text(랭킹창.안내.페이지)),
      닫기키: 태그뗌(await this.game.text(랭킹창.안내.닫기키)),
      닫기: 태그뗌(await this.game.text(랭킹창.안내.닫기)),
    };
  }

  async 닫기(한도ms = 10_000): Promise<void> {
    await this.game.key('Escape');
    if (!(await this.닫혔나(한도ms))) throw new Error(`Esc 를 눌러도 랭킹 창이 ${한도ms / 1000}초 안에 닫히지 않았습니다 (${랭킹창.주소})`);
  }

  async 닫기버튼누르기(한도ms = 10_000): Promise<void> {
    await this.game.click(랭킹창.닫기버튼);
    if (!(await this.닫혔나(한도ms))) throw new Error(`「닫기」 버튼을 눌러도 랭킹 창이 ${한도ms / 1000}초 안에 닫히지 않았습니다 (${랭킹창.주소})`);
  }
}
