'use client';

import { useState } from 'react';
import { Copy, Check, RefreshCw, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { usePromptStore } from '@/store/prompt-store';

export function GeneratedPrompt() {
  const { generatedPrompt, isGenerating, input, category, selections, generatePrompt } =
    usePromptStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!generatedPrompt) return;
    await navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = () => {
    generatePrompt(input, category, selections);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-lg">생성된 프롬프트</CardTitle>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={handleRegenerate} disabled={isGenerating}>
            <RefreshCw className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            disabled={!generatedPrompt || isGenerating}
          >
            {copied ? (
              <>
                <Check className="mr-2 h-4 w-4" />
                복사됨
              </>
            ) : (
              <>
                <Copy className="mr-2 h-4 w-4" />
                복사
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isGenerating ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">AI가 최적의 프롬프트를 생성하고 있어요...</p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-muted p-4">
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{generatedPrompt}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
