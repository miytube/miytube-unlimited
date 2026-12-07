// Every expandable group the MiyTube sidebar renders, in display order.
// Create Page, sidebar search and the video category pickers read this list,
// so a group offered there is one visitors can actually open.
import { entertainmentMediaLinks } from './EntertainmentMediaLinks';
import { filmAnimationLinks } from './FilmAnimationLinks';
import { hollywoodLinks } from './HollywoodLinks';
import { comedyFunnyLinks } from './ComedyFunnyLinks';
import { musicFullLinks } from './MusicFullLinks';
import { audioMusicVideosLinks } from './AudioMusicVideosLinks';
import { gamingHobbiesLinks } from './GamingHobbiesLinks';
import { sportsExtendedLinks } from './SportsExtendedLinks';
import { aiTechnologyLinks } from './AITechnologyLinks';
import { educationAndInformationLinks } from './EducationInformationLinks';
import { kidsEducationLinks } from './KidsEducationLinks';
import { howToEducationLinks } from './HowToEducationLinks';
import { documentAndMediaLinks } from './DocumentMediaLinks';
import { historyArtifactsLinks } from './HistoryArtifactsLinks';
import { businessFinanceLinks } from './BusinessFinanceLinks';
import { realEstateLinks } from './RealEstateLinks';
import { governmentPoliticsLinks } from './GovernmentPoliticsLinks';
import { crimeJusticeLinks } from './CrimeJusticeLinks';
import { lifestyleRelationshipsLinks } from './LifestyleRelationshipsLinks';
import { peopleWorkersLinks } from './PeopleWorkersLinks';
import { fitnessHealthLinks } from './FitnessHealthLinks';
import { modelsPhotosLinks } from './ModelsPhotosLinks';
import { foodDrinksLinks } from './FoodDrinksLinks';
import { animalsNatureLinks } from './AnimalsNatureLinks';
import { environmentAndWeatherLinks } from './EnvironmentWeatherLinks';
import { travelPlacesLinks } from './TravelPlacesLinks';
import { aviationTransportLinks } from './AviationTransportLinks';
import type { SidebarGroupLink } from '@/lib/sidebarAttachment';

export interface SidebarSection {
  /** Name of the component Sidebar.tsx renders for this section. */
  component: string;
  title: string;
  links: SidebarGroupLink[];
}

export const sidebarSections: SidebarSection[] = [
  { component: 'EntertainmentMediaLinks', title: 'ENTERTAINMENT & MEDIA', links: entertainmentMediaLinks },
  { component: 'FilmAnimationLinks', title: 'Film & Animation', links: filmAnimationLinks },
  { component: 'HollywoodLinks', title: 'Hollywood', links: hollywoodLinks },
  { component: 'ComedyFunnyLinks', title: 'COMEDY & FUNNY', links: comedyFunnyLinks },
  { component: 'MusicFullLinks', title: 'MUSIC', links: musicFullLinks },
  { component: 'AudioMusicVideosLinks', title: 'AUDIO MUSIC VIDEOS', links: audioMusicVideosLinks },
  { component: 'GamingHobbiesLinks', title: 'GAMING & HOBBIES', links: gamingHobbiesLinks },
  { component: 'SportsExtendedLinks', title: 'SPORTS', links: sportsExtendedLinks },
  { component: 'AITechnologyLinks', title: 'AI & TECHNOLOGY', links: aiTechnologyLinks },
  { component: 'EducationInformationLinks', title: 'EDUCATION & INFORMATION', links: educationAndInformationLinks },
  { component: 'KidsEducationLinks', title: 'KIDS', links: kidsEducationLinks },
  { component: 'HowToEducationLinks', title: 'HOW TO & EDUCATION', links: howToEducationLinks },
  { component: 'DocumentMediaLinks', title: 'DOCUMENTS & MEDIA', links: documentAndMediaLinks },
  { component: 'HistoryArtifactsLinks', title: 'HISTORY & ARTIFACTS', links: historyArtifactsLinks },
  { component: 'BusinessFinanceLinks', title: 'BUSINESS & FINANCE', links: businessFinanceLinks },
  { component: 'RealEstateLinks', title: 'Real Estate', links: realEstateLinks },
  { component: 'GovernmentPoliticsLinks', title: 'GOVERNMENT & POLITICS', links: governmentPoliticsLinks },
  { component: 'CrimeJusticeLinks', title: 'CRIME & JUSTICE', links: crimeJusticeLinks },
  { component: 'LifestyleRelationshipsLinks', title: 'LIFESTYLE & RELATIONSHIPS', links: lifestyleRelationshipsLinks },
  { component: 'PeopleWorkersLinks', title: 'PEOPLE & WORKERS', links: peopleWorkersLinks },
  { component: 'FitnessHealthLinks', title: 'FITNESS & HEALTH', links: fitnessHealthLinks },
  { component: 'ModelsPhotosLinks', title: 'MODELS & PHOTOS', links: modelsPhotosLinks },
  { component: 'FoodDrinksLinks', title: 'FOOD & DRINKS', links: foodDrinksLinks },
  { component: 'AnimalsNatureLinks', title: 'ANIMALS & NATURE', links: animalsNatureLinks },
  { component: 'EnvironmentWeatherLinks', title: 'ENVIRONMENT & WEATHER', links: environmentAndWeatherLinks },
  { component: 'TravelPlacesLinks', title: 'TRAVEL & PLACES', links: travelPlacesLinks },
  { component: 'AviationTransportLinks', title: 'AVIATION & TRANSPORT', links: aviationTransportLinks },
];

export const sidebarGroupLinks: SidebarGroupLink[] = sidebarSections.flatMap((section) => section.links);
