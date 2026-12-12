import { StoreMenu } from '@/components/car/StoreMenu';
import type { Retailer, Vehicle } from '@/lib/carVehicleInfo';

interface RetailerMenuProps { label: string; retailers: Retailer[]; vehicle: Vehicle; item: string; }

/** Store picker for one item on one vehicle. */
export function RetailerMenu({ label, retailers, vehicle, item }: RetailerMenuProps) {
  return <StoreMenu label={label} ariaLabel={`${label}: ${item}`} links={retailers.map(retailer => ({ name: retailer.name, url: retailer.url(vehicle, item) }))} />;
}
