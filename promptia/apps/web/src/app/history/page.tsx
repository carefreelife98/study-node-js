'use client';

import { useState } from 'react';
import { Sidebar } from '@/components/sidebar';
import { usePromptStore } from '@/store/prompt-store';
import { Copy, Check, Trash2, Sparkles, Code2, Image, Video, ChevronDown } from 'lucide-react';
import { PROMPT_CATEGORIES, type PromptCategory } from '@promptia/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

const categoryIcons: Record<PromptCategory, typeof Sparkles> = {
  universal: Sparkles,
  coding: Code2,
  image: Image,
  video: Video,
};

export default function HistoryPage() {
  const { history, deleteHistoryItem, clearHistory } = usePromptStore();

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <main className="flex-1 ml-64">
        <div className="container max-w-3xl mx-auto py-12 px-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight">내가 만든 프롬프트</h1>
              <p className="text-muted-foreground">
                총 {history.length}개의 프롬프트가 저장되어 있습니다
              </p>
            </div>

            {history.length > 0 && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (confirm('모든 히스토리를 삭제하시겠습니까?')) {
                    clearHistory();
                  }
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                전체 삭제
              </Button>
            )}
          </div>

          {/* Content */}
          {history.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
                  <Sparkles className="h-8 w-8 text-muted-foreground" />
                </div>
                <h2 className="text-lg font-semibold mb-2">아직 생성한 프롬프트가 없어요</h2>
                <p className="text-sm text-muted-foreground">
                  홈에서 아이디어를 입력하고 완벽한 프롬프트를 만들어보세요!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {history.map((item) => (
                <HistoryCard
                  key={item.id}
                  item={item}
                  onDelete={() => deleteHistoryItem(item.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

interface HistoryCardProps {
  item: {
    id: string;
    input: string;
    category: PromptCategory;
    generatedPrompt: string;
    createdAt: string;
  };
  onDelete: () => void;
}

function HistoryCard({ item, onDelete }: HistoryCardProps) {
  const [copied, setCopied] = useState(false);
  const Icon = categoryIcons[item.category];
  const categoryInfo = PROMPT_CATEGORIES[item.category];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(item.generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card>
      <Accordion type="single" collapsible>
        <AccordionItem value="content" className="border-0">
          <CardHeader className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">{item.input}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground">
                      {formatDate(item.createdAt)}
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {categoryInfo.icon} {categoryInfo.label}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={handleCopy}>
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                <AccordionTrigger className="p-0 hover:no-underline">
                  <span className="sr-only">토글</span>
                </AccordionTrigger>
              </div>
            </div>
          </CardHeader>
          <AccordionContent>
            <CardContent className="pt-0 pb-4">
              <div className="rounded-lg bg-muted p-4">
                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                  {item.generatedPrompt}
                </p>
              </div>
            </CardContent>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </Card>
  );
}
