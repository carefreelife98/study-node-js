'use client';

import { useRef, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { usePromptStore } from '@/store/prompt-store';

export function PromptInput() {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { input, setInput, fetchOptions, isLoading, category, reset } = usePromptStore();

  // 텍스트 영역 자동 리사이즈
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.max(100, textarea.scrollHeight)}px`;
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && input.trim()) {
      e.preventDefault();
      fetchOptions(input, category);
    }
  };

  const handleClear = () => {
    setInput('');
    reset();
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="relative">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="아무거나 써보세요. 완벽한 프롬프트가 됩니다."
            className="min-h-[100px] resize-none text-base pr-10 border-0 focus-visible:ring-0 shadow-none"
            disabled={isLoading}
          />

          {input && !isLoading && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-2 h-8 w-8"
              onClick={handleClear}
            >
              <X className="h-4 w-4" />
            </Button>
          )}

          {isLoading && (
            <div className="absolute right-2 top-2">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t">
          <p className="text-sm text-muted-foreground">
            Enter를 눌러 옵션을 불러오세요
          </p>
          <Button
            onClick={() => fetchOptions(input, category)}
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                분석 중...
              </>
            ) : (
              '옵션 불러오기'
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
