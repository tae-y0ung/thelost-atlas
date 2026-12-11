# The Lost Atlas 디자인 안내서

## 먼저: 코드를 안 바꿔도 돼요

서재 메뉴에서 **설정**을 열면 글꼴과 글씨, 책 모양, 색상과 테마, 화면 배치를 조절할 수 있어요. 바꾸는 즉시 앱에 반영되며 서재 영문 제목과 하단 문구는 기본 서체를 유지해요. 기록이 있다면 설정 아래 **책 미리보기**에 최근 기록이 읽기 전용으로 나와요. 글쓰기 글씨는 **글꼴과 글씨**의 짧은 예문으로 볼 수 있어요.

## 1. 디자인과 관련된 파일

| 파일 | 무엇을 바꾸는 곳인가요? |
| --- | --- |
| `src/diary/design-tokens.css` | 처음 실행했을 때의 글씨 크기, 책 크기, 색 등 디자인의 기본값을 모아 둔 곳이에요. |
| `src/diary/diary.css` | 서재, 글쓰기, 지도, 책장 등 화면에서 기본값을 어떻게 사용할지 정해요. 여기서 좁은 화면의 배치도 조정해요. |
| `src/diary/design-settings.css` | 설정 화면의 슬라이더, 색상 선택, 테마 카드와 미리보기 주변 배치를 꾸며요. |
| `src/diary/designPreferences.ts` | 조절 항목의 이름과 범위, 기본값 표시, 테마 목록, 화면에 적용할 값이 들어 있어요. |
| `src/diary/DesignContext.tsx`, `src/diary/useDesign.ts` | 디자인을 별도로 저장하고, 다시 불러오거나 기본값으로 복원해요. |
| `src/pages/DesignSettings.tsx` | 설정 화면과 읽기 전용 미리보기를 보여 줘요. |
| `src/diary/BookSpread.tsx`, `src/diary/RecordBook.tsx` | 실제 책과 미리보기가 공유하는 책의 모양, 기록을 읽고 넘기는 동작을 나눠 맡아요. |
| `src/diary/RecordActions.tsx`, `src/diary/DiaryDialog.tsx`, `src/pages/RecordShelf.tsx` | 책장의 텍스트 메뉴, 확인창, 기록과 깃발 목록을 보여 줘요. |
| `src/App.tsx`, `src/routes.tsx`, `src/diary/parts.tsx` | 앱 전체에 디자인을 적용하고 설정 메뉴, 화면 연결, 깃발과 설정 아이콘을 보여 줘요. |
| `index.html` | 기존 나눔손글씨 펜과 고운바탕을 불러오는 곳이에요. 기기 기본 고딕은 따로 내려받지 않아요. |

## 2. 자주 쓰는 디자인 변수

CSS 변수는 여러 화면에서 함께 쓰는 디자인 값의 별명이에요. `design-tokens.css`에서 변수 이름 뒤의 값만 바꾸면 돼요. `px`는 화면에서 쓰는 크기 단위예요.

| 변수 | 역할 |
| --- | --- |
| `--write-size`, `--read-size` | 글쓰기 본문과 기록 책의 본문 크기예요. |
| `--title-scale`, `--meta-scale` | 제목과 날짜·보조 문구 크기의 배율이에요. `1.1`은 기본 크기의 110%예요. |
| `--body-leading`, `--write-leading`, `--body-tracking` | 책과 글쓰기의 줄 간격, 본문의 글자 간격이에요. 설정 화면에서 줄 간격을 조절하면 양쪽에 함께 적용돼요. |
| `--book-width`, `--book-height` | 책의 최대 너비와 최소 높이예요. |
| `--book-left`, `--book-inset`, `--book-radius` | 책의 왼쪽 면 비율, 안쪽 여백, 모서리 둥글기예요. |
| `--book-shadow`, `--book-shadow-alpha`, `--book-paper` | 책의 그림자 크기, 농도 (`0`은 없음, `1`은 가장 진함), 페이지 배경색이에요. |
| `--desk`, `--parchment-color`, `--paper-ink`, `--paper-heading`, `--desk-heading` | 나무 책상, 양피지, 본문 글씨, 종이 위 제목, 나무 바탕 위 제목의 색이에요. |
| `--design-border`, `--design-accent`, `--accent-ink` | 테두리, 밀랍 버튼과 강조, 밀랍 버튼 위 글씨 색이에요. |
| `--content-width`, `--gutter-scale`, `--control-scale`, `--spacing-scale` | 콘텐츠 너비 상한, 화면 여백, 메뉴와 버튼 크기, 요소 사이 간격을 정해요. |

