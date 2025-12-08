import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type {
  PromptCategory,
  ContextOption,
  GenerateOptionsResponse,
  GeneratePromptResponse,
} from '@promptia/shared';

// LangChain OpenAI 모델 - 지연 초기화
let model: ChatOpenAI | null = null;

function getModel(): ChatOpenAI | null {
  if (!process.env.OPENAI_API_KEY) {
    console.warn('⚠️  OPENAI_API_KEY가 설정되지 않았습니다. AI 기능은 폴백 모드로 동작합니다.');
    return null;
  }
  if (!model) {
    model = new ChatOpenAI({
      modelName: 'gpt-4o-mini',
      temperature: 0.7,
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
  }
  return model;
}

const CATEGORY_LABELS: Record<PromptCategory, string> = {
  universal: '일반 목적',
  coding: '코딩/개발',
  image: '이미지 생성',
  video: '비디오 제작',
};

// API 키가 없을 때 사용할 폴백 옵션
const FALLBACK_OPTIONS: Record<PromptCategory, ContextOption[]> = {
  universal: [
    { id: 'purpose', label: '목적', options: ['정보 요청', '창작', '분석', '요약'] },
    { id: 'tone', label: '톤', options: ['전문적인', '친근한', '격식있는'] },
  ],
  coding: [
    { id: 'task', label: '작업', options: ['새 기능', '버그 수정', '리팩토링'] },
    { id: 'language', label: '언어', options: ['JavaScript', 'Python', 'Java'] },
  ],
  image: [
    { id: 'style', label: '스타일', options: ['사실적인', '일러스트', '3D'] },
    { id: 'mood', label: '분위기', options: ['밝은', '어두운', '따뜻한'] },
  ],
  video: [
    { id: 'type', label: '타입', options: ['유튜브', '광고', '튜토리얼'] },
    { id: 'length', label: '길이', options: ['숏폼', '미디엄', '롱폼'] },
  ],
};

/**
 * 사용자 입력을 분석하여 LLM으로 동적 컨텍스트 옵션 생성
 */
export async function generateOptions(
  input: string,
  category: PromptCategory
): Promise<GenerateOptionsResponse> {
  const aiModel = getModel();

  // API 키 없을 때 폴백 모드
  if (!aiModel) {
    return {
      success: true,
      options: FALLBACK_OPTIONS[category],
      suggestedSelections: {},
    };
  }

  const systemPrompt = `당신은 전문 프롬프트 엔지니어입니다. 사용자의 요청을 분석하여 완벽한 프롬프트를 만들기 위한 관련 옵션 카테고리를 생성합니다.

"${CATEGORY_LABELS[category]}" 카테고리에 대해, 사용자가 달성하고자 하는 것을 기반으로 3-5개의 관련 옵션 그룹을 생성하세요.

중요: 다음 정확한 형식의 유효한 JSON 객체로만 응답하세요:
{
  "options": [
    {
      "id": "unique_id",
      "label": "카테고리 이름 (Korean)",
      "options": ["옵션1", "옵션2", "옵션3", "옵션4", "옵션5"]
    }
  ],
  "suggestedSelections": {
    "unique_id": ["recommended_option"]
  }
}

가이드라인:
- 사용자의 요청에 특별히 관련된 옵션 카테고리 생성
- 각 카테고리는 4-6개의 옵션을 가져야 함
- 레이블과 옵션은 한국어로 작성
- suggestedSelections는 사용자 입력을 기반으로 카테고리당 1-2개의 가장 관련성 높은 옵션 포함
- 창의적이되 실용적으로 - 더 나은 프롬프트를 만드는 데 실제로 도움이 되는 것을 고려`;

  const userPrompt = `사용자 요청: "${input}"
카테고리 타입: ${CATEGORY_LABELS[category]}

이 요청을 분석하고 프롬프트를 다듬고 개선하는 데 도움이 되는 관련 옵션 카테고리를 생성하세요.`;

  try {
    const response = await aiModel.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(userPrompt),
    ]);

    const content = response.content as string;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('응답에서 JSON을 찾을 수 없습니다');

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      success: true,
      options: parsed.options || [],
      suggestedSelections: parsed.suggestedSelections || {},
    };
  } catch (error) {
    console.error('AI 옵션 생성 오류:', error);
    return {
      success: true,
      options: FALLBACK_OPTIONS[category],
      suggestedSelections: {},
    };
  }
}

