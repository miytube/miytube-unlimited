import React, { useState, useMemo, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CategoryCombobox } from '@/components/upload/CategoryCombobox';
import { TagInput } from '@/components/upload/TagInput';
import { useVideoCategoryChoices } from '@/hooks/useVideoCategoryChoices';
import { findCategoryChoice } from '@/utils/videoCategoryOptions';
import { normalizeCategoryValue } from '@/utils/normalizeCategory';
import { canonicalizeCategoryAssignment } from '@/utils/categoryAssignment';

interface VideoEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  video: {
    id: string;
    title: string;
    description: string;
    category?: string;
    subcategory?: string;
    tags?: string[];
  };
  onSave: (updates: {
    title: string;
    description: string;
    category?: string;
    subcategory?: string;
    tags: string[];
  }) => void;
}

export const VideoEditDialog: React.FC<VideoEditDialogProps> = ({
  open,
  onOpenChange,
  video,
  onSave,
}) => {
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description);
  const [category, setCategory] = useState(normalizeCategoryValue(video.category) || '');
  const [subcategory, setSubcategory] = useState(normalizeCategoryValue(video.subcategory) || '');
  const [tags, setTags] = useState<string[]>(video.tags || []);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [customSubcategories, setCustomSubcategories] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setTitle(video.title);
    setDescription(video.description);
    setCategory(normalizeCategoryValue(video.category) || '');
    setSubcategory(normalizeCategoryValue(video.subcategory) || '');
    setTags(video.tags || []);
  }, [open, video.id, video.title, video.description, video.category, video.subcategory, video.tags]);

  // Same lists as Upload: both forms read the shared category choices.
  const typedCategories = useMemo(
    () => customCategories.map((name) => ({ id: name.toLowerCase().replace(/\s+/g, '-'), name })),
    [customCategories]
  );
  const typedSubcategories = useMemo(
    () => customSubcategories.map((name) => ({ id: name.toLowerCase().replace(/\s+/g, '-'), name })),
    [customSubcategories]
  );
  const { categories: categoryChoices, subcategories: subcategoryOptions } = useVideoCategoryChoices({
    selectedCategory: category,
    typedCategories,
    typedSubcategories,
  });
  const categoryOptions = useMemo(
    () => categoryChoices.map(({ id, name }) => ({ id, name })),
    [categoryChoices]
  );
  // A saved value may differ from the list's id only in spelling (slug vs
  // name); show the matching choice instead of the raw value.
  const categoryValue = findCategoryChoice(categoryChoices, category)?.id || category;
  const subcategoryValue =
    subcategoryOptions.find((option) => option.id === subcategory)?.id ||
    subcategoryOptions.find(
      (option) =>
        normalizeCategoryValue(option.id) === subcategory || normalizeCategoryValue(option.name) === subcategory
    )?.id ||
    subcategory;

  const handleCategoryChange = (value: string) => {
    setCategory(value);
    setSubcategory('');
  };

  const handleAddCustomCategory = (name: string) => {
    setCustomCategories(prev => [...prev, name]);
  };

  const handleAddCustomSubcategory = (name: string) => {
    setCustomSubcategories(prev => [...prev, name]);
  };

  const handleSave = () => {
    const normalized = canonicalizeCategoryAssignment(category, subcategory);
    onSave({
      title,
      description,
      category: normalized.category,
      subcategory: normalized.subcategory,
      tags,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Video</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Video title"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Video description"
              rows={3}
            />
          </div>
          
          <div className="space-y-2">
            <Label>Category</Label>
            <CategoryCombobox
              options={categoryOptions}
              value={categoryValue}
              onValueChange={handleCategoryChange}
              placeholder="Select or enter category"
              onAddCustom={handleAddCustomCategory}
            />
          </div>
          
          <div className="space-y-2">
            <Label>Subcategory</Label>
            <CategoryCombobox
              options={subcategoryOptions}
              value={subcategoryValue}
              onValueChange={setSubcategory}
              placeholder="Select or enter subcategory"
              onAddCustom={handleAddCustomSubcategory}
            />
          </div>
          
          <div className="space-y-2">
            <Label>Tags</Label>
            <TagInput tags={tags} setTags={setTags} />
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
