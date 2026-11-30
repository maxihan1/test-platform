// fun QA 화면 · 새 작성의 게임 작성 종류 선택 · fun QA 오류의 영어 (도메인/게임 §3.10 결정 42). 키는 한국어 원문이다

export const 펀QA말: Record<string, string> = {
  // 리포트 화면
  'AI 요약': 'AI summary',
  주의: 'Caution',
  스테이지: 'Stage',
  '스테이지별 지표': 'Metrics by stage',
  '플레이 횟수': 'Plays',
  '클리어 횟수': 'Clears',
  '클리어 횟수 / 플레이 횟수': 'Clears / plays',
  요약: 'Summary',
  '데이터 위치': 'Data source',
  단위: 'Unit',
  '측정 구간': 'Measurement window',
  '집계 방식': 'Aggregation',
  '{수}회 플레이해서 측정한 값입니다': 'Measured over {수} plays',
  '횟수 적음': 'Few plays',
  '플레이 횟수가 적어 값이 흔들릴 수 있습니다': 'Few plays, so the value may swing',
  '로그 보기': 'Show log',
  '아직 플레이하지 않아 항목이 없습니다': 'Not played yet, so there are no items',
  '아직 fun QA 리포트가 없습니다': 'No fun QA report yet',
  '테스트 작성에서 새 작성을 요청할 때 작성 종류를 fun QA 로 선택하면 리포트가 생성됩니다':
    'Choose fun QA as the writing type when you start a new request in Authoring, and the report appears here',
  '게임 기능 작성이 완료되어야 fun QA 를 작성할 수 있습니다': 'Finish a game feature request first to write fun QA',
  'fun QA 는 게임 애플리케이션에만 있습니다': 'fun QA is only for game applications',
  '테스트 작성으로 이동': 'Go to Authoring',
  '작성 #{번호}': 'Request #{번호}',
  '빌드 {빌드}': 'Build {빌드}',
  '완료 {시각}': 'Done {시각}',
  '플레이 {수}회': '{수} plays',
  '스테이지 {수}개': '{수} stages',
  '항목 {수}건': '{수} items',
  // 새 작성 — 게임의 작성 종류
  '작성 종류': 'Request type',
  '기획서나 화면을 기준으로 케이스를 작성합니다': 'Writes cases from the spec or the screens',
  '게임 기능': 'Game features',
  '게임 기능 작성이 완료되어야 선택할 수 있습니다': 'Available after a game feature request is done',
  '게임을 플레이해 지표를 측정한 fun QA 리포트를 작성합니다': 'Plays the game and writes a fun QA report of measured metrics',
  // 작성 목록 · 상세
  'fun QA 리포트 보기': 'View fun QA report',
  'fun QA 리포트를 작성했습니다. 반영할 케이스는 없습니다': 'The fun QA report is ready. There are no cases to apply',
  // 서버 오류
  'fun QA 는 게임 기능 작성이 완료된 뒤에 작성할 수 있습니다': 'fun QA can be written after a game feature request is done',
  'fun QA 요청은 자료나 대상 서버 없이 보내야 합니다': 'A fun QA request must be sent without files or a target server',
};
