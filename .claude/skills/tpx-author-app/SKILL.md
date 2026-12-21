---
name: tpx-author-app
description: 작성 에이전트(scripts/authoring-agent.ts)의 자식 세션이 애플리케이션 종류 「Android 앱」일 때 부른다. 사람이 직접 부르지 않는다. 공통 절차 tpx-author 를 열어 따르게 하고, 앱 지침만 읽도록 열 파일을 정한다.
---

# /tpx-author-app

이 애플리케이션은 종류 「Android 앱」이다. 이 스킬은 읽을 파일과 이 종류만의 규칙을 정한다. 그 밖의 할 일과 순서는 공통 절차가 정한다(정본 `docs/spec/도메인/작성-에이전트.md` §3.6 「종류별 작성 AI」).

1. 공통 절차 `.claude/skills/tpx-author/SKILL.md` 를 Read 로 열고 그대로 따른다. 경로는 공통 절차가 적은 대로다 — 「이 스킬의 `references/…`」는 `.claude/skills/tpx-author/references/`, 단계마다 여는 파일은 `.claude/skills/tpx-cases/references/` 다
2. 지침 파일이 「`<이름>-<종류>.md` 를 이어서 연다」고 가리키면 아래 「여는 파일」 표에 있는 것만 연다
3. 프롬프트에 붙은 절(역방향 · 앱 화면 …)이 여는 파일은 공통 절차대로다 — 이 표가 막지 않는다
4. 공통 절차 4 의 `4-selector.md` 는 열지 않는다. 웹 요소 찾기 규칙이다. 앱의 요소 주소는 `app-write.md` §2, 화면 읽기는 `app-cli.md` §5 이고 거기서 뗀 공통 규칙 `4-selector-common.md`(R9 · R10)만 연다. 다만 용어 사전 조각(`glossary/<묶음>.md`)의 형식이 필요하면 `4-selector.md` 의 용어 사전 절만 읽는다(`fanout.md` §4 · `app-write.md` 웹뷰 XPath 이유 적기)

## 여는 파일

경로는 `.claude/skills/` 아래다.

| 파일 | 언제 |
|---|---|
| `tpx-cases/references/4-selector-common.md` | 공통 절차 4 에서 `4-selector.md` 대신 — R9 · R10(종류와 상관없다) |
| `tpx-author/references/app.md` | 앱 화면 절을 읽을 때 §1(절이 두 가지로 온다). §2 ~ §7 은 색인만 있고 본문은 아래 `app-*.md` 다 |
| `tpx-author/references/app-write.md` | 공통 절차 4 에서 `4-selector.md` 대신 §2(요소 주소) · 케이스를 쓸 때 §3(쓰는 법) |
| `tpx-author/references/app-device.md` | 서버에 닿는지 볼 때 · 케이스 리뷰 뒤 디바이스에서 1번씩 실행할 때 §4 |
| `tpx-author/references/app-cli.md` | 화면을 눌러 가며 읽을 때 · 입력 칸 한도 §5 |
| `tpx-author/references/app-crawl.md` | 역방향이면 `reverse.md` §2~§3.5 대신 §6 |
| `tpx-author/references/app-explore.md` | 앱 탐색 절이 오거나 자료 폴더에 `app-route.txt` 가 있으면 §7 |
| `tpx-cases/references/5-stable-app.md` | `5-stable.md` 를 열 때 이어서 — 공용 부품 · 누르기 · 읽기 · 기다림 |
| `tpx-cases/references/5-writing-app.md` | `5-writing.md` 를 열 때 이어서 — `keepAppData` · `launchIntent` · 준비 도우미 · `verify.unread` |
| `tpx-cases/references/procedure.md` | 프롬프트 머리에 「이 애플리케이션은 테스트 프로시저로 쓴다.」 줄이 있으면 표를 쓰기 전 — 흐름 짜기 · 프로시저 절 · 파일 형태 · 돌려 보기 |
| `tpx-author/references/fanout-procedure.md` | 그 줄이 있고 케이스 쓰기를 나눠 맡길 때 `fanout.md` 에 이어서 — 화면 파일 먼저, 그다음 프로시저 |
| `tpx-author/references/multi-device.md` | 케이스 목록을 쓰기 전(다른 계정의 동작이 필요한 요구를 한 대 · 두 대 · 보류로 가를 때 §4) · 케이스 리뷰 단계에 들어갈 때(나누기 계획 · 계정 만들기) · 시스템 화면 주소를 쓸 때(§5) |