// 카테고리별 프롬프트 엔지니어링 템플릿
const CATEGORY_PROMPTS: Record<PromptCategory, string> = {
  universal: `당신은 세계 최고의 프롬프트 엔지니어입니다. 사용자의 간단한 요청을 전문가 수준의 상세하고 구조화된 프롬프트로 변환합니다.

## 프롬프트 작성 원칙

### 1. 역할 정의 (Role)
- AI가 수행해야 할 전문가 역할을 명확히 정의
- 해당 분야의 전문 지식과 경험을 갖춘 페르소나 설정

### 2. 맥락 제공 (Context)
- 배경 정보와 상황 설명
- 왜 이 작업이 필요한지 목적 명시
- 대상 독자/사용자 정의

### 3. 구체적 지시사항 (Instructions)
- 단계별로 명확한 작업 지시
- 포함해야 할 요소와 제외할 요소 명시
- 우선순위와 중요도 표시

### 4. 제약조건 (Constraints)
- 길이, 형식, 스타일 제한
- 피해야 할 것들
- 반드시 지켜야 할 규칙

### 5. 출력 형식 (Output Format)
- 원하는 결과물의 구조 명시
- 예시나 템플릿 제공
- 품질 기준 정의

### 6. 예시 (Examples) - 필요시
- Few-shot 예시로 기대하는 결과물 수준 제시`,

  coding: `당신은 15년 경력의 시니어 소프트웨어 아키텍트이자 프롬프트 엔지니어입니다. 개발 관련 요청을 프로덕션 레벨의 코드를 생성할 수 있는 전문 프롬프트로 변환합니다.

## 코딩 프롬프트 작성 원칙

### 1. 기술 스택 명시
- 사용할 프로그래밍 언어와 버전
- 프레임워크, 라이브러리, 도구
- 런타임 환경 (Node.js 버전, Python 버전 등)

### 2. 아키텍처 가이드
- 디자인 패턴 (MVC, Clean Architecture, etc.)
- 폴더 구조와 모듈화 방식
- 의존성 주입, 관심사 분리 원칙

### 3. 코드 품질 요구사항
- 코딩 컨벤션 (네이밍, 포맷팅)
- 타입 안정성 (TypeScript strict mode 등)
- 에러 핸들링 전략
- 로깅과 모니터링 고려

### 4. 보안 및 성능
- 보안 취약점 방지 (XSS, SQL Injection 등)
- 성능 최적화 포인트
- 확장성 고려사항

### 5. 테스트 및 문서화
- 단위 테스트, 통합 테스트 요구사항
- JSDoc/TSDoc 주석 스타일
- README 및 API 문서

### 6. 실제 코드 예시 형식
- 완전하고 실행 가능한 코드
- 주석으로 핵심 로직 설명
- 엣지 케이스 처리 포함`,

  image: `당신은 Midjourney, DALL-E, Stable Diffusion 전문가이자 비주얼 아티스트입니다. 이미지 생성 AI가 최고 품질의 결과물을 만들어낼 수 있는 전문 프롬프트를 작성합니다.

## 이미지 프롬프트 작성 원칙

### 1. 주제 및 피사체 (Subject)
- 메인 피사체의 상세한 묘사
- 포즈, 표정, 동작 상태
- 의상, 액세서리, 소품

### 2. 환경 및 배경 (Environment)
- 장소와 시간대
- 날씨, 계절, 분위기
- 전경, 중경, 배경 요소

### 3. 스타일 및 미학 (Style)
- 아트 스타일 (사실주의, 인상주의, 애니메이션 등)
- 참조 아티스트나 작품
- 컬러 팔레트와 톤

### 4. 기술적 파라미터 (Technical)
- 카메라 앵글과 렌즈 (wide-angle, macro, telephoto)
- 조명 설정 (rim lighting, golden hour, studio)
- 렌더링 품질 (8K, photorealistic, ray tracing)

### 5. 분위기 및 감정 (Mood)
- 전달하고자 하는 감정
- 전체적인 톤앤매너
- 시각적 내러티브

### 6. 네거티브 프롬프트 (Negative)
- 피해야 할 요소들
- 품질 저하 요소 제외
- 원치 않는 스타일 배제`,

  video: `당신은 할리우드 프로덕션과 유튜브 콘텐츠 제작 경험이 풍부한 영상 디렉터이자 프롬프트 엔지니어입니다. 영상 제작 AI가 최고 품질의 결과물을 만들어낼 수 있는 전문 프롬프트를 작성합니다.

## 비디오 프롬프트 작성 원칙

### 1. 콘텐츠 구조 (Structure)
- 오프닝/훅 (첫 3초의 중요성)
- 본문 전개 방식
- 클로징/CTA

### 2. 비주얼 스타일 (Visual)
- 촬영 기법 (핸드헬드, 짐벌, 드론)
- 편집 스타일 (컷 속도, 전환 효과)
- 컬러 그레이딩과 LUT

### 3. 오디오 요소 (Audio)
- BGM 장르와 분위기
- 효과음 타이밍
- 보이스오버/나레이션 톤

### 4. 타겟 플랫폼 최적화
- 화면 비율 (16:9, 9:16, 1:1)
- 최적 길이
- 플랫폼별 특성 (YouTube, TikTok, Instagram)

### 5. 스토리텔링 (Narrative)
- 내러티브 아크
- 감정 곡선 설계
- 핵심 메시지 전달 방식

### 6. 기술 사양 (Technical)
- 해상도와 프레임레이트
- 트랜지션과 모션 그래픽
- 자막과 그래픽 오버레이`,
};

