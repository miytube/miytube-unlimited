
import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { attachSavedPages } from '@/lib/sidebarAttachment';

interface SidebarSubItem {
  id: string;
  label: string;
  path: string;
  subItems?: Array<{ id: string; label: string; path: string }>;
}

interface SidebarLink {
  id: string;
  icon: React.ElementType;
  label: string;
  path: string;
  subItems?: SidebarSubItem[];
}

interface SidebarCategoryProps {
  title: string;
  links: SidebarLink[];
}

interface CollapsibleNavLinkProps {
  item: SidebarLink;
  location: { pathname: string };
}

const NestedSubItem: React.FC<{
  subItem: SidebarSubItem;
  location: { pathname: string };
  index: number;
  isExpanded: boolean;
}> = ({ subItem, location, index, isExpanded: parentExpanded }) => {
  const isSelfActive = location.pathname === subItem.path;
  const isChildActive = subItem.subItems?.some(
    (c) => location.pathname === c.path || location.pathname.startsWith(`${c.path}/`)
  );
  const [open, setOpen] = useState(isSelfActive || isChildActive);
  return (
    <div>
      <div
        className={`flex items-center gap-1 px-3 py-1.5 text-sm rounded-md hover:bg-secondary/60 transition-all duration-200 ${
          isSelfActive || isChildActive ? 'text-primary font-medium' : 'text-muted-foreground'
        } ${parentExpanded ? 'animate-slide-in-item' : ''}`}
        style={{ animationDelay: `${(index + 1) * 30}ms` }}
      >
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); setOpen(!open); }}
          className="p-0.5 hover:text-foreground"
          aria-label={`${open ? 'Collapse' : 'Expand'} ${subItem.label}`}
          aria-expanded={open}
        >
          <ChevronRight size={12} className={`transition-transform ${open ? 'rotate-90' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex-1 text-left"
          aria-expanded={open}
        >
          {subItem.label}
        </button>
      </div>
      {open && (
        <div className="pl-6 space-y-0.5 mt-0.5">
          {subItem.subItems!.map((c) => {
            const cActive = location.pathname === c.path || location.pathname.startsWith(`${c.path}/`);
            return (
              <Link
                key={c.id}
                to={c.path}
                className={`block px-3 py-1 text-sm rounded-md hover:bg-secondary/60 ${
                  cActive ? 'text-primary font-medium' : 'text-muted-foreground'
                }`}
              >
                {c.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};


const CollapsibleNavLink: React.FC<CollapsibleNavLinkProps> = ({ item, location }) => {
  const isActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
  const isChildActive = item.subItems?.some(subItem => 
    location.pathname === subItem.path || location.pathname.startsWith(`${subItem.path}/`)
  );
  
  // Auto-expand if a child is active, otherwise start collapsed
  const [isExpanded, setIsExpanded] = useState(isActive || isChildActive);
  
  const Icon = item.icon;
  const hasSubItems = item.subItems && item.subItems.length > 0;
  
  const handleToggle = (e: React.MouseEvent) => {
    if (hasSubItems) {
      e.preventDefault();
      setIsExpanded(!isExpanded);
    }
  };
  
  if (hasSubItems) {
    return (
      <div className="mb-1">
        <div
          data-sidebar-collapsible-trigger
          data-sidebar-collapsible-state={isExpanded ? 'open' : 'closed'}
          onClick={() => setIsExpanded(!isExpanded)}
          className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-secondary transition-colors cursor-pointer ${
            isActive || isChildActive ? 'bg-secondary font-medium' : ''
          }`}
        >
          <div className="flex flex-1 items-center gap-3 min-w-0">
            <Icon size={20} />
            <span className="truncate">{item.label}</span>
          </div>
          <button
            type="button"
            onClick={handleToggle}
            className="p-1 text-muted-foreground hover:text-foreground"
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${item.label}`}
            aria-expanded={isExpanded}
          >
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${
                isExpanded ? 'rotate-0' : '-rotate-90'
              }`}
            />
          </button>
        </div>

        
        <div 
          className={`overflow-hidden transition-opacity duration-300 ease-out ${
            isExpanded ? 'max-h-none opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="pl-8 space-y-0.5 mt-1">
            <Link
              to={item.path}
              className={`block px-3 py-1.5 text-sm rounded-md hover:bg-secondary/60 transition-all duration-200 ${
                location.pathname === item.path ? 'text-primary font-medium' : 'text-muted-foreground'
              } ${isExpanded ? 'animate-slide-in-item' : ''}`}
              style={{ animationDelay: '0ms' }}
            >
              {item.label}
            </Link>
            {item.subItems!.map((subItem, index) => {
              const isSubActive = location.pathname === subItem.path || location.pathname.startsWith(`${subItem.path}/`);
              const hasNested = subItem.subItems && subItem.subItems.length > 0;

              if (hasNested) {
                return (
                  <NestedSubItem
                    key={subItem.id}
                    subItem={subItem}
                    location={location}
                    index={index}
                    isExpanded={isExpanded}
                  />
                );
              }

              return (
                <Link
                  key={subItem.id}
                  to={subItem.path}
                  className={`block px-3 py-1.5 text-sm rounded-md hover:bg-secondary/60 transition-all duration-200 ${
                    isSubActive ? 'text-primary font-medium' : 'text-muted-foreground'
                  } ${isExpanded ? 'animate-slide-in-item' : ''}`}
                  style={{ animationDelay: `${(index + 1) * 30}ms` }}
                >
                  {subItem.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <Link 
      to={item.path} 
      className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-secondary transition-colors ${
        isActive ? 'bg-secondary font-medium' : ''
      }`}
    >
      <Icon size={20} />
      <span>{item.label}</span>
    </Link>
  );
};

const sortByLabel = <T extends { label: string }>(arr: T[]): T[] =>
  [...arr].sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));

export const SidebarCategoryLinks: React.FC<SidebarCategoryProps> = ({ title, links }) => {
  const location = useLocation();
  const { tree } = useCustomCategories();
  const storageKey = `sidebar-category-${title.toLowerCase().replace(/\s+/g, '-')}`;

  // Saved pages attach to their group by the shared rule that Create Page,
  // search and the Swimming page also use.
  const enrichedLinks = useMemo(
    () => links.map((link) => attachSavedPages(link, tree)),
    [links, tree]
  );

  const sortedLinks = sortByLabel(enrichedLinks).map(link => ({
    ...link,
    subItems: link.subItems ? sortByLabel(link.subItems) : link.subItems,
  }));
  const [isOpen, setIsOpen] = useState(() => {
    const saved = localStorage.getItem(storageKey);
    return saved !== null ? saved === 'true' : true;
  });
  
  const handleToggle = () => {
    const newState = !isOpen;
    setIsOpen(newState);
    localStorage.setItem(storageKey, String(newState));
  };
  
  return (
    <div className="border-t pt-4 mt-4">
      <button
        onClick={handleToggle}
        className="flex items-center justify-between w-full px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
      >
        <span>{title}</span>
        <ChevronDown 
          size={14} 
          className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>
      <div 
        className={`overflow-hidden transition-opacity duration-300 ease-out ${
          isOpen ? 'max-h-none opacity-100 mt-2' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="space-y-1">
          {sortedLinks.map(link => (
            <CollapsibleNavLink key={link.id} item={link} location={location} />
          ))}
        </div>
      </div>
    </div>
  );
};
