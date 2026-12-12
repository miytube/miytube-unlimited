
import { useState, useEffect } from 'react';
import { parseUploadTag } from '@/lib/obdCodes';

interface UseVideoMetadataProps {
  defaultTitle?: string;
  defaultDescription?: string;
  defaultCategory?: string;
}

export const useVideoMetadata = ({
  defaultTitle = '',
  defaultDescription = '',
  defaultCategory = ''
}: UseVideoMetadataProps = {}) => {
  const [videoTitle, setVideoTitle] = useState<string>(defaultTitle || '');
  const [videoDescription, setVideoDescription] = useState<string>(defaultDescription || '');
  const [selectedCategory, setSelectedCategory] = useState<string>(defaultCategory || '');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('');
  // An upload link such as /upload/video?tag=P0420 starts the form with that tag.
  const [linkTag] = useState(() => parseUploadTag(new URLSearchParams(window.location.search).get('tag')));
  const [tags, setTags] = useState<string[]>(linkTag ? [linkTag] : []);

  // Set default values when props change
  useEffect(() => {
    if (defaultTitle && videoTitle === '') setVideoTitle(defaultTitle);
    if (defaultDescription && videoDescription === '') setVideoDescription(defaultDescription);
    if (defaultCategory && selectedCategory === '') setSelectedCategory(defaultCategory);
  }, [defaultTitle, defaultDescription, defaultCategory, videoTitle, videoDescription, selectedCategory]);

  const extractTagsFromFilename = (fileName: string) => {
    const potentialTags = fileName
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(' ')
      .filter(word => word.length > 3)
      .slice(0, 3);
    
    if (potentialTags.length > 0) {
      setTags(linkTag ? [...new Set([linkTag, ...potentialTags])] : potentialTags);
    }
  };

  const setMetadataFromFile = (file: File) => {
    if (!file) return;
    
    const fileName = file.name.split('.').slice(0, -1).join('.');
    
    if (videoTitle === '') {
      setVideoTitle(fileName);
    }
    
    if (videoDescription === '') {
      setVideoDescription(`${file.type.includes('audio') ? 'Audio' : 'Video'} about ${fileName}`);
    }
    
    extractTagsFromFilename(fileName);
  };

  return {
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
    setMetadataFromFile
  };
};
