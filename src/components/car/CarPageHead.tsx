import { Helmet } from 'react-helmet-async';

/** Loads the CarVehicleInfo typeface only on the car pages, so no other page pays for it. */
export function CarPageHead() {
  return (
    <Helmet>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" />
    </Helmet>
  );
}
