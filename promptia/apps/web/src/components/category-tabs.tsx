'use client';

import { Sparkles, Code2, Image, Video } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePromptStore } from '@/store/prompt-store';
import type { PromptCategory } from '@promptia/shared';

const categories: { id: PromptCategory; label: string; icon: typeof Sparkles }[] = [
  { id: 'universal', label: '만능', icon: Sparkles },
  { id: 'coding', label: '코딩', icon: Code2 },
  { id: 'image', label: '이미지', icon: Image },
  { id: 'video', label: '비디오', icon: Video },
];

export function CategoryTabs() {
  const { category, setCategory } = usePromptStore();

  return (
    <Tabs value={category} onValueChange={(value) => setCategory(value as PromptCategory)}>
      <TabsList className="grid w-full grid-cols-4">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <TabsTrigger key={cat.id} value={cat.id} className="gap-2">
              <Icon className="h-4 w-4" />
              {cat.label}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}


