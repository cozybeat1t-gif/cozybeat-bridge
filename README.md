# 코지비트(Cozybeat) 중계 페이지 + GA4 / GTM 측정 템플릿

마케팅 1팀 가설 검증(10초 이탈률, CTA 1~4 클릭률, 행 도달률)을 바로 측정할 수 있는 정적 웹페이지 템플릿입니다.

---

## 1. 파일 구성
- `index.html` : 5개 행(`row_1`~`row_5`)과 4개 CTA(`cta_1`~`cta_4`)가 포함된 모바일 퍼스트 중계 페이지
- `styles.css` : 모바일 화면(최대 폭 480px) 기준 스타일
- `tracking.js` : GA4 & GTM 이벤트 자동 전송 스크립트

---

## 2. 측정되는 이벤트 목록

| 지표 | GA4/GTM 이벤트명 | 포함 파라미터 |
|---|---|---|
| **10초 체류 여부** | `engaged_10s` | `engaged_seconds: 10` |
| **이탈 시 체류 시간** | `page_exit_stay` | `stay_seconds`, `bounced_under_10s` (`true`/`false`) |
| **행(블록) 도달률** | `section_view` | `section_id` (`row_1`~`row_5`), `section_name` |
| **CTA 1~4 클릭률** | `cta_click` | `cta_id` (`cta_1`~`cta_4`), `cta_label`, `destination_url` |

---

## 3. 세팅 순서 (3단계)

### Step 1. GA4 측정 ID 넣기
1. [Google Analytics](https://analytics.google.com/)에서 속성(웹 스트림)을 생성합니다.
2. `G-XXXXXXXXXX` 형태의 **측정 ID**를 복사합니다.
3. `index.html` 상단의 `TRACKING_CONFIG`에서 `GA4_MEASUREMENT_ID`를 교체합니다.
   *(GTM을 함께 쓰려면 `GTM_ID`도 입력합니다. GA4만 써도 위 이벤트는 모두 측정됩니다.)*

### Step 2. GitHub + Vercel 배포
1. 이 폴더(`cozybeat-bridge`)를 GitHub 저장소에 올립니다.
2. Vercel에서 해당 저장소를 연결해 배포하면 즉시 접속 가능한 URL이 생성됩니다.

### Step 3. 작동 테스트 (`?debug=1`)
- 배포된 주소 뒤에 `?debug=1`을 붙여 접속하면(예: `https://example.vercel.app/?debug=1`), 화면 하단에 **실시간 이벤트 발사 로그**가 뜹니다.
- 스크롤을 내릴 때 `section_view`, 버튼을 누를 때 `cta_click`, 10초 뒤 `engaged_10s`가 찍히면 정상입니다.
- GA4 관리자 화면의 **실시간(Realtime)** 또는 **DebugView**에서도 동일하게 확인할 수 있습니다.
