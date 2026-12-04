# 장학모아 설정 안내 (직접 하실 일)

코딩을 몰라도 따라 할 수 있게 클릭 순서대로 적었어요. 비밀번호와 키는 Claude가 대신 입력하지 않으니, 아래 순서대로 직접 해 주세요.
**키(긴 영문·숫자 문자열)는 비밀번호와 같아요. 메신저나 사진으로 남에게 보내지 마세요.**

---

## 1. Supabase (장학금·찜·내 조건을 저장하는 무료 저장소)

### 1-1. 가입하고 프로젝트 만들기
1. 브라우저에서 https://supabase.com 접속
2. 오른쪽 위 **Start your project** 클릭
3. **Continue with GitHub** 또는 이메일로 가입 (GitHub 계정이 있으면 GitHub가 편해요. 3장에서 어차피 GitHub를 써요)
4. 로그인되면 **New organization** 클릭 → Name `jangmoa`, Type `Personal`, Plan `Free` → **Create organization** (조직을 먼저 하나 만들어야 프로젝트를 만들 수 있어요)
   이어서 **New project** 클릭
5. 입력:
   - **Name**: `jangmoa`
   - **Database Password**: **Generate a password** 클릭 → 나온 비밀번호를 메모장에 따로 저장 (나중에 거의 안 쓰지만 잃어버리면 곤란해요)
   - **Region**: `Asia-Pacific` (도시를 고를 수 있으면 Seoul)
   - **Data access**: 세 칸 모두 체크 (Enable Data API / Grant API access to new tables automatically / Enable RLS on new tables automatically)
   - 요금제는 **Free** 그대로
6. **Create new project** 클릭 → 1~2분 기다리기 (초록색 "Project is ready"가 나올 때까지)

### 1-2. 데이터베이스 구조 넣기
1. 왼쪽 세로 메뉴에서 **SQL Editor** (`>_` 모양 아이콘) 클릭
2. **+ New query** 클릭
3. 내 컴퓨터의 `F:\장학모아\supabase\schema.sql` 파일을 메모장으로 열기 → `Ctrl+A` (전체 선택) → `Ctrl+C` (복사)
4. Supabase 화면의 빈 입력창을 클릭 → `Ctrl+V` (붙여넣기)
5. 오른쪽 아래 **Run** 클릭 (또는 `Ctrl+Enter`)
6. 아래쪽에 **Success. No rows returned** 가 나오면 성공
   - 빨간 오류가 나오면 오류 문구를 그대로 복사해서 Claude에게 보여 주세요.

### 1-3. 주소와 키 복사해서 `.env.local` 만들기
1. 왼쪽 아래 **⚙ Project Settings** 클릭 → **Data API**(또는 **API**) 클릭
2. **Project URL** 옆 복사 버튼 클릭
3. 메모장을 새로 열고 아래처럼 적기 (`=` 뒤에 붙여넣기, 띄어쓰기 없이. 주소 끝에 `/rest/v1/`이 붙어 있으면 지워서 `.supabase.co`로 끝나게):
   ```
   VITE_SUPABASE_URL=여기에_Project_URL_붙여넣기
   VITE_SUPABASE_ANON_KEY=여기에_anon_키_붙여넣기
   ```
4. **Project Settings › API Keys**에서 **anon public** 키 옆 복사 버튼 클릭 → 위 두 번째 줄 `=` 뒤에 붙여넣기
5. 메모장에서 **파일 › 다른 이름으로 저장**
   - 위치: `F:\장학모아`
   - **파일 형식**: `모든 파일 (*.*)` 으로 바꾸기 (중요! 안 바꾸면 `.env.local.txt`가 돼요)
   - 파일 이름: `.env.local`
   - 저장
6. 같은 API Keys 화면의 **service_role** 키는 지금은 복사하지 마세요. 3장(GitHub)에서 한 번만 씁니다. 이 키는 절대 `.env.local`이나 다른 곳에 저장하지 않아요.

