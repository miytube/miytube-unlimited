import { ChevronDown, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface StoreMenuProps { label: string; ariaLabel?: string; links: { name: string; url: string }[]; }

/** Store picker: every choice opens the store in a new tab. */
export function StoreMenu({ label, ariaLabel, links }: StoreMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="min-h-11 w-full justify-between sm:w-auto" aria-label={ariaLabel ?? label}>
          {label} <ChevronDown className="ml-2 h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="car-page w-64 border-border bg-popover">
        {links.map(link => (
          <DropdownMenuItem key={link.name} asChild className="min-h-10 cursor-pointer">
            <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3">
              {link.name} <ExternalLink className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