## 3. 글씨 크기를 직접 바꾸기

기본 책 본문을 24px로 키우고 글쓰기 화면은 그대로 두려면 `design-tokens.css`에서 `--read-size: 22px;`만 `--read-size: 24px;`로 바꿔요. 편집할 때의 글씨 크기를 바꾸고 싶을 때는 `--write-size`를 바꿔요. `designPreferences.ts`의 `readSize.initial` 또는 `writeSize.initial`도 같은 숫자로 바꾸면 설정 화면의 기본 표시와 일치해요.

## 4. 책의 크기와 페이지 비율을 직접 바꾸기

기본 책을 조금 넓히려면 `--book-width: 1000px;`를 `--book-width: 1100px;`로 바꿔요. 왼쪽을 줄이고 본문이 있는 오른쪽을 넓히려면 `--book-left: 50%;`를 `--book-left: 40%;`로 바꿔요. 오른쪽은 남은 60%를 사용해요. `--book-height`는 최소 높이이므로 긴 글이 들어오면 책이 더 높아져요. 화면이 좁으면 너비와 안쪽 여백을 줄이고, 본문이 너무 좁아지지 않도록 왼쪽 면을 더 작게 보여 줘요. 설정 화면에 보이는 기본 숫자도 바꾸려면 `designPreferences.ts`의 `bookWidth`, `bookHeight`, `left`에 있는 `initial`을 맞춰 주세요.

## 5. 기본 색상과 테마 바꾸기

기본 종이 색을 밝히려면 `design-tokens.css`에서 `--parchment-color: #f0dbae;`처럼 `#`과 여섯 자리로 된 색상 값을 바꿔요. 책의 페이지 색은 `--book-paper`로 따로 바꿀 수 있어요. 설정 화면에 보이는 기본 색도 맞추려면 `designPreferences.ts`의 `colorFields`에 있는 `initial`을 함께 바꿔요. 색을 바꿀 때는 제목과 본문이 배경에서 잘 읽히는지 확인해 주세요. 지도 그림 자체의 지형 색은 그대로예요.

## 6. 새로운 테마 추가하기

1. `designPreferences.ts`의 `themes` 목록에서 `Vintage Rose`처럼 기존 테마 한 줄을 복사해 마지막 항목 아래에 붙여 넣어요.
2. `id`는 기존에 없는 짧은 이름으로, `name`과 `description`은 화면에 표시할 이름과 설명으로 바꿔요.
3. `colors`에는 `desk`, `paper`, `ink`, `heading`, `border`, `accent`, `bookPaper` 순서대로 원하는 색을 넣어요. 비워 둔 색은 기본색이 적용돼요.
4. 설정의 **색상과 테마**에서 새 테마를 골라 확인해요. 테마를 고르면 색상만 바뀌고 글씨 크기나 책 규격은 그대로예요. **책 모양**에서 페이지 색을 직접 골랐다면 테마를 바꿔도 그 색을 우선해요.

## 7. 설정이 저장되는 곳과 복원

디자인 설정은 같은 브라우저의 작은 개인 저장 공간(`localStorage`, `the-lost-atlas:design:v1`)에 저장돼요. 글·지도·임시 원고는 별도의 `IndexedDB`에 그대로 남아요. 디자인을 바꿀 때 이 기록 저장소는 수정하지 않아요.

앱을 열면 디자인 기본값을 불러오고, 브라우저에 저장된 항목만 그 위에 덮어써요. 코드를 바꿨는데 예전 디자인이 계속 보이면 **설정**에서 해당 항목을 연 뒤 **기본값으로 복원**을 눌러 새 기본값을 확인하세요. 선택한 항목만 되돌리며, 책 모양을 복원하면 직접 고른 페이지 색 대신 현재 테마의 페이지 색을 사용해요. 글·깃발·원고·지도는 유지돼요. 다른 브라우저나 기기로는 디자인이 자동으로 옮겨지지 않아요.
