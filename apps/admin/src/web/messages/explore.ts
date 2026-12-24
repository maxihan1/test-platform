// [탐색적 테스트] 화면 · 알림 줄 · 작성 상세 대기 줄의 영어 (도메인/탐색적테스트 §8.22). 키는 한국어 원문이다

export const 탐색말: Record<string, string> = {
  '탐색적 테스트': 'Exploratory test',
  탐색: 'Explore',
  '결과§탐색적 테스트': 'Results',
  '탐색적 테스트는 Windows PC 게임에만 있습니다': 'Exploratory tests are only for Windows PC games',

  // 목표의 종류
  타이밍: 'Timing',
  '규칙 위반': 'Rule breaking',
  '2인 플레이': 'Two players',
  '빠른 클리어': 'Fast clear',
  '드문 기능': 'Rare features',
  이어서: 'Continued',
  '맵 점검': 'Map check',

  // 신규 탐색
  '신규 탐색': 'New exploration',
  '선택한 목표를 AI가 하나씩 플레이합니다. 발견한 결함 의심은 다른 AI가 절차만 보고 다시 확인하고, 재현된 것만 결과에 표시합니다':
    'AI plays the selected goals one by one. Another AI rechecks each suspected defect from the steps alone, and only reproduced ones appear in the results',
  '탐색 목표': 'Exploration goals',
  '{수}개 선택 · {전체}개 중': '{수} of {전체} selected',
  '후보 제안': 'Suggest goals',
  '후보 다시 제안': 'Suggest again',
  '목표 직접 추가': 'Add a goal',
  'AI가 후보를 만드는 중입니다': 'AI is preparing goal suggestions',
  '후보를 만들지 못했습니다': 'Could not prepare goal suggestions',
  '작성 에이전트가 꺼져 있습니다': 'The authoring agent is off',
  '최근 탐색 결과를 반영하지 않은 후보입니다': 'These suggestions do not reflect the latest exploration',
  '목표 후보가 없습니다': 'No suggested goals',
  '배운 데이터가 없습니다. 테스트 작성을 먼저 진행하세요': 'There is no learned data. Run test authoring first',
  '볼 것 · {글}': 'Watch · {글}',
  '{전체}개 중 {수}개 · 더 보기': '{수} of {전체} · Show more',

  // 직접 추가와 검토
  '예: 웨이브 중에 창 크기를 변경하며 식물 심기': 'e.g. Plant while resizing the window during a wave',
  '직접 추가할 목표': 'Goal to add',
  '수정할 목표': 'Goal to edit',
  '검토 요청': 'Request review',
  '다시 검토 요청': 'Request review again',
  'AI가 배운 데이터와 케이스를 보고 탐색 방법을 정리합니다. 확정한 목표만 실행합니다':
    'AI works out how to explore from the learned data and test cases. Only confirmed goals run',
  'AI가 검토하는 중입니다': 'AI is reviewing',
  'AI 검토에 실패했습니다': 'AI review failed',
  '검토 결과를 확인하고 확정하면 선택할 수 있습니다': 'Check the review and confirm to select this goal',
  '[수정]으로 목표를 다시 적으면 AI가 다시 검토합니다': 'Rewrite the goal with [Edit] and AI reviews it again',
  '{목표} · 확정하기 전에는 선택할 수 없습니다': '{목표} · Confirm before selecting',
  'AI 검토 결과': 'AI review',
  '탐색 방법': 'How to explore',
  '볼 것': 'What to watch',
  '겹치는 케이스': 'Overlapping test cases',

  // 확인 창
  '목표 후보 제안을 요청할까요?': 'Request goal suggestions?',
  'AI가 배운 데이터와 케이스를 보고 목표 후보를 만듭니다. 3분 남짓 걸리고, 다른 화면에 다녀와도 이어집니다':
    'AI suggests goals from the learned data and test cases. It takes a little over 3 minutes and continues while you visit other screens',
  '지금 있는 AI 후보는 신규 후보로 변경되고, 직접 추가한 목표는 그대로 남습니다': 'Current AI suggestions are replaced. Goals you added stay',
  '목표 검토를 요청할까요?': 'Request a review of this goal?',
  'AI가 탐색 방법과 볼 것을 정리합니다. 검토 결과를 보고 확정하기 전에는 실행하지 않습니다':
    'AI works out how to explore and what to watch. The goal does not run until you check the review and confirm',
  '이미 확정한 목표입니다. 다시 검토하는 동안 선택이 풀리고, 다시 확정해야 선택할 수 있습니다':
    'This goal is already confirmed. It is deselected during the new review, and you can select it only after confirming again',
  '목표를 확정할까요?': 'Confirm this goal?',
  '확정하면 탐색에서 실행할 목표로 선택합니다': 'Once confirmed, it is selected for the exploration',
  '목표를 삭제할까요?': 'Delete this goal?',
  '삭제한 목표는 복원할 수 없습니다': 'A deleted goal cannot be restored',
  '탐색을 시작할까요?': 'Start exploring?',
  '탐색 시작': 'Start exploring',
  '목표 {수}개를 Windows PC 1대에서 순차 실행합니다. 재현된 결함 의심은 완료되기 전에도 결과에 표시합니다':
    '{수} goals run in order on one Windows PC. Reproduced suspected defects appear in the results before everything finishes',
  '목표마다 최대 60분 플레이하고, 결함 의심이 있으면 재현 확인에 최대 60분을 더 씁니다':
    'Each goal is played for up to 60 minutes, plus up to 60 minutes to recheck suspected defects',
  '확정하지 않은 목표 {수}개는 실행하지 않습니다': '{수} unconfirmed goals will not run',
  '선택한 목표': 'Selected goals',
  '목표 {수}개 선택': '{수} goals selected',
  '목표 {수}개 선택 · 한 번에 10개까지 실행합니다': '{수} goals selected · Up to 10 run at a time',
  '탐색을 중단할까요?': 'Stop exploring?',
  '탐색 중단': 'Stop exploring',
  '완료된 목표의 결과는 남고, 남은 목표는 목록에 그대로 있습니다': 'Results of finished goals are kept, and the remaining goals stay in the list',

  // 진행 화면
  '{상태} · 탐색 #{번호}': '{상태} · Exploration #{번호}',
  '빌드 {빌드}': 'Build {빌드}',
  '목표 {전체}개 중 {수}개 완료': '{수} of {전체} goals finished',
  '순서를 기다리는 중입니다. 같은 게임의 테스트 작성이나 앞선 측정 · 탐색이 완료되면 시작합니다':
    'Waiting in line. It starts when test authoring for this game or an earlier measurement or exploration finishes',
  '탐색 중': 'Exploring',
  '재현 확인 중': 'Rechecking',
  '실행하지 않음': 'Did not run',
  '결함 의심 {수}건': '{수} suspected defects',
  '결함 의심 {수}건 재현 확인': '{수} suspected defects reproduced',
  '지금 확인하는 결함 의심': 'Suspected defect being checked',
  '같은 조건에서 {전체}회 중 {수}회 나타났습니다': 'Seen {수} of {전체} times under the same conditions',
  '이 목표가 완료되면 다른 AI가 절차만 보고 재현을 확인합니다': 'When this goal finishes, another AI rechecks it from the steps alone',
  '다른 AI가 절차만 보고 재현을 확인하는 중입니다': 'Another AI is rechecking it from the steps alone',
  '실시간 · Windows PC': 'Live · Windows PC',
  'PC를 기다리는 중입니다': 'Waiting for a PC',
  '목표 사이마다 PC를 반납합니다. 정식 실행이 기다리고 있으면 먼저 실행합니다': 'The PC is released between goals. A waiting test run goes first',

  // 탐색 기록
  '탐색 기록': 'Exploration history',
  '아직 탐색 기록이 없습니다': 'No explorations yet',
  '결함 의심': 'Suspected defects',
  '판정 완료': 'All judged',
  '미판정 {수}건': '{수} not judged',

  // 작성 상세 · 알림
  '#{번호} 탐색이 완료되면 시작합니다': 'Starts when exploration #{번호} finishes',
  '#{번호} 탐색적 테스트 완료': 'Exploratory test #{번호} finished',
  '재현된 결함 의심 {수}건': '{수} suspected defects reproduced',
  '재현 안 됨 {수}건': '{수} not reproduced',
  '#{번호} 탐색적 테스트가 실패했습니다': 'Exploratory test #{번호} failed',
  '#{번호} 탐색적 테스트가 중단되었습니다': 'Exploratory test #{번호} was stopped',
  '#{번호} 탐색적 테스트가 순서를 기다리고 있습니다': 'Exploratory test #{번호} is waiting in line',
  '#{번호} 탐색적 테스트 실행 중': 'Exploratory test #{번호} running',

  // 거절 이유
  '대기 중이거나 실행 중인 탐색이 있어 목표를 변경하거나 탐색을 시작할 수 없습니다':
    'An exploration is waiting or running, so goals cannot be changed and a new exploration cannot start',
  'AI가 후보를 만드는 중이라 탐색을 시작할 수 없습니다': 'AI is preparing suggestions, so the exploration cannot start',
  '이미 AI가 후보를 만드는 중입니다': 'AI is already preparing suggestions',
  '확정하지 않은 목표가 있어 탐색을 시작할 수 없습니다': 'Some goals are not confirmed, so the exploration cannot start',
  '그 사이 목표가 변경되어 확정할 수 없습니다. 목록을 다시 확인해 주세요': 'The goal changed in the meantime, so it cannot be confirmed. Check the list again',
  'AI 후보는 확정하거나 수정할 수 없습니다': 'AI suggestions cannot be confirmed or edited',
  '이미 종료된 탐색입니다': 'This exploration has already ended',
};
