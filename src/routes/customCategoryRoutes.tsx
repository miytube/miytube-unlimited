import { Navigate, Route } from 'react-router-dom';
import CustomCategoryPage from '@/pages/CustomCategoryPage';
import GenericSubcategoryPage from '@/pages/categories/GenericSubcategoryPage';

export const customCategoryRoutes = [
  <Route key="cc-retired-college-championship" path="/sports/college/regular-season-college-football-championship-game" element={<Navigate to="/sports/college/college-football-regular-season-conferences-championship-gam" replace />} />,
  <Route key="cc-retired-college-championship-custom" path="/c/college-sports/regular-season-college-football-championship-game" element={<Navigate to="/sports/college/college-football-regular-season-conferences-championship-gam" replace />} />,
  <Route key="cc-travel-events-cities" path="/c/travel-events/cities" element={<Navigate to="/travel-events/cities-towns" replace />} />,
  <Route key="cc-travel-events-cities-towns" path="/c/travel-events/cities-towns" element={<Navigate to="/travel-events/cities-towns" replace />} />,
  <Route key="cc-travel-events-travel-cities" path="/c/travel-events/travel-cities" element={<Navigate to="/travel-events/cities-towns" replace />} />,
  <Route key="cc-cfp-legacy" path="/c/college-sports/college-football-playoffs-games" element={<Navigate to="/sports/college/cfp" replace />} />,
  <Route key="cc-cfp-legacy-2" path="/c/college-sports/college-football-playoffs" element={<Navigate to="/sports/college/cfp" replace />} />,
  <Route key="cc-stoic-quotes-legacy" path="/c/riddles/stoic-quotes" element={<Navigate to="/c/education/stoic-quotes" replace />} />,
  <Route key="cc-cat" path="/c/:categorySlug" element={<CustomCategoryPage mode="category" />} />,
  <Route
    key="cc-sub"
    path="/c/:categorySlug/:subSlug"
    element={<CustomCategoryPage mode="subcategory" />}
  />,
  <Route
    key="cc-watch"
    path="/c/:categorySlug/:subSlug/:watchSlug"
    element={<CustomCategoryPage mode="watch" />}
  />,
  <Route key="cc-native-sub" path="/:categorySlug/:subSlug" element={<GenericSubcategoryPage />} />,
  <Route key="cc-native-watch" path="/:categorySlug/:subSlug/:watchSlug" element={<GenericSubcategoryPage />} />,
  <Route key="cc-native-nested-sub" path="/:categorySlug/:sectionSlug/:subSlug" element={<GenericSubcategoryPage />} />,
  <Route key="cc-native-nested-watch" path="/:categorySlug/:sectionSlug/:subSlug/:watchSlug" element={<GenericSubcategoryPage />} />,
];
