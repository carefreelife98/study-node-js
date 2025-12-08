'use client';

import { useState } from 'react';
import { Copy, Check, RefreshCw, Loader2, Sparkles, FileText, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { usePromptStore } from '@/store/prompt-store';
import { PROMPT_CATEGORIES } from '@promptia/shared';
import { cn } from '@/lib/utils';

export function ResultPanel() {
  const {
    generatedPrompt,
    generatedPromptEn,
    isGenerating,
    input,
    category,
    selections,
    generatePrompt,
    language,
    setLanguage,
  } = usePromptStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const textToCopy = language === 'ko' ? generatedPrompt : generatedPromptEn;
    if (!textToCopy) return;
    
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = () => {
    if (input) {
      generatePrompt(input, category, selections);
    }
  };

  const categoryInfo = PROMPT_CATEGORIES[category];
  const currentPrompt = language === 'ko' ? generatedPrompt : generatedPromptEn;
  const wordCount = currentPrompt ? currentPrompt.length : 0;

  // 빈 상태
  if (!generatedPrompt && !isGenerating) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-muted/30 p-8">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
          <FileText className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-2">프롬프트 결과</h3>
        <p className="text-sm text-muted-foreground text-center max-w-xs">
          왼쪽에서 아이디어를 입력하고 옵션을 선택한 후
          <br />
          &quot;완벽한 프롬프트 만들기&quot; 버튼을 클릭하세요
        </p>
      </div>
    );
  }

  // 로딩 상태
  if (isGenerating) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-muted/30 p-8">
        <div className="relative">
          <div className="h-16 w-16 rounded-full border-4 border-muted" />
          <div className="absolute inset-0 h-16 w-16 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        </div>
        <h3 className="text-lg font-semibold mt-6 mb-2">프롬프트 생성 중...</h3>
        <p className="text-sm text-muted-foreground text-center">
          AI가 한국어/영어 프롬프트를 작성하고 있습니다
        </p>
      </div>
    );
  }

  // 결과 상태
  return (
    <div className="h-full flex flex-col bg-muted/30">
      {/* 헤더 */}
      <div className="flex items-center justify-between p-4 border-b bg-background">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <h3 className="font-semibold">생성된 프롬프트</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="secondary" className="text-xs">
                {categoryInfo.icon} {categoryInfo.label}
              </Badge>
              <span className="text-xs text-muted-foreground">{wordCount}자</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRegenerate}
            disabled={isGenerating || !input}
          >
            <RefreshCw className={cn('h-4 w-4 mr-2', isGenerating && 'animate-spin')} />
            재생성
          </Button>
          <Button size="sm" onClick={handleCopy} disabled={!currentPrompt}>
            {copied ? (
              <>
                <Check className="h-4 w-4 mr-2" />
                복사됨
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 mr-2" />
                복사
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 언어 탭 & 내용 */}
      <Tabs value={language} onValueChange={(val) => setLanguage(val as 'ko' | 'en')} className="flex-1 flex flex-col">
        <div className="px-4 pt-3 bg-background border-b">
          <TabsList className="grid w-full max-w-[300px] grid-cols-2">
            <TabsTrigger value="ko" className="gap-2">
              <span className="text-lg">🇰🇷</span>
              한국어
            </TabsTrigger>
            <TabsTrigger value="en" className="gap-2">
              <span className="text-lg">🇺🇸</span>
              English
            </TabsTrigger>
          </TabsList>
        </div>

        {/* 한국어 프롬프트 */}
        <TabsContent value="ko" className="flex-1 mt-0 data-[state=active]:flex data-[state=active]:flex-col">
          <ScrollArea className="flex-1">
            <div className="p-6">
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <div className="whitespace-pre-wrap text-sm leading-relaxed font-mono bg-background rounded-lg p-4 border">
                  {generatedPrompt}
                </div>
              </div>
            </div>
          </ScrollArea>
        </TabsContent>

        {/* 영어 프롬프트 */}
        <TabsContent value="en" className="flex-1 mt-0 data-[state=active]:flex data-[state=active]:flex-col">
          <ScrollArea className="flex-1">
            <div className="p-6">
              {generatedPromptEn ? (
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed font-mono bg-background rounded-lg p-4 border">
                    {generatedPromptEn}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center text-muted-foreground">
                    <Languages className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="text-sm">영어 프롬프트가 생성되지 않았습니다</p>
                    <p className="text-xs mt-1">OpenAI API 키를 설정하면 영어 버전도 생성됩니다</p>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* 푸터 */}
      <Separator />
      <div className="p-3 bg-background">
        <p className="text-xs text-muted-foreground text-center">
          💡 생성된 프롬프트를 복사하여 ChatGPT, Claude, Gemini 등에서 사용하세요
        </p>
      </div>
    </div>
  );
}
