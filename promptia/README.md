# Promptia ✨

> 당신의 아이디어를 완벽한 프롬프트로 변환합니다

Promptia는 사용자의 간단한 아이디어를 AI에 최적화된 상세한 프롬프트로 변환해주는 서비스입니다.

## 🚀 주요 기능

- **만능 프롬프트**: 일반적인 목적의 프롬프트 생성
- **코딩 프롬프트**: 개발/코딩에 특화된 프롬프트 생성
- **이미지 프롬프트**: 이미지 생성 AI를 위한 프롬프트 생성
- **비디오 프롬프트**: 비디오 제작에 특화된 프롬프트 생성
- **히스토리**: 생성한 프롬프트 기록 저장 및 관리

## 🛠 기술 스택

- **Frontend**: Next.js 14, React, TailwindCSS, Framer Motion, Zustand
- **Backend**: Express.js, LangChain.js
- **AI**: OpenAI GPT-4o-mini
- **Package Manager**: pnpm (workspaces)

## 📁 프로젝트 구조

```
promptia/
├── apps/
│   ├── api/          # Express API 서버
│   │   └── src/
│   │       ├── routes/
│   │       └── services/
│   └── web/          # Next.js 프론트엔드
│       └── src/
│           ├── app/
│           ├── components/
│           └── store/
├── packages/
│   └── shared/       # 공유 타입 및 상수
└── pnpm-workspace.yaml
```

## 🏃‍♂️ 시작하기

### 1. 의존성 설치

```bash
cd promptia
pnpm install
```

### 2. 환경 변수 설정

루트 디렉토리에 `.env` 파일을 생성하고 다음 내용을 추가합니다:

```env
# OpenAI API Key
OPENAI_API_KEY=your_openai_api_key_here

# API Server
API_PORT=4000

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### 3. 개발 서버 실행

```bash
# API와 Web 동시 실행
pnpm dev

# 또는 개별 실행
pnpm dev:api   # API 서버만
pnpm dev:web   # Web 서버만
```

### 4. 접속

- **Frontend**: http://localhost:3000
- **API**: http://localhost:4000

## 📝 API 엔드포인트

### POST `/api/prompt/options`

사용자 입력을 분석하여 컨텍스트 옵션을 반환합니다.

```json
{
  "input": "로그인 페이지 만들어줘",
  "category": "coding"
}
```

### POST `/api/prompt/generate`

선택된 옵션을 기반으로 최적화된 프롬프트를 생성합니다.

```json
{
  "input": "로그인 페이지 만들어줘",
  "category": "coding",
  "selections": {
    "purpose": ["새 기능 개발"],
    "language": ["React", "TypeScript"]
  }
}
```

## 📄 라이선스

MIT License