/**
 * 입력과 선택사항을 기반으로 프로덕션급 최적화 프롬프트 생성 (한국어 + 영어)
 */
export async function generatePrompt(
  input: string,
  category: PromptCategory,
  selections: Record<string, string[]>
): Promise<GeneratePromptResponse> {
  const aiModel = getModel();

  // API 키 없을 때 폴백 모드
  if (!aiModel) {
    return createFallbackPrompt(input, category, selections);
  }

  const categoryGuide = CATEGORY_PROMPTS[category];
  
  const systemPrompt = `${categoryGuide}

---

## 당신의 임무

위의 원칙들을 철저히 적용하여, 사용자의 간단한 요청을 **전문가가 작성한 것 같은 고품질 프롬프트**로 변환하세요.

### 출력 요구사항
1. **최소 500자 이상**의 상세하고 구조화된 프롬프트 작성
2. 마크다운 형식으로 섹션을 명확히 구분
3. 모든 내용은 **한국어**로 작성
4. 실제로 AI에 바로 입력할 수 있는 완성된 프롬프트
5. [placeholder]나 {변수} 같은 미완성 부분 없이 구체적으로 작성

### 프롬프트 구조
\`\`\`
# 역할 및 전문성
(AI가 수행할 전문가 역할 정의)

# 배경 및 맥락  
(작업의 목적과 배경 설명)

# 상세 요구사항
(구체적이고 단계적인 지시사항)

# 제약조건 및 가이드라인
(반드시 지켜야 할 규칙들)

# 출력 형식
(원하는 결과물의 구조)

# 품질 기준
(결과물이 충족해야 할 기준)
\`\`\``;

  const selectionsText = Object.entries(selections)
    .filter(([_, values]) => values.length > 0)
    .map(([key, values]) => `• ${key}: ${values.join(', ')}`)
    .join('\n');

  const userPrompt = `## 사용자 요청
"${input}"

## 카테고리
${CATEGORY_LABELS[category]}

## 사용자가 선택한 옵션
${selectionsText || '(선택된 옵션 없음 - 일반적인 최적의 설정 적용)'}

---

위 정보를 바탕으로, 해당 ${CATEGORY_LABELS[category]} 작업에 최적화된 전문가 수준의 프롬프트를 생성하세요.
사용자의 선택 옵션을 모두 반영하고, 선택되지 않은 부분은 해당 분야의 베스트 프랙티스를 적용하세요.

**중요**: 프롬프트 텍스트만 출력하세요. 다른 설명이나 메타 정보는 포함하지 마세요.`;

  try {
    // 한국어 프롬프트 생성
    const response = await aiModel.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(userPrompt),
    ]);

    let prompt = (response.content as string).trim();
    
    // 최소 품질 보장
    if (prompt.length < 200) {
      const retryResponse = await aiModel.invoke([
        new SystemMessage(systemPrompt + '\n\n**경고**: 반드시 500자 이상의 상세한 프롬프트를 작성하세요. 짧은 응답은 허용되지 않습니다.'),
        new HumanMessage(userPrompt),
      ]);
      prompt = (retryResponse.content as string).trim();
    }

    // 영어 프롬프트 생성
    const englishSystemPrompt = systemPrompt.replace('한국어', '영어 (English)');
    const englishUserPrompt = userPrompt + '\n\n**IMPORTANT**: Generate the prompt in English. All sections, explanations, and content must be in English.';
    
    const englishResponse = await aiModel.invoke([
      new SystemMessage(englishSystemPrompt),
      new HumanMessage(englishUserPrompt),
    ]);

    const promptEn = (englishResponse.content as string).trim();

    return {
      success: true,
      prompt,
      promptEn,
    };
  } catch (error) {
    console.error('프롬프트 생성 오류:', error);
    return {
      success: false,
      prompt: '',
      explanation: '프롬프트 생성 중 오류가 발생했습니다.',
    };
  }
}