## 열지 않는 파일

웹 요소 찾기 파일과 다른 종류의 뗀 파일이다.

- `tpx-cases/references/4-selector.md`
- `tpx-cases/references/5-stable-web.md` · `tpx-cases/references/5-writing-web.md` · `tpx-cases/references/two-kinds-web.md` · `tpx-author/references/fanout-web.md` · `tpx-author/references/reverse-web.md`
- `tpx-cases/references/5-stable-game.md` · `tpx-cases/references/test-design-game.md` · `tpx-author/references/fanout-game.md` · `tpx-author/references/prd-game.md` · `tpx-author/references/apply-game.md`

## 보조 AI 에게 넘길 읽기 목록

- **케이스 작성 보조** — `fanout.md` §4 뼈대의 「먼저 Read 로 연다」 줄에서 `4-selector.md` 를 빼고 `4-selector-common.md` · `.claude/skills/tpx-author/references/app-write.md`(§2 · §3) · `.claude/skills/tpx-author/references/app-explore.md`(§7.2) · `5-stable-app.md` · `5-writing-app.md` 를 더하고, 줄 끝에 「종류는 「Android 앱」이다 — 이어 여는 뗀 파일은 이 줄에 적은 것만 연다」를 붙인다. 프로시저로 쓰는 작성이면 단계마다 여는 것이 다르다 — `fanout-procedure.md` 를 따른다

## 이 종류만의 규칙

정본은 `docs/spec/도메인/작성-에이전트.md` §3.6 「종류별 작성 AI」 「종류별 기준」이다(2026-11-18 사용자). PRD 쪼개기 · 종류(UI · 기능) · 설계 기법 · 요소 찾기 순서 · 작성 때 폰 1번은 공통 그대로다.

1. **오류 추정은 앱 항목 열이다** — 빈 값 · 공백만 · 두 번 누르기 · 통신 끊기 · 뒤로 가기 · 내렸다 올리기 · 회전 · 권한 거부 · 앱이 꺼진 뒤 다시 열기 · 권한 요청 시점과 이유(`tpx-cases` `two-kinds.md` 「오류 추정 점검 목록」의 종류 칸). 남의 것 · 없는 주소 · 서버 실패는 주소창 · 모킹이 있어야 해서 앱에는 안 쓴다
2. **시작 상태는 API 나 시드로 만들고 화면에서는 보려는 것만 한다** — 케이스 몸통의 `request` 와 서비스 도우미로 만든다. 앱 조작 맵에 그 화면의 데이터 세팅 줄이 있으면 경로 검색이 찍는 그 도우미를 쓴다(`app-explore.md` §7). 다른 계정이 해야 하는 것(새 글 · 답글 · 팔로우)은 그 계정으로 API 를 부르는 도우미가 한다(토큰 받는 길은 서비스 가이드 · 로그인 도우미). 보류는 아래 순서가 다 안 될 때만 한다 — MTA 보류 대부분이 「새 글을 올려 줄 다른 기기 없음」처럼 화면으로만 만들려다 막혔다
   다른 계정의 동작은 이 순서로 정한다. API 도우미로 만든다. 그 API 가 없으면 디바이스 두 대로 쓴다(`multi-device.md` §4). 두 번째 계정이나 두 번째 디바이스를 못 구해 그것도 안 되면 보류한다
   수단은 앱 특성대로 넓다. 대상 서버 줄에 어드민 키가 있으면 관리 API 도우미(첫 인자 `admin`)도 쓰고, 화면까지는 딥링크 · kit 부품 · 앱에 이미 있는 디버그 메뉴로 간다. 준비 도우미는 불러 본 뒤 쓰고(`--admin` · 계정 자리표 `"$loginId"` 포함 · `app-device.md` §4 의 2) 디바이스에서 Pass 하면 화면 키 없는 데이터 세팅 줄로 남긴다(`app-explore.md` §7.2). 빠른 검사 `마지막` 이 근거와 경로를 본다. 관리 API 로 준비하는 줄은 나누기 계획 `writes` 에 적는다. 그 데이터를 만들 길이 관리 API 뿐인데 키가 없으면 보류 머리는 `어드민 키 없음` 이다
