'use client';

import { Sidebar } from '@/components/sidebar';
import { PromptInput } from '@/components/prompt-input';
import { CategoryTabs } from '@/components/category-tabs';
import { ContextOptions } from '@/components/context-options';
import { ResultPanel } from '@/components/result-panel';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { usePromptStore } from '@/store/prompt-store';

export default function Home() {
  const { options, generatedPrompt, isGenerating } = usePromptStore();

  return (
    <div className="flex h-screen">
      <Sidebar />

      <main className="flex-1 ml-64 h-screen">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          {/* Left Panel - Input */}
          <ResizablePanel defaultSize={50} minSize={35}>
            <ScrollArea className="h-full">
              <div className="p-6 space-y-6">
                {/* Header */}
                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight">Promptia</h1>
                  <p className="text-sm text-muted-foreground">
                    아이디어를 입력하면 완벽한 프롬프트로 변환해 드립니다
                  </p>
                </div>

                {/* Category Tabs */}
                <CategoryTabs />

                {/* Prompt Input */}
                <PromptInput />

                {/* Context Options */}
                {options.length > 0 && <ContextOptions />}
              </div>
            </ScrollArea>
          </ResizablePanel>

          {/* Resize Handle */}
          <ResizableHandle withHandle />

          {/* Right Panel - Result */}
          <ResizablePanel defaultSize={50} minSize={30}>
            <ResultPanel />
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>
    </div>
  );
}