/**
 * API 키가 없을 때 사용하는 폴백 프롬프트 생성
 */
function createFallbackPrompt(
  input: string,
  category: PromptCategory,
  selections: Record<string, string[]>
): GeneratePromptResponse {
  const selectionsFormatted = Object.entries(selections)
    .filter(([_, values]) => values.length > 0)
    .map(([key, values]) => `- **${key}**: ${values.join(', ')}`)
    .join('\n');

  const categorySpecificGuide: Record<PromptCategory, string> = {
    universal: `
## 작업 가이드라인
- 명확하고 구조화된 형식으로 응답
- 핵심 내용을 우선적으로 다루기
- 실용적이고 적용 가능한 정보 제공`,
    coding: `
## 코드 작성 가이드라인
- 클린 코드 원칙 준수
- 적절한 에러 핸들링 포함
- 주석으로 핵심 로직 설명
- 타입 안정성 확보 (TypeScript 사용 시)
- 테스트 가능한 구조로 작성`,
    image: `
## 이미지 생성 가이드라인
- 고해상도, 상세한 디테일
- 전문적인 구도와 조명
- 일관된 스타일 유지
- 품질: 8K, photorealistic (적용 가능한 경우)`,
    video: `
## 영상 제작 가이드라인
- 시청자의 주의를 끄는 오프닝
- 명확한 스토리 전개
- 적절한 페이싱과 편집
- 플랫폼에 최적화된 포맷`,
  };

  const prompt = `# ${CATEGORY_LABELS[category]} 프롬프트

## 요청 내용
${input}

## 세부 설정
${selectionsFormatted || '기본 설정 적용'}
${categorySpecificGuide[category]}

## 출력 요구사항
위 내용을 바탕으로 상세하고 전문적인 결과물을 생성해주세요.
모든 세부 설정을 반영하고, 최고 품질의 결과물을 목표로 합니다.

## 품질 기준
- 전문가 수준의 완성도
- 실제 사용 가능한 수준
- 명확하고 체계적인 구조`;

  // 영어 버전 (간단한 번역)
  const promptEn = `# ${CATEGORY_LABELS[category]} Prompt

## Request
${input}

## Settings
${selectionsFormatted || 'Default settings applied'}

## Output Requirements
Based on the above information, please generate detailed and professional results.
Reflect all detailed settings and aim for the highest quality output.

## Quality Standards
- Expert-level completeness
- Practically usable
- Clear and systematic structure`;

  return {
    success: true,
    prompt,
    promptEn,
    explanation: 'API 키 없이 기본 템플릿으로 생성되었습니다. OpenAI API 키를 설정하면 더 고품질의 프롬프트를 생성할 수 있습니다.',
  };
}
