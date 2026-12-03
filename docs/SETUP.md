# 장학모아 설정 안내 (직접 하실 일)

코딩을 몰라도 따라 할 수 있게 클릭 순서대로 적었어요. 비밀번호와 키는 Claude가 대신 입력하지 않으니, 아래 순서대로 직접 해 주세요.
**키(긴 영문·숫자 문자열)는 비밀번호와 같아요. 메신저나 사진으로 남에게 보내지 마세요.**

---

## 1. Supabase (장학금·찜·내 조건을 저장하는 무료 저장소)

### 1-1. 가입하고 프로젝트 만들기
1. 브라우저에서 https://supabase.com 접속
2. 오른쪽 위 **Start your project** 클릭
3. **Continue with GitHub** 또는 이메일로 가입 (GitHub 계정이 있으면 GitHub가 편해요. 3장에서 어차피 GitHub를 써요)
4. 로그인되면 **New project** 클릭
5. 입력:
   - **Name**: `jangmoa`
   - **Database Password**: **Generate a password** 클릭 → 나온 비밀번호를 메모장에 따로 저장 (나중에 거의 안 쓰지만 잃어버리면 곤란해요)
   - **Region**: `Northeast Asia (Seoul)`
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
3. 메모장을 새로 열고 아래처럼 적기 (`=` 뒤에 붙여넣기, 띄어쓰기 없이):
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
