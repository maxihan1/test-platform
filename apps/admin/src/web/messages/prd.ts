// 「PRD 관리」 화면 글자의 영어 (SPEC §8 「다국어」 · 도메인/작성 §3.6 「★ 표준 기획서」). 키는 한국어 원문이다
// 여기에 넣은 키는 화면 어딘가가 실제로 써야 한다 — messages.test.ts 가 양방향으로 센다

export const 기획서말: Record<string, string> = {
  // 머리와 알림
  '아직 PRD 가 없습니다': 'No PRD yet',
  '버전 {버전} · 요구사항 {건수}건': 'Version {버전} · {건수} requirements',
  '버전 기록': 'Version history',
  '워드 다운로드': 'Download as Word',
  '추적표 엑셀 다운로드': 'Download traceability matrix',
  다운로드: 'Download',
  '테스트 작성 요청': 'Request test authoring',
  '요구사항 추가': 'Add requirement',
  '테스트 작성 요청으로 기획서를 업로드하거나, 요구사항 추가로 첫 요구사항을 직접 적습니다':
    'Upload a spec with Request test authoring, or write the first requirement yourself with Add requirement',
  '저장했습니다 (버전 {버전})': 'Saved (version {버전})',

  // 할 일 두 칸
  자료: 'Document',
  위치: 'Location',
  '실제 화면에서 본 것': 'Seen on the live screen',
  '사람이 직접 적은 것': 'Written by a person',
  // 게임 화면 출처 상자 (2026-11-30 시안 A안)
  '게임 화면 {건수}곳': '{건수} game screens',
  '화면 문구': 'Screen text',
  '플레이 결과': 'Play result',
  '{횟수}회 확인': 'Checked {횟수} times',
  // 창 주소는 링크가 아니라 화면 열쇠다 — 머리의 「주소 복사」(Copy link)와 영어가 다르다
  '주소 복사§창 주소': 'Copy key',
  '주소를 복사했습니다§창 주소': 'Key copied',
  '주소를 복사하지 못했습니다§창 주소': 'Could not copy the key',
  '새 항목': 'New',
  오늘: 'today',
  '{일}일째': 'day {일}',

  // 「PRD 에 없는 화면」 카드 (PRD-F6-03)

  'UI Fail {건수}건 보기': 'View {건수} Fail UI cases',

  // 전체 요구
  '전체 요구사항': 'All requirements',
  '전체 {건수}': 'All {건수}',
  '미작성 {건수}': '{건수} not written',
  '확인 필요 {건수}': '{건수} need checking',
  '보류 {건수}': '{건수} on hold',
  보류: 'On hold',
  '테스트 없음': 'No tests',
  '기능 {건수}': 'Functional {건수}',
  'UI {건수}': 'UI {건수}',
  '요구사항 {건수}건을 「{묶음}」으로 옮겼습니다': 'Moved {건수} requirements to 「{묶음}」',
  '묶음 정리': 'Tidy feature',
  '이 묶음 이름은 목차 규칙에 맞지 않습니다': 'This feature name does not follow the contents rules',
  '이름이 30자를 넘습니다': 'The name is longer than 30 characters',
  '이름이 문장 형태입니다': 'The name reads like a sentence',
  '기획서 제목에 없는 이름입니다': 'The name is not a heading in the spec',
  '지금 이름': 'Current name',
  '들어 있는 요구사항 {건수}건': '{건수} requirements inside',
  '옮길 묶음': 'Move to',
  '목차 규칙에 맞는 묶음 중에서 선택합니다': 'Choose from the features that follow the contents rules',
  '옮기기': 'Move',
  '요구사항 문장 · 번호 검색': 'Search requirement text or ID',
  '아직 요구사항이 없습니다': 'No requirements yet',
  '찾는 요구사항이 없습니다': 'No matching requirements',
  '{건수}건': '{건수}',
  '확인 필요 · {나이}': 'Needs check · {나이}',
  // 상태 칸의 「확정」 — 버튼의 「확정」(Confirm)과 영어가 다르다
  '확정§상태': 'Confirmed',
  '사람이 수정': 'Edited by a person',
  '테스트 작성 › 결정 필요에서 테스트를 다시 만들 수 있습니다 →': 'You can remake the tests in Test authoring › Decisions needed →',
  출처: 'Source',
  '설계 미리보기': 'Test design preview',
  '요구사항 문장에서 찾은 경계 · 예외가 없습니다': 'No boundaries or exceptions found in this requirement',
  수정: 'Edit',

  // 보류 카드 — 계정이 없어 테스트를 못 쓴 요구 (도메인/작성 §3.6 「★ 역할별 계정」)
  '보류 {건수}건 — {역할} 계정이 등록되지 않았습니다': '{건수} on hold — no {역할} account registered',
  '보류 {건수}건 — {역할} 계정을 등록했습니다': '{건수} on hold — {역할} account registered',
  '등록하면 이 요구사항만 다시 작성합니다': 'Once registered, only these requirements are written again',
  '이어 작성하면 이 요구사항만 다시 작성합니다': 'Resuming writes only these requirements again',
  '설정에서 계정 등록': 'Register accounts in Settings',
  '이어 작성할 작성 요청이 없습니다': 'No authoring request to resume from',
  '계정을 등록한 뒤에 이어 작성할 수 있습니다': 'Register the account first, then resume',
  // 준비 경로 카드 — 가이드에 그 상태를 만드는 방법이 없어 못 쓴 요구사항 (작성-케이스 "★ 준비 경로 요청")
  '준비 경로가 없어 못 쓴 요구사항 {건수}건': '{건수} requirements not written for lack of a setup path',
  '{가이드}를 저장했습니다. 이어 작성하면 이 요구사항만 다시 작성합니다': '{가이드} saved. Resume to write only these requirements again',
  '{가이드}에 아래 상태를 만드는 방법(API · 관리 명령)을 적고 저장하면 이 요구사항만 다시 작성합니다':
    'Write how to set up each state below (API · admin command) in the {가이드} and save it to write only these requirements again',
  '{가이드} 열기': 'Open {가이드}',
  'API 문서 열기': 'Open API docs',
  '가이드를 저장한 뒤에 이어 작성할 수 있습니다': 'Save the guide first, then resume',

  // 추적표 칸 — 요구마다 연결된 케이스 · 마지막 결과 (도메인/작성 §3.6 「메뉴가 곧 요구사항 추적표다」)
  미작성: 'Not written',
  '보류 — {역할} 계정 미등록': 'On hold — no {역할} account',
  '보류 — {역할} 계정 등록됨 · 이어 작성 전': 'On hold — {역할} account added, not resumed yet',
  '보류 — 준비 경로 없음': 'On hold — no setup path',
  '보류 — 가이드 저장됨 · 이어 작성 전': 'On hold — guide saved, not resumed yet',
  '기능 {건수}건': '{건수} functional',
  'UI {건수}건': '{건수} UI',
  'Fail {건수} / {전체}': 'Fail {건수} / {전체}',
  'Not tested {건수} / {전체}': 'Not tested {건수} / {전체}',
  '못 읽음 {건수}': 'Unread {건수}',
  '미커버(못 읽음)': 'Not covered (unread)',
  '마지막 결과를 못 읽었습니다 — {까닭}': 'Could not load the latest results — {까닭}',

  // 기능 그래프 (2026-12-18)
  '기능 그래프': 'Feature graph',
  '기능 묶음 {묶음}건 · 요구사항 {건수}건 · 케이스 {케이스}건': '{묶음} features · {건수} requirements · {케이스} cases',
  '{묶음} · 요구사항 {건수}건': '{묶음} · {건수} requirements',
  '드래그로 이동 · 스크롤로 확대 · 마우스를 가져가면 연결 강조': 'Drag to move · scroll to zoom · hover to highlight links',
  '기능 묶음을 누르면 펼치거나 접습니다': 'Click a feature to expand or collapse',
  // 범례의 마디 이름 — 메뉴 이름(복수)과 달리 마디 하나를 가리킨다
  '애플리케이션§마디': 'Application',
  '요구사항§마디': 'Requirement',
  '케이스 이름을 못 읽었습니다 — {까닭}': 'Could not load case names — {까닭}',
  '모두 펼치기': 'Expand all',
  '모두 접기': 'Collapse all',
  확대: 'Zoom in',
  축소: 'Zoom out',
  '화면에 맞추기': 'Fit to screen',

  // 고치기 · 더하기 칸
  '새 요구사항': 'New requirement',
  '기능 묶음': 'Feature',
  '요구사항 문장': 'Requirement',
  '규칙 하나만 적습니다. 숫자 · 조건 단어(이상 · 미만 · 까지)는 원문 그대로 둡니다':
    'One rule per requirement. Keep numbers and condition words exactly as in the source.',
  '자료 이름': 'Document',
  '원본 번호': 'Source ID',
  '원본 번호 · 화면 주소': 'Source ID or screen URL',
  '원본 문장': 'Source sentence',
  '출처 추가': 'Add source',
  '출처는 「직접 작성」으로 자동으로 달립니다. 저장한 뒤 요구사항 줄의 수정에서 더할 수 있습니다':
    'The source is set to “직접 작성” (direct entry) automatically. After saving, add more from Edit on the requirement',
  '이 요구사항 삭제': 'Delete this requirement',
  // 「지우기 확인」은 입력값 지우기(Confirm clear)에 이미 쓰인다 — 여기는 요구를 지운다
  '기능 묶음을 적습니다': 'Enter a feature',
  '요구사항 문장을 적습니다': 'Enter the requirement',
  '출처를 하나 이상 적습니다': 'Add at least one source',
  '출처마다 자료 이름을 적습니다': 'Every source needs a document name',
  '출처마다 원본 문장을 적습니다': 'Every source needs a sentence',
  '글자 수 상한을 넘었습니다 — 기능 묶음 {묶음}자 · 요구사항 문장 {문장}자 · 출처 {근거}개 · 자료 이름 · 원본 번호 {자리}자 · 출처 문장 {근거문장}자':
    'Too long. Limits: feature {묶음} chars · requirement {문장} chars · {근거} sources · document name and source ID {자리} chars · source sentence {근거문장} chars',

  // 버전 기록 — 사람이 보는 말은 「버전」이고 명세 · DB · 에이전트의 내부 용어는 「판」 그대로다 (2026-10-12 사용자)
  버전: 'Version',
  '저장한 사람': 'Saved by',
  '저장 일시': 'Saved at',
  // 버전을 만든 쪽
  'AI 작성': 'AI',
  '직접 수정': 'Edited by hand',
  'AI 작성 #{번호}': 'AI #{번호}',
  '롤백 · 빌드 {빌드} · {키}': 'Rollback · build {빌드} · {키}',
  '롤백 · {키}': 'Rollback · {키}',
  '테스트 작성에서 결정': 'Decided in test authoring',
  '테스트 작성에서 결정 · AI': 'Decided in test authoring · AI',
  '테스트 작성에서 결정 · AI #{번호}': 'Decided in test authoring · AI #{번호}',
  복원: 'Restore',
  어디서: 'Where from',
  '현재 버전': 'Current',
  '이 버전으로 복원': 'Restore this version',
  '버전 {버전} 복원 확인': 'Confirm restoring version {버전}',
  '복원해도 새 버전으로 저장됩니다. 이전 버전은 남아 있습니다': 'A restore is saved as a new version. Earlier versions stay.',
  // 바뀐 것은 서버가 적어 준 줄(changes)을 그대로 쓰고, 없으면 앞 버전과 비교해 화면이 계산한다
  '문장 변경': 'Wording changed',
  '문구 선택': 'Wording picked',
  '확인 필요로 지정': 'Marked as needs checking',
  '{키들}에서 온 변경': 'from {키들}',
  '설명 안 되는 줄({번호})': 'Unexplained lines ({번호})',
  '화면이 맞음({번호})': 'Screen is right ({번호})',
  '출처 {자료}': 'from {자료}',
  '변경 사항 보기': 'Show changes',
  '처음 버전': 'First version',
  '변경된 요구사항 없음': 'No requirement changed',
  '{종류} {건수}건': '{종류}: {건수}',
  '버전 {버전}에서 변경된 요구사항': 'Requirements changed in version {버전}',
  '상태만 변경': 'Status only',
  '확정으로 변경': 'Now confirmed',
  '확인 필요로 변경': 'Now needs checking',
  '출처 변경': 'Source changed',
  '기능 묶음 {앞} → {뒤}': 'Feature {앞} → {뒤}',

  // 서비스 지도 (PrdApis.tsx · 도메인/작성 §3.6 「서비스 지도」)
  '애플리케이션 지도를 못 읽었습니다 — {까닭}': 'Could not read the application map — {까닭}',
  '호출하는 API': 'Called APIs',
  '{건수}곳': '{건수} places',
  '출처가 없습니다': 'No sources',
  '{케이스} {단계}단계': '{케이스} step {단계}',
  펴기: 'Expand',
  // 잠긴 단추 · 칸 아래 사유 (WEB-F10-03)
  '출처는 하나 이상 있어야 해서 하나뿐이면 제거할 수 없습니다': 'At least one source is required, so the only one cannot be removed',
  // 서버를 바꾸는 동작 전 확인 창 (2026-11-26 사용자 — 서버를 바꾸는 동작은 모두 묻는다)
  '요구사항을 새 PRD 버전으로 저장할까요?': 'Save the requirement as a new PRD version?',
  '문장과 상태와 기능을 담아 새 PRD 버전을 저장합니다. 버전 기록에서 이전 버전으로 복원할 수 있습니다':
    'Saves a new PRD version with the sentence, status and feature. You can restore an earlier version from the history',
  '{이름} 요구사항을 삭제할까요?': 'Delete requirement {이름}?',
  '이 요구사항을 제외한 새 PRD 버전을 저장합니다. 버전 기록에서 이전 버전으로 복원할 수 있습니다':
    'Saves a new PRD version without this requirement. You can restore an earlier version from the history',
  '{이름} 묶음의 요구사항 {수}건을 {옮길묶음} 묶음으로 옮길까요?': 'Move {수} requirements from {이름} to {옮길묶음}?',
  '이 묶음에 든 요구사항의 기능 이름을 옮길 묶음으로 변경하고 새 버전으로 저장합니다. 버전 기록에서 이전 버전으로 복원할 수 있습니다':
    'Changes the feature of every requirement in this group to the target group and saves a new version. You can restore an earlier version from the history',
  '남은 요구사항 {수}건으로 작성을 시작할까요?': 'Start authoring the {수} remaining requirements?',
  '이 요구사항만 다시 작성하는 새 작성 요청을 만들고 작성 상세로 이동합니다. 요청을 만들면 복원할 수 없고 작성 상세에서 중단만 할 수 있습니다':
    'Creates a new authoring request that rewrites only these requirements and opens it. The request cannot be undone once made; you can only stop it from its page',
};
