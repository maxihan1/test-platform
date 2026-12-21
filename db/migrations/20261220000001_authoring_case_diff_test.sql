-- 기획서와 다름 판정에 테스트 수정(TEST)을 더한다. 판정 기록만 남기고 [남은 Fail 수정]이 그 케이스를 수정한다 (공통/4-데이터모델 "기획서와 다름 판정 표" · 도메인/작성-결정 "기획서와 다름 카드" · AHI-F2-08)
-- grafana_ro 에 아무것도 주지 않는다. 결정 목록 응답과 [남은 Fail 수정] 대상만 읽고 어느 패널도 안 읽는다

-- migrate:up

ALTER TABLE authoring_case_diff DROP CONSTRAINT authoring_case_diff_verdict_check;   -- 처음 표(20261214000001)는 이름 없이 만들어 Postgres 가 붙인 이름이다
ALTER TABLE authoring_case_diff ADD CONSTRAINT authoring_case_diff_verdict_check CHECK (verdict IN ('BUG', 'RULE', 'TEST'));

-- migrate:down

-- 옛 표에는 테스트 수정 판정을 담을 값이 없다. 그 케이스는 결정 목록에 다시 선다
DELETE FROM authoring_case_diff WHERE verdict = 'TEST';
ALTER TABLE authoring_case_diff DROP CONSTRAINT authoring_case_diff_verdict_check;
ALTER TABLE authoring_case_diff ADD CONSTRAINT authoring_case_diff_verdict_check CHECK (verdict IN ('BUG', 'RULE'));
