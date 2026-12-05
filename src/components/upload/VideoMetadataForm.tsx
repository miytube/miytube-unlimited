import React, { useEffect, useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { TagInput } from './TagInput';
import { CategoryCombobox } from './CategoryCombobox';
import { getSubcategoryOptionsForCategory } from '@/utils/subcategoryOptions';
import { getKnownParentCategoryOptions } from '@/utils/categoryAssignment';
import { useAIAutoTag } from '@/hooks/useAIAutoTag';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { QUALITY_LABELS, type VideoQuality } from '@/utils/videoTranscoder';
import { canonicalHowToCategory } from '@/utils/howToCategory';

interface Category {
  id: string;
  name: string;
  subcategories?: Array<{id: string, name: string}>;
}

interface VideoMetadataFormProps {
  videoTitle: string;
  setVideoTitle: (title: string) => void;
  videoDescription: string;
  setVideoDescription: (description: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  selectedSubcategory: string;
  setSelectedSubcategory: (subcategory: string) => void;
  tags: string[];
  setTags: (tags: string[]) => void;
  categories: Category[];
  defaultTitle?: string;
  defaultDescription?: string;
  defaultCategory?: string;
  videoQuality?: VideoQuality;
  setVideoQuality?: (q: VideoQuality) => void;
  showQualitySelector?: boolean;
}

export const VideoMetadataForm: React.FC<VideoMetadataFormProps> = ({
  videoTitle,
  setVideoTitle,
  videoDescription,
  setVideoDescription,
  selectedCategory,
  setSelectedCategory,
  selectedSubcategory,
  setSelectedSubcategory,
  tags,
  setTags,
  categories,
  defaultTitle,
  defaultDescription,
  defaultCategory,
  videoQuality = 'original',
  setVideoQuality,
  showQualitySelector = false,
}) => {
  const [customCategories, setCustomCategories] = useState<Category[]>([]);
  const [customSubcategories, setCustomSubcategories] = useState<Array<{id: string, name: string}>>([]);
  const { tree: savedCustomCategoryTree } = useCustomCategories();
  const { analyzeContent, isAnalyzing } = useAIAutoTag();

  const handleAIAutoTag = async () => {
    if (!videoTitle.trim()) return;
    const result = await analyzeContent(
      videoTitle,
      videoDescription,
      undefined,
      undefined,
      selectedCategory ? [selectedCategory] : [],
      selectedSubcategory ? [selectedSubcategory] : [],
    );
    if (result) {
      if (result.suggestedTags?.length) setTags([...new Set([...tags, ...result.suggestedTags])]);
      if (result.improvedDescription && !videoDescription.trim()) setVideoDescription(result.improvedDescription);
    }
  };

  // Set default values when props change
  useEffect(() => {
    if (defaultTitle && !videoTitle) setVideoTitle(defaultTitle);
    if (defaultDescription && !videoDescription) setVideoDescription(defaultDescription);
    if (defaultCategory && !selectedCategory) setSelectedCategory(defaultCategory);
  }, [defaultTitle, defaultDescription, defaultCategory, videoTitle, videoDescription, selectedCategory]);

  const savedCustomCategories = useMemo<Category[]>(() => {
    return savedCustomCategoryTree.map((cat) => ({
      id: cat.slug,
      name: cat.name,
      subcategories: cat.subcategories.flatMap((sub) => {
        const watchPages = sub.watch_pages.map((watch) => ({ id: watch.slug, name: watch.name }));
        return [{ id: sub.slug, name: sub.name }, ...watchPages];
      }),
    }));
  }, [savedCustomCategoryTree]);

  // Always include every known parent category (e.g. "Pets & Animals") so the
  // combobox's fuzzy/typo matcher has a complete list to compare against.
  // Without this, hardcoded category props can miss canonical categories and
  // typos like "pets & aniamls" get accepted as new custom categories.
  const knownParentCategories = useMemo<Category[]>(
    () => getKnownParentCategoryOptions().map((c) => ({ id: c.id, name: c.name, subcategories: [] })),
    []
  );

  // Normalize ids/names so "MMA & Fighting", "mma-and-fighting" and
  // "mma & fighting" all resolve to the same category bucket.
  const normKey = (value: string) =>
    (value || '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  // Combine built-in, known canonical, saved custom, and newly typed categories
  const allCategories = useMemo(() => {
    const merged = new Map<string, Category>();
    [...categories, ...knownParentCategories, ...savedCustomCategories, ...customCategories].forEach((cat) => {
      const isHowTo = canonicalHowToCategory(cat.id) === 'how-to-style' || canonicalHowToCategory(cat.name) === 'how-to-style';
      const key = isHowTo ? 'how-to-style' : normKey(cat.name) || normKey(cat.id);
      const existing = merged.get(key);
      merged.set(key, {
        id: isHowTo ? 'how-to-style' : existing?.id || cat.id,
        name: isHowTo ? 'How To' : existing?.name || cat.name,
        subcategories: [...(existing?.subcategories || []), ...(cat.subcategories || [])],
      });
    });
    return Array.from(merged.values());
  }, [categories, knownParentCategories, savedCustomCategories, customCategories]);

  // Match the selected category by id OR name (normalized), so the subcategory
  // list always fills in even when the stored value is a slug or a typed name.
  const selectedCategoryObj = useMemo(() => {
    if (!selectedCategory) return undefined;
    const key = normKey(canonicalHowToCategory(selectedCategory));
    return (
      allCategories.find((cat) => cat.id === selectedCategory) ||
      allCategories.find((cat) => normKey(cat.id) === key || normKey(cat.name) === key)
    );
  }, [allCategories, selectedCategory]);

  const builtInSubcategories = selectedCategoryObj?.subcategories || [];

  // If the typed category is actually a saved subcategory (e.g. "NFL" under
  // Sports), offer its watch pages instead of an empty list.
  const nestedCustomSubcategories = useMemo<Array<{ id: string; name: string }>>(() => {
    if (!selectedCategory) return [];
    const key = normKey(selectedCategory);
    const results: Array<{ id: string; name: string }> = [];
    savedCustomCategoryTree.forEach((cat) => {
      cat.subcategories.forEach((sub) => {
        if (normKey(sub.slug) === key || normKey(sub.name) === key) {
          sub.watch_pages.forEach((w) => results.push({ id: w.slug, name: w.name }));
        }
      });
    });
    return results;
  }, [savedCustomCategoryTree, selectedCategory]);

  // Saved subcategories/watch pages from ANY admin category matching the
  // selection by slug OR name, so differently named parents that share a slug
  // (e.g. "How To" vs "How-to & Style", both how-to-style) are never dropped.
  const savedSubcategoriesForSelection = useMemo<Array<{ id: string; name: string }>>(() => {
    if (!selectedCategory) return [];
    const keys = new Set(
      [selectedCategory, selectedCategoryObj?.id, selectedCategoryObj?.name]
        .filter(Boolean)
        .map((v) => normKey(v as string))
    );
    const results: Array<{ id: string; name: string }> = [];
    savedCustomCategoryTree.forEach((cat) => {
      if (!keys.has(normKey(cat.slug)) && !keys.has(normKey(cat.name))) return;
      cat.subcategories.forEach((sub) => {
        results.push({ id: sub.slug, name: sub.name });
        sub.watch_pages.forEach((w) => results.push({ id: w.slug, name: w.name }));
      });
    });
    return results;
  }, [savedCustomCategoryTree, selectedCategory, selectedCategoryObj]);

  // Get predefined subcategories from our comprehensive list
  const predefinedSubcategories = useMemo(() => {
    if (!selectedCategory) return [];
    return [
      ...getSubcategoryOptionsForCategory(selectedCategory),
      ...(selectedCategoryObj ? getSubcategoryOptionsForCategory(selectedCategoryObj.id) : []),
    ];
  }, [selectedCategory, selectedCategoryObj]);

  // Merge all subcategory sources: built-in, predefined, and custom
  const allSubcategories = useMemo(() => {
    const merged = new Map<string, { id: string; name: string }>();

    const add = (sub: { id: string; name: string }) => {
      const key = normKey(sub.name) || normKey(sub.id);
      if (!key || merged.has(key)) return;
      merged.set(key, sub);
    };

    builtInSubcategories.forEach(add);
    savedSubcategoriesForSelection.forEach(add);
    predefinedSubcategories.forEach(add);
    nestedCustomSubcategories.forEach(add);
    customSubcategories.forEach(add);

    return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [builtInSubcategories, savedSubcategoriesForSelection, predefinedSubcategories, nestedCustomSubcategories, customSubcategories]);

  const handleAddCustomCategory = (customName: string) => {
    const newCategory: Category = {
      id: customName.toLowerCase().replace(/\s+/g, '-'),
      name: customName,
      subcategories: []
    };
    setCustomCategories(prev => [...prev, newCategory]);
  };

  const handleAddCustomSubcategory = (customName: string) => {
    const newSubcategory = {
      id: customName.toLowerCase().replace(/\s+/g, '-'),
      name: customName
    };
    setCustomSubcategories(prev => [...prev, newSubcategory]);
  };

  // Reset custom subcategories when category changes
  useEffect(() => {
    setCustomSubcategories([]);
  }, [selectedCategory]);

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="video-title" className="block text-sm font-medium mb-2">
          Video Title
        </label>
        <Input
          id="video-title"
          placeholder={defaultTitle || "Enter video title"}
          value={videoTitle}
          onChange={(e) => setVideoTitle(e.target.value)}
          className="w-full"
        />
      </div>
      
      <div>
        <label htmlFor="video-description" className="block text-sm font-medium mb-2">
          Description
        </label>
        <textarea
          id="video-description"
          placeholder={defaultDescription || "Enter video description"}
          value={videoDescription}
          onChange={(e) => setVideoDescription(e.target.value)}
          className="w-full p-2 rounded-md border bg-background min-h-[100px]"
        />
      </div>

      <div className="flex flex-col md:flex-row md:gap-4">
        <div className="flex-1 mb-4 md:mb-0">
          <label htmlFor="category-select" className="block text-sm font-medium mb-2">
            Category
          </label>
          <CategoryCombobox
            options={allCategories.map(cat => ({ id: cat.id, name: cat.name }))}
            value={selectedCategory}
            onValueChange={(value) => {
              setSelectedCategory(value);
              setSelectedSubcategory('');
            }}
            placeholder="Select or add category..."
            emptyText="No categories found."
            onAddCustom={handleAddCustomCategory}
          />
        </div>
        
        <div className="flex-1">
          <label htmlFor="subcategory-select" className="block text-sm font-medium mb-2">
            Subcategory
          </label>
          <CategoryCombobox
            options={allSubcategories.map(sub => ({ id: sub.id, name: sub.name }))}
            value={selectedSubcategory}
            onValueChange={setSelectedSubcategory}
            placeholder={!selectedCategory ? "Select a category first" : "Select or add subcategory..."}
            emptyText={!selectedCategory ? "Select a category first" : "No subcategories found."}
            disabled={!selectedCategory}
            onAddCustom={handleAddCustomSubcategory}
            autoOpenKey={selectedCategory}
          />
        </div>
      </div>
      
      <TagInput tags={tags} setTags={setTags} />

      {showQualitySelector && setVideoQuality && (
        <div>
          <label htmlFor="video-quality" className="block text-sm font-medium mb-2">
            Upload Quality
          </label>
          <Select value={videoQuality} onValueChange={(v) => setVideoQuality(v as VideoQuality)}>
            <SelectTrigger id="video-quality" className="w-full">
              <SelectValue placeholder="Choose upload quality" />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(QUALITY_LABELS) as VideoQuality[]).map((q) => (
                <SelectItem key={q} value={q}>
                  {QUALITY_LABELS[q]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            Lower quality re-encodes the video in your browser before upload — much faster for large files.
          </p>
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        onClick={handleAIAutoTag}
        disabled={isAnalyzing || !videoTitle.trim()}
        className="w-full flex items-center gap-2"
      >
        {isAnalyzing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Sparkles className="h-4 w-4 text-primary" />
        )}
        {isAnalyzing ? 'AI Analyzing...' : 'AI Auto-Tag'}
      </Button>
    </div>
  );
};
