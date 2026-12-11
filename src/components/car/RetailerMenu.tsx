import { ChevronDown, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { Retailer, Vehicle } from '@/lib/carVehicleInfo';

interface RetailerMenuProps { label: string; retailers: Retailer[]; vehicle: Vehicle; item: string; }

/** Store picker: every choice opens the store in a new tab. */
export function RetailerMenu({ label, retailers, vehicle, item }: RetailerMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="min-h-11 w-full justify-between sm:w-auto" aria-label={`${label}: ${item}`}>
          {label} <ChevronDown className="ml-2 h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="car-page w-64 border-border bg-popover">
        {retailers.map(retailer => (
          <DropdownMenuItem key={retailer.name} asChild className="min-h-10 cursor-pointer">
            <a href={retailer.url(vehicle, item)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3">
              {retailer.name} <ExternalLink className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