### 1-4. 이메일 로그인 켜기
1. 왼쪽 메뉴 **Authentication** (사람 모양 아이콘) 클릭
2. **Sign In / Providers** (또는 **Providers**) 클릭
3. **Email**이 **Enabled**(켜짐)인지 확인. 꺼져 있으면 눌러서 켜고 **Save**
4. **URL Configuration** 클릭 → **Site URL**에 지금은 `http://localhost:5173` 입력 → **Save**
   (3장에서 사이트 주소가 생기면 그 주소로 바꾸고, **Redirect URLs**에도 추가해요)

✅ 여기까지 끝나면 Claude에게 "Supabase 끝났어"라고 알려 주세요.

---

## 2. 공공데이터포털 인증키 (국가·재단 장학금 목록)

한국장학재단이 정리한 장학금 목록(약 1,900건, 그중 지금 신청 가능한 건 20건 안팎)을 자동으로 받아 오는 데 필요해요. 무료예요.
이 데이터는 **매월 한 번** 갱신돼요(2026-11 기준). 그래서 이 출처에서는 한 달에 한 번쯤 새 장학금이 들어와요.

1. https://www.data.go.kr 접속 → 오른쪽 위 **회원가입** → 안내대로 가입 (휴대폰 본인인증)
2. 로그인 후 주소창에 https://www.data.go.kr/data/15028252/fileData.do 입력해서 이동
   (화면 제목: **한국장학재단_학자금지원정보(대학생)**)
3. 화면 가운데 **오픈API** 탭 클릭 → **활용신청** 버튼 클릭
4. 활용목적: **웹 사이트 개발** 선택, 내용 칸에 `개인 장학금 정보 모아보기 사이트` 정도로 적기 → 약관 동의 체크 → **활용신청**
5. 보통 바로 승인돼요. 위쪽 메뉴 **마이페이지 › 데이터 활용 › Open API › 활용신청 현황**에서 방금 신청한 항목 클릭
6. **일반 인증키(Decoding)** 옆 값을 복사 (Encoding이 아니라 **Decoding** 쪽)
7. `F:\장학모아\.env.local` 파일을 메모장으로 열고 맨 아래 줄에 추가 후 저장:
   ```
   DATA_GO_KR_KEY=여기에_붙여넣기
   ```
   (이 키는 3장에서 GitHub에도 한 번 등록해요)

> 승인 직후 1시간 정도는 키가 아직 안 먹을 수 있어요(“등록되지 않은 인증키” 오류). 조금 기다렸다 다시 하면 돼요.

✅ 끝나면 Claude에게 "공공데이터 키 넣었어"라고 알려 주세요. 실제 응답 한 페이지를 받아 테스트 예시를 진짜 데이터로 바꿀게요.

---

## 3. Anthropic API 키 (선택 — 나중에 해도 돼요)

> **건너뛰어도 돼요.** 키가 없으면 수집기가 **무료 규칙 방식**으로 공고를 정리해요 (금액·마감·인원·서류·일부 자격). 대신 "확인 필요"가 많아져요.
> 나중에 아래 순서로 키를 만들어 4-2의 `ANTHROPIC_API_KEY`에 등록하면, **그다음 수집부터 새 공고는 AI가 정리**해요. 이미 저장된 공고는 그대로예요.

새 공고가 들어올 때 한 번만 AI(Claude Haiku)가 공고문을 읽어 금액·마감·자격을 정리해요.
공고 수백 개에 수백 원~수천 원 수준이에요. **결제 카드 등록은 직접 하셔야 해요.**

1. https://console.anthropic.com 접속 → 가입/로그인 (claude.ai 계정과는 별개예요)
2. 왼쪽 메뉴 **Billing** (또는 **Plans & Billing**) → 카드 등록 → **크레딧 5달러** 정도 충전
   - 걱정되면 **Limits**에서 월 사용 한도를 5달러로 걸어 두세요.
3. 왼쪽 메뉴 **API Keys** → **Create Key** → 이름 `jangmoa` → **Create**
4. 나온 키(`sk-ant-`로 시작)를 **바로** 메모장에 복사해 두세요. 창을 닫으면 다시 볼 수 없어요.
   이 키는 4장에서 GitHub에만 등록해요. `.env.local`에는 넣지 않아요.

