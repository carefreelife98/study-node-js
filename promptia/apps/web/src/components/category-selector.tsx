'use client';

import { motion } from 'framer-motion';
import { Check, Sparkles, Code2, Image, Video } from 'lucide-react';
import clsx from 'clsx';
import type { PromptCategory } from '@promptia/shared';

interface CategorySelectorProps {
  selected: PromptCategory;
  onSelect: (category: PromptCategory) => void;
}

const categories: { id: PromptCategory; label: string; icon: typeof Sparkles }[] = [
  { id: 'universal', label: '만능', icon: Sparkles },
  { id: 'coding', label: '코딩', icon: Code2 },
  { id: 'image', label: '이미지', icon: Image },
  { id: 'video', label: '비디오', icon: Video },
];

export function CategorySelector({ selected, onSelect }: CategorySelectorProps) {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {categories.map((cat) => {
        const Icon = cat.icon;
        const isSelected = selected === cat.id;

        return (
          <motion.button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={clsx(
              'flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium',
              'border transition-all duration-200',
              isSelected
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
            )}
          >
            <Icon className="w-4 h-4" />
            <span>{cat.label}</span>
            {isSelected && (
              <motion.span
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <Check className="w-4 h-4" />
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}


