'use client';

import React from 'react';
import Link from 'next/link';

interface CategoryItem {
  id: string;
  name: string;
  sport: string;
  image: string;
  isMore?: boolean;
}

const CATEGORIES: CategoryItem[] = [
  { id: 'All', name: 'All', sport: 'All', image: '/images/market-categories/all.jpg' },
  { id: 'Badminton', name: 'Badminton', sport: 'Badminton', image: '/images/market-categories/badminton.jpg' },
  { id: 'Cricket', name: 'Cricket', sport: 'Cricket', image: '/images/market-categories/cricket.jpg' },
  { id: 'Football', name: 'Football', sport: 'Football', image: '/images/market-categories/football.jpg' },
  { id: 'Tennis', name: 'Tennis', sport: 'Tennis', image: '/images/market-categories/tennis.jpg' },
  { id: 'Pickleball', name: 'Pickleball', sport: 'Pickleball', image: '/images/market-categories/pickleball.jpg' },
  { id: 'Basketball', name: 'Basketball', sport: 'Basketball', image: '/images/market-categories/basketball.jpg' },
  { id: 'More', name: 'More', sport: 'More', image: '/images/market-categories/more.jpg', isMore: true },
];

interface MarketCategoryPillsProps {
  selectedSport: string;
  onSelectSport: (sport: string) => void;
  className?: string;
}

export function MarketCategoryPills({
  selectedSport,
  onSelectSport,
  className = '',
}: MarketCategoryPillsProps) {
  const categoriesToDisplay: CategoryItem[] = React.useMemo(() => {
    const isTopFour = ['all', 'badminton', 'cricket', 'football'].includes(
      selectedSport.toLowerCase()
    );

    if (isTopFour) {
      return [
        CATEGORIES[0], // All
        CATEGORIES[1], // Badminton
        CATEGORIES[2], // Cricket
        CATEGORIES[3], // Football
        CATEGORIES[7], // More
      ];
    }

    const selectedItem = CATEGORIES.find(
      (c) => c.sport.toLowerCase() === selectedSport.toLowerCase()
    ) || {
      id: selectedSport,
      name: selectedSport,
      sport: selectedSport,
      image: '/images/market-categories/all.jpg',
    };

    return [
      CATEGORIES[0], // All
      CATEGORIES[1], // Badminton
      CATEGORIES[2], // Cricket
      selectedItem,  // Selected sport
      CATEGORIES[7], // More
    ];
  }, [selectedSport]);

  const renderTile = (cat: CategoryItem, isSelected: boolean) => (
    <div
      className={`
        w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] md:w-[74px] md:h-[74px]
        rounded-[20px] sm:rounded-[22px] md:rounded-[24px]
        p-[3px] sm:p-[3.5px] bg-white
        transition-all duration-300 ease-out relative
        ${
          isSelected
            ? 'scale-[1.04]'
            : 'group-hover:scale-[1.04] ring-1 ring-black/[0.05]'
        }
      `}
      style={
        isSelected
          ? {
              boxShadow:
                '0 0 0 2px var(--athlon-primary, #F97316), 0 8px 20px -4px rgba(0, 0, 0, 0.16), 0 4px 10px -2px var(--athlon-primary-glow, rgba(249, 115, 22, 0.28))',
            }
          : {
              boxShadow:
                '0 6px 16px -4px rgba(0, 0, 0, 0.12), 0 2px 6px -2px rgba(0, 0, 0, 0.06)',
            }
      }
    >
      <div className="w-full h-full rounded-[17px] sm:rounded-[18.5px] md:rounded-[20.5px] overflow-hidden bg-neutral-100">
        <img
          src={cat.image}
          alt={cat.name}
          draggable={false}
          className="w-full h-full object-cover scale-[1.06] transition-transform duration-300 ease-out group-hover:scale-[1.12]"
        />
      </div>
    </div>
  );

  const renderItem = (cat: CategoryItem) => {
    const isSelected = !cat.isMore && selectedSport.toLowerCase() === cat.sport.toLowerCase();

    if (cat.isMore) {
      return (
        <Link
          key={cat.id}
          href="/market/categories"
          className="flex flex-col items-center gap-2 group cursor-pointer active:scale-95 transition-transform shrink-0"
        >
          {renderTile(cat, false)}
          <span className="text-[11px] sm:text-[12px] font-bold tracking-tight text-foreground/85 group-hover:text-foreground text-center leading-tight">
            {cat.name}
          </span>
        </Link>
      );
    }

    return (
      <button
        key={cat.id}
        type="button"
        onClick={() => onSelectSport(cat.sport)}
        aria-pressed={isSelected}
        className="flex flex-col items-center gap-2 group cursor-pointer active:scale-95 transition-transform shrink-0"
      >
        {renderTile(cat, isSelected)}

        <div className="flex items-center justify-center gap-1">
          {isSelected && (
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary, #F97316)' }}
            />
          )}
          <span
            className={`text-[11px] sm:text-[12px] font-bold tracking-tight transition-colors text-center leading-tight ${
              isSelected
                ? 'font-extrabold'
                : 'text-foreground/85 group-hover:text-foreground'
            }`}
            style={{ color: isSelected ? 'var(--athlon-primary)' : undefined }}
          >
            {cat.name}
          </span>
        </div>
      </button>
    );
  };

  return (
    <>
      {/* Mobile: 5 category tiles */}
      <div className={`flex md:hidden items-start justify-between select-none w-full py-1 ${className}`}>
        {categoriesToDisplay.map(renderItem)}
      </div>

      {/* Desktop: All 8 sports, clean centered e-commerce category strip */}
      <div className={`hidden md:flex items-start justify-center gap-6 lg:gap-8 select-none w-full py-1 ${className}`}>
        {CATEGORIES.map(renderItem)}
      </div>
    </>
  );
}

export default MarketCategoryPills;
