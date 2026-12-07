# 웹 화면 · 웹 지침 색인 (2026-12-06)

종류 "웹" 의 규칙은 한 파일에 모여 있지 않다. 웹이 첫 종류라 공통 파일 본문이 곧 웹 규칙이고, 다른 종류가 읽지 않는 웹 몫만 `<이름>-web.md` 로 뗐다.
이 파일은 그 자리를 주제별로 모은 색인이다. 언제 여는지는 입구 `tpx-author-web` 의 [여는 파일] 표가 정본이고, 여기는 무엇이 어디에 있는지만 적는다.
경로는 `.claude/skills/` 아래다.

| 주제 | 공통 파일(웹 규칙이 본문) | 웹 몫만 뗀 파일 |
|---|---|---|
| 화면을 열어 요소 주소 정하기 · 화면 움직임 · 입력 칸 한도 · 딥 링크 · 용어 사전 | `tpx-cases/references/4-selector.md` §4. 앱 · 게임은 이 파일을 열지 않는다 | 없음. 종류와 상관없는 R9 · R10 만 `tpx-cases/references/4-selector-common.md` 로 뗐다 |
| UI · 기능 두 갈래 · 버튼 반응 · 오류 추정 점검 목록 | `tpx-cases/references/two-kinds.md` | 화면 크기 판정 · 케이스 디바이스 선택: `tpx-cases/references/two-kinds-web.md` |
| 케이스 쓰기 | `tpx-cases/references/5-writing.md` | 로그인 이어 쓰기 · 준비 도우미: `tpx-cases/references/5-writing-web.md` |
| 기다림 | `tpx-cases/references/5-stable.md` | 뜨는 창 · 화면 밖 요소: `tpx-cases/references/5-stable-web.md` |
| 케이스 쓰기를 나눠 맡기기 | `tpx-author/references/fanout.md` | 적응형 화면 파일 나누기: `tpx-author/references/fanout-web.md` |
| 역방향(화면과 대조 · 화면만) | `tpx-author/references/reverse.md`. §2 · §3 · §3.5 는 종류 공통 몫만 있다 | 계정 값 · 훑기 · 바뀐 화면 케이스: `tpx-author/references/reverse-web.md` §2 · §3 · §3.5. 훑을 화면이 넷 이상이면 `tpx-author/references/scan-fanout.md` |

명세 쪽 정본은 이렇다.

- 역방향 · 훑기 규칙: `docs/spec/도메인/작성-역방향.md` §3.6 "★ 역방향"
- 화면 기록과 크롤러 · 화면 크기 · 기획서에 없는 화면: `docs/spec/도메인/작성-화면기록.md`
- 웹 공용 부품(로그인 이어 쓰기 · 뜨는 창): `docs/spec/도메인/러너.md` §5.2 "웹 공용 부품"