---

## 4. GitHub (자동 수집 + 사이트 주소)

GitHub가 하루 2번(오전 7시, 오후 7시) 자동으로 수집기를 돌리고, 사이트를 무료 주소로 올려 줘요.

### 4-1. 저장소 만들기
1. https://github.com 가입/로그인
2. 오른쪽 위 **+** → **New repository**
3. **Repository name**: `jangmoa`
4. **Public** 선택 (무료로 사이트를 올리려면 공개 저장소여야 해요. 코드만 공개되고, 키·내 정보는 공개되지 않아요)
5. 아래 체크박스(README 등)는 **모두 비워 두고** → **Create repository**
6. 화면에 나온 주소(`https://github.com/아이디/jangmoa.git`)를 Claude에게 알려 주세요. 코드 올리기는 Claude가 안내해 드릴게요.

### 4-2. 비밀값 등록 (5개 필수 + 1개 선택)
저장소 화면에서 **Settings** → 왼쪽 **Secrets and variables** → **Actions** → **New repository secret**을 눌러 아래를 하나씩 등록 (Name은 정확히 똑같이):

| Name | Value (어디서?) |
|---|---|
| `VITE_SUPABASE_URL` | 1-3의 Project URL |
| `VITE_SUPABASE_ANON_KEY` | 1-3의 anon public 키 |
| `SUPABASE_URL` | 1-3의 Project URL (위와 같은 값) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase › Project Settings › API Keys › **service_role** 키 (Reveal 눌러 복사) |
| `ANTHROPIC_API_KEY` | (선택) 3장의 `sk-ant-` 키. 없으면 이 줄은 건너뛰세요 |
| `DATA_GO_KR_KEY` | 2장의 공공데이터 인증키 |

### 4-3. 사이트 켜기
1. **Settings** → 왼쪽 **Pages**
2. **Source**를 **GitHub Actions**로 선택
3. 코드가 올라가면 몇 분 뒤 사이트 주소가 생겨요: `https://아이디.github.io/jangmoa/`

### 4-4. 로그인 주소 등록 (Supabase)
1. Supabase › **Authentication** › **URL Configuration**
2. **Site URL**을 `https://아이디.github.io/jangmoa/` 로 바꾸고 **Save**
3. **Redirect URLs** → **Add URL** → 같은 주소 입력 → **Save**

### 4-5. 첫 수집 직접 돌려 보기
1. 저장소 위쪽 **Actions** 탭 → 왼쪽 **collect** → 오른쪽 **Run workflow** → 초록 **Run workflow**
2. 몇 분 뒤 초록 체크(✅)가 뜨면 성공. 눌러서 **장학금 수집** 단계를 펼치면 출처별로 몇 건 들어왔는지 보여요.
3. Supabase › **Table Editor** › `scholarships`에 행이 생겼는지, `collect_runs`에 출처별 기록이 있는지 확인

---

## 지금 수집하는 곳 / 못 하는 곳 (2026-12-04 확인)

| 출처 | 상태 | 이유 |
|---|---|---|
| 공공데이터포털(한국장학재단) | 수집 | 오픈 API, 매월 갱신 |
| 청주시 공지사항 | 수집 | 제목에 "장학"이 든 글만, 최근 180일 |
| 광양시 공지사항 | 수집 | 제목에 "장학"이 든 글만, 최근 180일, 10초 간격(사이트 규칙) |
| 청주대학교 | **제외** | 사이트 규칙(robots.txt)이 AI·데이터 수집 봇과 게시글 페이지 접근을 막음 |
| 충청북도 | **제외** | 사이트 규칙이 검색엔진 외 모든 봇을 막음 |
| 전라남도 | **제외** | 해외 서버에서 접속이 거부됨 (GitHub 수집기는 해외 서버에서 돌아요) |

청주대 장학 공지는 학교 포털 알림이나 학과 공지를 직접 확인해 주세요. 다른 출처(예: 광양시 인재육성재단, 충북인재평생교육진흥원)는 사이트 규칙을 확인한 뒤 하나씩 늘릴 수 있어요.
