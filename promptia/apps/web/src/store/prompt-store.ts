import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PromptCategory, ContextOption, PromptHistory } from '@promptia/shared';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface PromptState {
  // 입력 상태
  input: string;
  category: PromptCategory;
  
  // 옵션 상태
  options: ContextOption[];
  selections: Record<string, string[]>;
  suggestedSelections: Record<string, string[]>;
  
  // 생성 상태
  generatedPrompt: string;
  generatedPromptEn: string; // 영어 버전 프롬프트
  isLoading: boolean;
  isGenerating: boolean;
  
  // 언어 선택
  language: 'ko' | 'en'; // 'ko' = 한국어, 'en' = 영어
  
  // 히스토리
  history: PromptHistory[];
  
  // 액션
  setInput: (input: string) => void;
  setCategory: (category: PromptCategory) => void;
  toggleSelection: (optionId: string, value: string) => void;
  fetchOptions: (input: string, category: PromptCategory) => Promise<void>;
  generatePrompt: (input: string, category: PromptCategory, selections: Record<string, string[]>) => Promise<void>;
  setLanguage: (language: 'ko' | 'en') => void;
  reset: () => void;
  clearHistory: () => void;
  deleteHistoryItem: (id: string) => void;
}

export const usePromptStore = create<PromptState>()(
  persist(
    (set, get) => ({
      // 초기 상태
      input: '',
      category: 'universal',
      options: [],
      selections: {},
      suggestedSelections: {},
      generatedPrompt: '',
      generatedPromptEn: '',
      isLoading: false,
      isGenerating: false,
      language: 'ko',
      history: [],

      // 액션
      setInput: (input) => set({ input }),
      
      setCategory: (category) => {
        set({ category, options: [], selections: {}, suggestedSelections: {} });
      },

      toggleSelection: (optionId, value) => {
        const { selections } = get();
        const current = selections[optionId] || [];
        const updated = current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value];
        
        set({
          selections: {
            ...selections,
            [optionId]: updated,
          },
        });
      },

      fetchOptions: async (input, category) => {
        if (!input.trim()) return;
        
        set({ isLoading: true });
        
        try {
          const response = await fetch(`${API_URL}/api/prompt/options`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ input, category }),
          });
          
          const data = await response.json();
          
          if (data.success) {
            set({
              options: data.options,
              suggestedSelections: data.suggestedSelections,
              selections: data.suggestedSelections,
            });
          }
        } catch (error) {
          console.error('옵션 불러오기 실패:', error);
        } finally {
          set({ isLoading: false });
        }
      },

      generatePrompt: async (input, category, selections) => {
        if (!input.trim()) return;
        
        set({ isGenerating: true });
        
        try {
          const response = await fetch(`${API_URL}/api/prompt/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ input, category, selections }),
          });
          
          const data = await response.json();
          
          if (data.success) {
            const historyItem: PromptHistory = {
              id: crypto.randomUUID(),
              input,
              category,
              selections,
              generatedPrompt: data.prompt,
              generatedPromptEn: data.promptEn,
              createdAt: new Date().toISOString(),
            };
            
            set((state) => ({
              generatedPrompt: data.prompt,
              generatedPromptEn: data.promptEn || '',
              history: [historyItem, ...state.history].slice(0, 50), // 최근 50개만 유지
            }));
          }
        } catch (error) {
          console.error('프롬프트 생성 실패:', error);
        } finally {
          set({ isGenerating: false });
        }
      },

      setLanguage: (language) => set({ language }),

      reset: () => {
        set({
          input: '',
          options: [],
          selections: {},
          suggestedSelections: {},
          generatedPrompt: '',
          generatedPromptEn: '',
        });
      },

      clearHistory: () => set({ history: [] }),
      
      deleteHistoryItem: (id) => {
        set((state) => ({
          history: state.history.filter((item) => item.id !== id),
        }));
      },
    }),
    {
      name: 'promptia-storage',
      partialize: (state) => ({ history: state.history }),
    }
  )
);
