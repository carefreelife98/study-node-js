'use client';

import { Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Toggle } from '@/components/ui/toggle';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { usePromptStore } from '@/store/prompt-store';

export function ContextOptions() {
  const {
    options,
    selections,
    toggleSelection,
    generatePrompt,
    isGenerating,
    input,
    category,
  } = usePromptStore();

  const handleGenerate = () => {
    generatePrompt(input, category, selections);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">프롬프트 옵션</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Accordion type="multiple" defaultValue={options.map((o) => o.id)} className="w-full">
          {options.map((option) => (
            <AccordionItem key={option.id} value={option.id}>
              <AccordionTrigger className="text-sm font-medium">
                {option.label}
              </AccordionTrigger>
              <AccordionContent>
                <div className="flex flex-wrap gap-2 pt-2">
                  {option.options.map((opt) => {
                    const isSelected = (selections[option.id] || []).includes(opt);
                    return (
                      <Toggle
                        key={opt}
                        variant="outline"
                        size="sm"
                        pressed={isSelected}
                        onPressedChange={() => toggleSelection(option.id, opt)}
                        className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                      >
                        {opt}
                      </Toggle>
                    );
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <Button className="w-full" size="lg" onClick={handleGenerate} disabled={isGenerating}>
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              프롬프트 생성 중...
            </>
          ) : (
            '완벽한 프롬프트 만들기'
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
