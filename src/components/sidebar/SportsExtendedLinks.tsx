
import React from 'react';
import { Trophy, Bike, Dumbbell, Target, Medal, Timer, Waves } from 'lucide-react';
import { SidebarCategoryLinks } from './SidebarCategoryLinks';
import { SPORTS_LEGENDS_ALPHABETICAL, LEGENDS_BASE_PATH } from '@/data/sportsBeginEndLegends';

export const SportsExtendedLinks: React.FC = () => {
  const sportsExtendedLinks = [
    {
      id: 'sports-boxing-main',
      icon: Trophy,
      label: 'Boxing',
      path: '/c/sports/boxing',
      subItems: [
        { id: 'sports-boxing-105-126', label: 'Boxing (105 - 126 weight)', path: '/c/sports/boxing/boxing-105-126-weight' },
        { id: 'sports-boxing-130-154', label: 'Boxing (130 - 154 weight)', path: '/c/sports/boxing/boxing-130-154-weight' },
        { id: 'sports-boxing-160-200', label: 'Boxing (160 - 200 weight)', path: '/c/sports/boxing/boxing-160-200-weight' },
        { id: 'sports-boxing-heavyweight-fighting', label: 'Boxing (heavyweight, fighting)', path: '/c/sports/boxing/boxing-heavyweight-fighting' }
      ]
    },
    {
      id: 'sports-high-school-sports',
      icon: Trophy,
      label: 'High School Sports',
      path: '/c/high-school-sports',
      subItems: [
        { id: 'hs-football', label: 'Football', path: '/c/high-school-sports/high-school-football-hs' },
        { id: 'hs-basketball', label: 'Basketball', path: '/c/high-school-sports/high-school-basketball' },
        { id: 'hs-baseball', label: 'Baseball', path: '/c/high-school-sports/high-school-baseball' },
        { id: 'hs-softball', label: 'Softball', path: '/c/high-school-sports/high-school-softball' },
        { id: 'hs-track-field', label: 'Track & Field', path: '/c/high-school-sports/high-school-track-and-field' },
        { id: 'hs-cif-track-field', label: 'CIF Track & Field', path: '/c/high-school-sports/cif-track-field' },
        { id: 'hs-wrestling', label: 'Wrestling', path: '/c/high-school-sports/high-school-wrestling' },
      ]
    },

    {
      id: 'sports-begin-end-legends',
      icon: Medal,
      label: 'Legends (Sports Begins End)',
      path: LEGENDS_BASE_PATH,
      subItems: [
        ...SPORTS_LEGENDS_ALPHABETICAL.map((l) => ({
          id: `sbe-${l.slug}`,
          label: l.name,
          path: `${LEGENDS_BASE_PATH}/${l.slug}`,
        })),
      ],
    },

    {
      id: 'sports-moments-main',
      icon: Trophy,
      label: 'Sports Moments',
      path: '/c/sports/sports-moments-all-sports-amateur-professional',
      subItems: [
        { id: 'sports-moments-all', label: 'Sports Moments (all sports, amateur, professional)', path: '/c/sports/sports-moments-all-sports-amateur-professional' }
      ]
    },


    { 
      id: 'sports-nba', 
      icon: Trophy, 
      label: 'NBA Basketball', 
      path: '/sports/nba',
      subItems: [
        { id: 'sports-nba-season', label: 'NBA Basketball Season', path: '/sports/nba/season' },
        { id: 'sports-nba-east', label: 'NBA East Playoffs', path: '/sports/nba/east-playoffs' },
        { id: 'sports-nba-players', label: 'NBA Players & Coaches', path: '/sports/nba/players' },
        { id: 'sports-nba-west', label: 'NBA West Playoffs', path: '/sports/nba/west-playoffs' }
      ]
    },
    { 
      id: 'sports-nfl', 
      icon: Trophy, 
      label: 'NFL', 
      path: '/sports/nfl',
      subItems: [
        { id: 'sports-nfl-games', label: 'NFL Games', path: '/sports/nfl/games' },
        { id: 'sports-nfl-east-playoffs', label: 'AFL East Playoffs', path: '/sports/nfl/east-playoffs' },
        { id: 'sports-nfl-west-playoffs', label: 'NFL West Playoffs', path: '/sports/nfl/west-playoffs' },
        { id: 'sports-nfl-superbowl', label: 'Superbowl Game', path: '/sports/nfl/superbowl' },
        { id: 'sports-nfl-afl-players', label: 'AFL Players & Coaches', path: '/sports/nfl/afl-players' },
        { id: 'sports-nfl-players', label: 'NFL Players & Coaches', path: '/sports/nfl/players' }
      ]
    },
    { 
      id: 'sports-mlb', 
      icon: Trophy, 
      label: 'MLB Baseball', 
      path: '/sports/mlb',
      subItems: [
        { id: 'sports-mlb-al', label: 'MLB AL Playoffs', path: '/sports/mlb/al-playoffs' },
        { id: 'sports-mlb-nl', label: 'MLB NL Playoffs', path: '/sports/mlb/nl-playoffs' },
        { id: 'sports-mlb-world-series', label: 'World Series', path: '/sports/mlb/world-series' },
        { id: 'sports-mlb-players', label: 'MLB Players & Coaches', path: '/sports/mlb/players' }
      ]
    },
    { 
      id: 'sports-nhl', 
      icon: Trophy, 
      label: 'NHL Hockey', 
      path: '/sports/nhl',
      subItems: [
        { id: 'sports-nhl-allstar', label: 'NHL All-Star', path: '/sports/nhl/allstar' },
        { id: 'sports-nhl-east', label: 'All-Star East Team', path: '/sports/nhl/east' },
        { id: 'sports-nhl-west', label: 'All-Star West Team', path: '/sports/nhl/west' },
        { id: 'sports-nhl-playoffs', label: 'NHL Playoffs', path: '/sports/nhl/playoffs' },
        { id: 'sports-nhl-players', label: 'NHL Players & Coaches', path: '/sports/nhl/players' },
        { id: 'sports-nhl-4-nations', label: '4-Nations Face Off', path: '/sports/nhl/4-nations-face-off' },
        { id: 'sports-nhl-nations-hockey', label: 'Nations Hockey', path: '/sports/nhl/4-nations-face-off/nations-hockey' }
      ]
    },
    { 
      id: 'sports-wnba', 
      icon: Trophy, 
      label: 'WNBA Basketball', 
      path: '/sports/wnba',
      subItems: [
        
        { id: 'sports-wnba-players', label: 'WNBA Players & Coaches', path: '/sports/wnba/players' },
        { id: 'sports-wnba-playoffs', label: 'WNBA Playoffs', path: '/sports/wnba/playoffs' },
        { id: 'sports-wnba-championship', label: 'WNBA Championship', path: '/sports/wnba/championship' }
      ]
    },
    { 
      id: 'sports-college', 
      icon: Medal, 
      label: 'College Sports', 
      path: '/sports/college',
      subItems: [
        { id: 'sports-college-football', label: 'College Football', path: '/sports/college/football' },
        { id: 'sports-college-cfp', label: 'College Football Playoffs (CFP)', path: '/sports/college/cfp' },
        { id: 'sports-college-basketball', label: 'College Basketball', path: '/sports/college/basketball' },
        { id: 'sports-college-baseball', label: 'College Baseball', path: '/sports/college/baseball' },
        { id: 'sports-college-women', label: 'Women Basketball', path: '/sports/college/women-basketball' },
        { id: 'sports-college-swimming', label: 'Swimming & Hockey', path: '/sports/college/swimming' },
        { id: 'sports-college-track', label: 'Track & Field', path: '/sports/college/track' },
        { id: 'sports-college-bowl', label: 'Football Bowl Games', path: '/sports/college/bowl' },
        { id: 'sports-college-womens-softball-season', label: "Women's Regular Season Softball", path: '/sports/college/womens-softball-season' },
        { id: 'sports-college-womens-softball-playoffs', label: "Women's Softball Playoffs", path: '/sports/college/womens-softball-playoffs' },
        { id: 'sports-college-womens-softball-championship', label: "Women's Softball Championship", path: '/sports/college/womens-softball-championship' }
      ]
    },
    { 
      id: 'sports-mma', 
      icon: Dumbbell, 
      label: 'MMA & Fighting', 
      path: '/c/mma-and-fighting',
      subItems: [
        { id: 'sports-mma-ufc', label: 'UFC Fighting', path: '/sports/mma/ufc' },
        { id: 'sports-mma-women', label: 'Women MMA & UFC', path: '/sports/mma/women' },
        { id: 'sports-boxing', label: 'Boxing', path: '/sports/boxing' },
        { id: 'sports-boxing-interviews', label: 'Boxing Interviews', path: '/sports/boxing/interviews' },
        { id: 'sports-kickboxing', label: 'Kickboxing', path: '/sports/kickboxing' },
        { id: 'sports-wrestling', label: 'WWE Wrestling', path: '/sports/wrestling' }
      ]
    },
    { 
      id: 'sports-racing', 
      icon: Timer, 
      label: 'Racing Sports', 
      path: '/sports/racing',
      subItems: [
        { id: 'sports-nascar', label: 'NASCAR Racing', path: '/sports/nascar' },
        { id: 'sports-formula-one', label: 'Formula One (F1)', path: '/sports/formula-one' },
        { id: 'sports-nhra', label: 'NHRA Drag Racing', path: '/sports/nhra' },
        { id: 'sports-drag-racing', label: 'Drag Racing', path: '/sports/drag-racing' },
        { id: 'sports-drag-racing-dragster', label: 'Dragster / Funny / Hotrod Cars', path: '/sports/drag-racing/dragster-funny-hotrod' },
        { id: 'sports-drag-racing-vehicles', label: 'Vehicles / Motorcycles Challenges Competition Racing', path: '/sports/drag-racing/vehicles-motorcycles' },
        { id: 'sports-drag-racing-motorcycles', label: 'Motorcycles Drag Racing', path: '/sports/drag-racing/motorcycles' },
        { id: 'sports-drag-racing-trucks', label: 'Trucks / Big Rigs Drag Racing', path: '/sports/drag-racing/trucks-big-rigs' },
        { id: 'sports-motorcycle-racing', label: 'Motorcycle Superbike', path: '/sports/motorcycle-racing' },
        { id: 'sports-horse-racing', label: 'Horse Racing', path: '/sports/horse-racing' },
        { id: 'sports-racing-track', label: 'Racing Track Accidents', path: '/sports/racing-track' },
        { id: 'sports-isle-of-man-tt', label: 'Isle of Man TT', path: '/sports/isle-of-man-tt' }
      ]
    },
    { 
      id: 'sports-soccer', 
      icon: Trophy, 
      label: 'Soccer & Football', 
      path: '/sports/soccer',
      subItems: [
        { id: 'sports-mls', label: 'MLS, FIFA, USL, WSL', path: '/sports/mls' },
        { id: 'sports-rugby', label: 'Rugby, Cricket, Lacrosse', path: '/sports/rugby' }
      ]
    },
    { 
      id: 'sports-tennis', 
      icon: Target, 
      label: 'Tennis', 
      path: '/c/tennis',
      subItems: [
        { id: 'sports-tennis-men', label: 'Tennis Men', path: '/sports/tennis/men' },
        { id: 'sports-tennis-women', label: 'Tennis Women', path: '/sports/tennis/women' },
        { id: 'sports-tennis-men-finals', label: 'Men Final Championship', path: '/sports/tennis/men-finals' },
        { id: 'sports-tennis-women-finals', label: 'Women Final Championship', path: '/sports/tennis/women-finals' }
      ]
    },
    { 
      id: 'sports-golf', 
      icon: Target, 
      label: 'Golf', 
      path: '/sports/golf',
      subItems: [
        { id: 'sports-pga', label: 'PGA Golf Players', path: '/sports/pga' },
        { id: 'sports-pga-championship', label: 'PGA Championship', path: '/sports/golf/pga-championship' },
        { id: 'sports-ryder', label: 'Ryder Cup', path: '/sports/ryder-cup' },
        { id: 'sports-golf-masters', label: 'Masters', path: '/sports/golf/masters' }
      ]
    },
    { 
      id: 'sports-olympics', 
      icon: Medal, 
      label: 'Olympics', 
      path: '/sports/olympics',
      subItems: [
        { id: 'sports-olympics-track', label: 'Track & Field', path: '/sports/olympics/track' },
        { id: 'sports-track-field', label: 'Track & Field (Highlights)', path: '/sports/track-field' }
      ]
    },
    {
      id: 'sports-track-field-group',
      icon: Medal,
      label: 'Track & Field',
      path: '/sports/track-field',
      subItems: [
        {
          id: 'sports-pro-track',
          label: 'Professional Track & Field',
          path: '/sports/track-field/professional',
          subItems: [
            { id: 'sports-pro-track-field', label: 'Track & Field', path: '/c/track-field/professional/track-field' },
          ],
        },
      ]
    },
    { 
      id: 'sports-volleyball', 
      icon: Trophy, 
      label: 'Volleyball', 
      path: '/sports/volleyball',
      subItems: [
        { id: 'sports-volleyball-amateur', label: 'Amateur Volleyball', path: '/sports/volleyball/amateur' },
        { id: 'sports-volleyball-beach', label: 'Beach Volleyball', path: '/sports/volleyball/beach' },
        { id: 'sports-volleyball-pro', label: 'Professional Volleyball', path: '/sports/volleyball/pro' },
        { id: 'sports-volleyball-tournament', label: 'Tournament', path: '/sports/volleyball/tournament' }
      ]
    },
    { 
      id: 'sports-water', 
      icon: Waves, 
      label: 'Water Sports', 
      path: '/sports/water',
      subItems: [
        { id: 'sports-surfing', label: 'Surfing & Kayaking', path: '/sports/surfing' },
        { id: 'sports-swimming-main', label: 'Swimming', path: '/sports/swimming' },
        { id: 'sports-diving', label: 'Diving', path: '/sports/diving' }
      ]
    },
    { 
      id: 'swim', 
      icon: Waves, 
      label: 'Swim', 
      path: '/swim',
      subItems: [
        { id: 'swim-diving', label: 'Diving', path: '/swim/diving' },
        { id: 'swim-plunge', label: 'Plunge', path: '/swim/plunge' },
        { id: 'swim-plummet', label: 'Plummet', path: '/swim/plummet' },
        { id: 'swim-jump', label: 'Jump', path: '/swim/jump' },
        { id: 'swim-freestyle', label: 'Freestyle Swimming', path: '/swim/freestyle' },
        { id: 'swim-women-world-championships', label: 'Women World Swimming Championships', path: '/c/sports/women-world-swimming-championships' }
      ]
    },
    { 
      id: 'sports-misc', 
      icon: Trophy, 
      label: 'Other Sports', 
      path: '/sports/other',
      subItems: [
        { id: 'sports-arenas', label: 'Arenas & Stadiums', path: '/sports/arenas' },
        { id: 'sports-extreme-sky-diving', label: 'Extreme-Sky Diving', path: '/sports/extreme-sky-diving' },
        { id: 'sports-extreme-sports', label: 'Extreme-Sports', path: '/sports/extreme-sports' },
        { id: 'sports-fans', label: 'Fan Challenges', path: '/sports/fans' },
        { id: 'sports-fishing', label: 'Fishing', path: '/sports/fishing' },
        { id: 'sports-horses', label: 'Horses & Equestrian', path: '/sports/horses' },
        { id: 'sports-cycling', label: 'Road & Mountain Biking', path: '/sports/cycling' },
        { id: 'sports-rugby-watch', label: 'Rugby', path: '/sports/rugby-watch' },
        { id: 'sports-sky-diving', label: 'Sky Diving', path: '/sports/sky-diving' },
        { id: 'sports-comedy', label: 'Sports Comedy & Bloopers', path: '/sports/comedy' },
        { id: 'sports-interviews', label: 'Sports Interviews', path: '/sports/interviews' },
        { id: 'sports-news', label: 'Sports News & Podcasts', path: '/sports/news' },
        { id: 'sports-personalities', label: 'Sports Personalities', path: '/sports/personalities' },
        { id: 'sports-street-fighting', label: 'Street Fighting', path: '/sports/street-fighting' },
        { id: 'sports-weightlifting', label: 'Weightlifting Olympics', path: '/sports/weightlifting' }
      ]
    },
  ];

  return <SidebarCategoryLinks title="SPORTS" links={sportsExtendedLinks} />;
};
