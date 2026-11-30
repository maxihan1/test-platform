-- 애플리케이션마다 한 번 정하는 케이스 영역 목록 (docs/spec/공통/4-데이터모델.md service 표 · 도메인/작성 §3.6 「★ 원장」 「영역 번호」)

-- migrate:up

-- [{ code, name }] — tcId 영역 형식(<접두사>-<종류>-<영역>-<3자리>)의 영역. 작성 반영(병합)이 끝날 때 없는 code 만 끝에 더한다
ALTER TABLE service ADD COLUMN case_areas JSONB NOT NULL DEFAULT '[]';

-- migrate:down

ALTER TABLE service DROP COLUMN IF EXISTS case_areas;