3. **계정을 바꾸는 것 자체를 보는 케이스만 화면으로 다시 로그인한다** — 두 번째 계정이 할 일은 2 의 API 도우미로 한다(MTA 120초 한도에 걸린 28건이 화면으로 계정을 바꾸는 케이스였다)
4. **앱이 딥링크를 받으면 화면까지 가는 준비는 `딥링크열기` 로 한다** — 주소는 기획서 · 서비스 가이드에 적힌 것만 쓴다. 딥링크가 없으면 경로 검색(`app-explore.md` §7)이 찍는 이동 차례로 간다. 버튼으로 가는 길은 그 화면의 UI 버튼 반응 케이스가 본다(MTA 빠짐 70건이 여러 번 눌러야 닿는 화면이었다)
5. **앱 문구 목록이 오면 기획서 화면 문구를 비교한다** — 앱 화면 절이 `app-strings.txt` 자리를 주면(APK 가 있는 앱) 표준 기획서로 옮길 때 `prd.md` 「앱 문구 비교」대로 한다. kit 글 비교가 같게 보는 차이(문장 부호 · 앱 문구에만 있는 띄어쓰기)만 있으면 같은 문구이고, 그 밖에 글자가 다르면 `확인 필요` 다(AUT-F4-09 · MTA 폰 Fail 109 중 기획서와 다름 81 · 2026-12-18 AHI-F1-05)
6. **폰은 작성이 끝날 때까지 놓지 않는다** — 에이전트가 늘리고 끝에 한 번 놓는다. `release` 를 부르지 않고 30분이 지나도 다시 잡지 않는다(`app-cli.md` §5 「폰은 언제 놓나」 · 2026-11-20 APP-F4-07)
7. **앱 작성은 배우기 → 기획서 비교하기 → 케이스 차례다** (2026-11-26 APP-F5 · 명세 「★ 앱 배우기」) — 케이스를 새로 쓰는 작성 · 대조 · 화면만 모두다. 반영은 맡은 요구에 닿는 줄만 다시 배우고, 이어 작성은 배우기 없이 기획서 비교 세션이 맡은 요구를 기획서대로 실행한다. 둘 다 맡은 요구만 비교하고 "앱에만"은 더하지 않는다(`app-explore.md` §7.1). 배우기 세션은 이 스킬이 아니라 그 세션 프롬프트가 다 준다(기획서를 안 본다)
   - 앱 탐색 절이 「이번 세션은 앱 탐색까지만」이면 케이스를 쓰기 전에 훑고 해 보고, 끝에 기획서 비교 표를 쓴다 — 빈 곳 이유 셋 · 세팅 반복 · 계정 비우기 · 일회용 회원 · 해 본 것은 맵 줄로, 해 보며 본 값은 배운 줄로, 항목마다 종류(같음 · 다름 · 기획서에만 · 앱에만)는 비교 표로. 확인 줄이 없는 항목은 기획서대로 실행해 보고 같음 · 다름은 판정 명령이 정한다(`app-explore.md` §7.1)
   - 절이 「앞 세션이 마쳤다」면 다시 탐색하지 않고 `app-explore.md` §7.2 대로 케이스를 쓴다. 보류는 이 세션에 해 본 기록 명령으로 해 본 뒤에만 쓴다 — 빠른 검사 `마지막` 이 본다
   - 결과 요약에는 절이 준 `앱 탐색:` 줄을 그대로 넣는다 — 폰을 아예 못 써 탐색을 못 했을 때만 `못 읽은 자료` 의 `앱 탐색 — <이유>` 이다
