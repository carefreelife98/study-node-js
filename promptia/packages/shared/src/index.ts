// 프롬프트 카테고리
export type PromptCategory = 'universal' | 'coding' | 'image' | 'video';

export const PROMPT_CATEGORIES: Record<PromptCategory, { label: string; icon: string }> = {
  universal: { label: '만능', icon: '✨' },
  coding: { label: '코딩', icon: '💻' },
  image: { label: '이미지', icon: '🎨' },
  video: { label: '비디오', icon: '🎬' },
};

// 컨텍스트 옵션 - LLM이 동적으로 생성
export interface ContextOption {
  id: string;
  label: string;
  options: string[];
}

// API 요청/응답 타입
export interface GenerateOptionsRequest {
  input: string;
  category: PromptCategory;
}

export interface GenerateOptionsResponse {
  success: boolean;
  options: ContextOption[];
  suggestedSelections: Record<string, string[]>;
}

export interface GeneratePromptRequest {
  input: string;
  category: PromptCategory;
  selections: Record<string, string[]>;
}

export interface GeneratePromptResponse {
  success: boolean;
  prompt: string;
  promptEn?: string; // 영어 버전 프롬프트
  explanation?: string;
}

// 히스토리 타입
export interface PromptHistory {
  id: string;
  input: string;
  category: PromptCategory;
  selections: Record<string, string[]>;
  generatedPrompt: string;
  generatedPromptEn?: string; // 영어 버전 프롬프트
  createdAt: string;
}
