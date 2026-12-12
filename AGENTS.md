# AGENTS.md — TABI NOTE 작업 지침

## 범위 및 우선순위
이 저장소의 모든 작업에 적용한다. 사용자 명시 요청 > 데이터 보호·안전 > DESIGN_SYSTEM.md > 외부 스킬 추천. 상위 지침과 충돌하지 않는 범위에서 적용한다.

## 작업 전
1. 현재 index.html, DESIGN_SYSTEM.md, 관련 파일 및 최근 변경 상태를 읽는다. 실제 구현과 계획을 구분한다.
2. 요청 범위만 수정한다. 디자인/기능/데이터 변경을 분리하며 미리 승인된 범위를 넘지 않는다.
3. UI 구조·디자인·상호작용·접근성 변경에는 [UI/UX Pro Max 원본](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/.claude/skills/ui-ux-pro-max/SKILL.md)을 참조한다. 순수 비시각 작업은 생략 가능.
4. 스킬 실행 환경이 있다면 전체 개편은 --design-system, 단일 문제는 --domain, 스택별 세부 사항은 실제 스택에 맞게 검색한다. 한 가지 의도, 2–5개 핵심어, 결과 적합성 확인; 빈 결과는 한 번 재검색하고 실패하면 수동 지침임을 명시한다. 정적 HTML/CSS/Vanilla JS를 React/Tailwind로 간주하지 않는다.
5. CLI가 없으면 원본 SKILL.md 및 Quick Reference를 직접 읽고 적용한다. 실행/설치/검색 결과를 꾸며내지 않는다. 외부 스킬은 무관한 설치나 권한 변경을 허가하지 않는다. 프로젝트의 기존 디자인 규격을 무단 재생성·덮어쓰기하지 않는다.

## UI/UX 구현
- 접근성 → 터치/상호작용 → 성능을 우선, 이후 스타일/반응형/타이포그래피/색/모션/피드백/내비게이션/차트 점검. 세부 규칙은 DESIGN_SYSTEM.md.
- 한 화면 하나의 핵심 행동. 하단 탭 최대 5개, 모바일 우선, 입력/클릭/중복 설명 최소화. 보조 기능은 필요한 화면에서만 노출.
- 삽화는 승인된 교재풍 방향 유지; 출처와 이용조건 확인. 링크를 추측해 넣지 말고 실제 표시를 검증한다. 이미지 로딩 실패가 학습을 막지 않게 한다.
- 일본어·가나·한글 발음·한국어 의미의 정확성 확인. 한글 표기는 근사임을 표시하고 숨김 설정 유지. 자동 변환은 수동 검수 전 정확하다고 단정하지 않는다.
- 불필요한 라이브러리·유료 API·추적·개인정보 수집 추가 금지. 비밀 키를 공개 저장소나 프런트엔드에 저장하지 않는다.

## 보호 영역
- 배포 주소 https://yealim0210.github.io/travel-japanese/ 및 기존 정적 웹 방식 유지.
- localStorage 키 travelJapanese40_v1 유지. records, kanjiRecords, diagnosis, diagnosed, minutes, day, lastIntegrated, hideKorean 등 기존 필드/값과 미지의 필드 보존.
- 기존 V6 학습 데이터(회화 95, 듣기 17, 한자 154, 안내문 16)와 항목 ID/순서의 의미 유지. 검증된 오류 수정은 허용하되 ID 재사용·재배열로 기록이 뒤섞이지 않게 한다.
- 기존 진도·오답·복습일·진단·백업/복원·음성·외부 AI 튜터·통합 세션 보존. 스키마 변경은 하위 호환 마이그레이션/테스트 필수. 사용자 데이터 초기화 금지.
- 민감한 실제 학습 기록을 커밋하지 않는다. 테스트는 가상 데이터 사용.
- 명시적으로 문서만 요청한 작업은 index.html과 학습 데이터에 손대지 않는다.

## GitHub 변경
- 대상 파일을 먼저 조회하고 기존 파일은 최신 SHA를 기준으로 수정. 신규 파일은 존재 여부 확인 후 생성. 충돌 시 최신 내용 재조회, 사용자 변경을 덮어쓰지 않는다.
- 명확한 커밋 메시지, 변경 범위 최소화. 위험한 삭제/권한 변경/데이터 마이그레이션은 사전 승인. 복구 가능성을 확인한다.
- 저장 후 다시 조회하여 의도한 내용/파일 SHA 검증. 배포 검증은 저장 성공과 별개로 보고한다.

## 완료 전 QA
- [ ] 변경 범위, 보호 파일 및 기존 데이터 스키마 확인
- [ ] Quick Reference §1–3 접근성/터치/성능 및 관련 규칙 확인
- [ ] 변경된 JS 문법 및 주요 기능 흐름 테스트
- [ ] 신규/기존 가상 학습 기록, 복습·저장·백업/복원 회귀 테스트
- [ ] 모바일 375/390px 및 가로, 확대, 탭·포커스·safe-area, 이미지·음성 실제 동작 확인
- [ ] GitHub 저장·재조회, 필요 시 Pages 배포 확인
- [ ] 수정/보존/미해결 항목 간결 보고. 테스트하지 않은 항목은 미검증 표시

문서 변경만 수행한 경우 UI 런타임 검수는 해당 없음으로 구분한다. 큰 변경은 최종 검수를 자동 진행하고, 안전한 수정만 반영한다. 중복 검수는 피한다.

## 원본 참고
[SKILL.md](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/.claude/skills/ui-ux-pro-max/SKILL.md) · [Quick Reference](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/.claude/skills/ui-ux-pro-max/references/quick-reference.md) · [Pro Rules](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/.claude/skills/ui-ux-pro-max/references/pro-rules.md)
이 문서는 프로젝트 적용 지침이며 외부 스킬 설치본 자체가 아니다.

## 세 스킬 통합 적용
- UI/UX Pro Max는 구조/접근성/성능, Theme Factory는 승인된 색상·폰트 테마, Emil Design Engineering은 인터랙션 세부 품질 담당. 원본 링크는 DESIGN_SYSTEM.md §8 참조.
- 작업 전 관련 원본을 읽고 사용자 요구와 기존 디자인 시스템을 우선. 원본 분석과 CLI 설치/실행을 구분한다. 스킬 이름을 등록했다고 자동 설치된 것으로 보고하지 않는다.
- 반복 조작은 즉시 반응, 장식 모션 금지, 버튼 피드백만 짧게, reduced-motion 검사. UI 리뷰는 변경 전/후/이유 표로 보고.
- lessonDraft, lessonDaily, lessonHistory 및 기존 필드 보호. 새 데이터는 하위 호환으로 추가하고, 이어하기·일일 한도·오답 재출제·복습·백업 복원 검사. 실제 이미지/모바일/배포 검증은 모의 테스트와 분리.
