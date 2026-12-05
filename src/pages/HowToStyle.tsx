
import React from 'react';
import GenericCategoryPage from '@/components/GenericCategoryPage';
import { Scissors } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';

const HowToStyle = () => {
  const { tree } = useCustomCategories();
  const category = tree.find((item) => item.slug === 'how-to-style');
  return (
    <GenericCategoryPage 
      title="How To"
      filterCategory="how-to-style"
      description="Learn how to do things and discover the latest style trends"
      Icon={Scissors}
    >
      {category && category.subcategories.length > 0 && (
        <Collapsible defaultOpen className="mb-8">
          <CollapsibleTrigger asChild>
            <Button variant="outline" className="gap-2">How To Categories <ChevronDown size={16} /></Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {category.subcategories.map((sub) => (
              <Link key={sub.id} to={`/c/how-to-style/${sub.slug}`} className="text-primary hover:underline py-2">
                {sub.name}
              </Link>
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </GenericCategoryPage>
  );
};

export default HowToStyle;
