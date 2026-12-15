import React from 'react';
import { Player } from '@/lib/store/useMatchStore';

interface FieldViewProps {
  sport: 'Cricket' | 'Football' | 'Volleyball' | string;
  players: Player[];
  selectedOutId: string | null;
  onPlayerClick: (player: Player) => void;
}

export default function FieldView({ sport, players, selectedOutId, onPlayerClick }: FieldViewProps) {
  
  // Calculate relative coordinates (0-100% for top/left) based on position string
  const getCoordinates = (positionStr: string, index: number, total: number) => {
    const pos = (positionStr || '').toLowerCase();
    let x = 50; // default center x
    let y = 50; // default center y

    if (sport === 'Football') {
      if (pos.includes('gk') || pos.includes('goal')) { y = 85; x = 50; }
      else if (pos.includes('cb') || pos.includes('def') || pos.includes('back')) { y = 68; x = 26 + ((index % 3) * 24); }
      else if (pos.includes('mid') || pos.includes('cm')) { y = 48; x = 26 + ((index % 3) * 24); }
      else if (pos.includes('st') || pos.includes('fw') || pos.includes('forward') || pos.includes('attack')) { y = 24; x = 32 + ((index % 2) * 36); }
      else {
        // Balanced tactical formation when positions aren't specified
        const presets5: [number, number][] = [
          [50, 84], // GK
          [27, 64], // LD
          [73, 64], // RD
          [28, 36], // LM/LW
          [72, 36], // RM/RW
        ];
        const presets7: [number, number][] = [
          [50, 85],
          [25, 67], [50, 67], [75, 67],
          [30, 44], [70, 44],
          [50, 22],
        ];
        if (total <= 5 && index < presets5.length) {
          [x, y] = presets5[index];
        } else if (total <= 7 && index < presets7.length) {
          [x, y] = presets7[index];
        } else {
          const rows = 4;
          const perRow = Math.ceil(total / rows);
          const row = Math.floor(index / perRow);
          const col = index % perRow;
          const itemsInRow = row === rows - 1 ? total - row * perRow : perRow;
          y = 84 - row * 20;
          x = itemsInRow <= 1 ? 50 : 20 + (col / (itemsInRow - 1)) * 60;
        }
      }
    } 
    else if (sport === 'Cricket') {
      if (pos.includes('wk') || pos.includes('keeper')) { y = 84; x = 50; }
      else if (pos.includes('bowl')) { y = 16; x = 50; }
      else if (pos.includes('bat')) { y = 50; x = 44 + ((index % 2) * 12); }
      else {
        // Balanced oval distribution inside the boundary rope
        const angle = (index / (total || 1)) * Math.PI * 2 - Math.PI / 2;
        x = 50 + 33 * Math.cos(angle);
        y = 50 + 33 * Math.sin(angle);
      }
    }
    else if (sport === 'Volleyball') {
      // Standard 6-zone volleyball formation (Front Row: Left, Middle, Right; Back Row: Left, Middle, Right)
      const vbSlots: [number, number][] = [
        [24, 34], // Front Left (Pos 4)
        [50, 34], // Front Middle (Pos 3)
        [76, 34], // Front Right (Pos 2)
        [24, 68], // Back Left (Pos 5)
        [50, 68], // Back Middle (Pos 6)
        [76, 68], // Back Right (Pos 1)
      ];
      if (pos.includes('set') || pos.includes('middle') || pos.includes('block') || pos.includes('outside')) {
        y = 34;
        x = 24 + ((index % 3) * 26);
      } else if (pos.includes('libero') || pos.includes('def') || pos.includes('opp')) {
        y = 68;
        x = 24 + ((index % 3) * 26);
      } else if (index < vbSlots.length) {
        [x, y] = vbSlots[index];
      } else {
        y = index % 2 === 0 ? 34 : 68;
        x = 24 + ((index % 3) * 26);
      }
    }

    // Ensure within safe visible bounds so labels never clip
    x = Math.max(16, Math.min(84, x));
    y = Math.max(14, Math.min(84, y));

    return { top: `${y}%`, left: `${x}%` };
  };

  const renderFieldBackground = () => {
    switch(sport) {
      case 'Football':
        return (
          <svg
            viewBox="0 0 340 500"
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 w-full h-full rounded-2xl bg-[#19572b]"
          >
            <defs>
              <linearGradient id="pitchLighting" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#000000" stopOpacity="0.1" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
              </linearGradient>
              <pattern id="goalNetMesh" width="4.5" height="4.5" patternUnits="userSpaceOnUse">
                <path d="M 4.5 0 L 0 0 0 4.5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.65" />
              </pattern>
            </defs>

            {/* Outer Stadium Apron */}
            <rect x="0" y="0" width="340" height="500" fill="#1a5c2d" />

            {/* Mowed Pitch Stripes (14 equal horizontal bands inside 300x462 pitch) */}
            {Array.from({ length: 14 }).map((_, i) => (
              <rect
                key={i}
                x="20"
                y={19 + i * 33}
                width="300"
                height="33"
                fill={i % 2 === 0 ? '#2e9348' : '#26823e'}
              />
            ))}

            {/* Subtle Stadium Lighting Overlay */}
            <rect x="0" y="0" width="340" height="500" fill="url(#pitchLighting)" />

            {/* Top & Bottom Goals with Net */}
            <rect x="148" y="8" width="44" height="11" rx="1.5" fill="url(#goalNetMesh)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
            <rect x="148" y="481" width="44" height="11" rx="1.5" fill="url(#goalNetMesh)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />

            {/* Outer Touchline & Goal Lines */}
            <rect x="20" y="19" width="300" height="462" fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="2" />

            {/* Halfway Line, Center Circle (r=40) & Center Spot */}
            <line x1="20" y1="250" x2="320" y2="250" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
            <circle cx="170" cy="250" r="40" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
            <circle cx="170" cy="250" r="3" fill="rgba(255,255,255,0.95)" />

            {/* Top 18-Yard Penalty Area, 6-Yard Goal Area, Penalty Spot & True Circular D-Arc */}
            <rect x="81" y="19" width="178" height="73" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
            <rect x="129.5" y="19" width="81" height="24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
            <circle cx="170" cy="67.5" r="2.4" fill="rgba(255,255,255,0.95)" />
            <path d="M 138.4 92 A 40 40 0 0 0 201.6 92" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />

            {/* Bottom 18-Yard Penalty Area, 6-Yard Goal Area, Penalty Spot & True Circular D-Arc */}
            <rect x="81" y="408" width="178" height="73" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
            <rect x="129.5" y="457" width="81" height="24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
            <circle cx="170" cy="432.5" r="2.4" fill="rgba(255,255,255,0.95)" />
            <path d="M 138.4 408 A 40 40 0 0 1 201.6 408" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />

            {/* 4 Corner Quarter-Circle Arcs */}
            <path d="M 20 28 A 9 9 0 0 0 29 19" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
            <path d="M 311 19 A 9 9 0 0 0 320 28" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
            <path d="M 20 472 A 9 9 0 0 1 29 481" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
            <path d="M 311 481 A 9 9 0 0 1 320 472" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
          </svg>
        );
      case 'Cricket':
        return (
          <div
            className="absolute inset-0 rounded-2xl overflow-hidden flex items-center justify-center"
            style={{
              background: 'radial-gradient(circle at 50% 45%, #235c2a 0%, #163d1c 70%, #0e2912 100%)',
            }}
          >
            {/* Outer Outfield Oval with Mowed Grass Stripes */}
            <div
              className="relative w-[92%] h-[93%] rounded-[50%] overflow-hidden flex items-center justify-center shadow-[inset_0_0_28px_rgba(0,0,0,0.35)] border border-white/15"
              style={{
                backgroundImage: `
                  radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.14) 85%),
                  repeating-linear-gradient(
                    0deg,
                    #3f8f29 0px,
                    #3f8f29 22px,
                    #367f22 22px,
                    #367f22 44px
                  )
                `,
              }}
            >
              {/* Boundary Rope */}
              <div className="absolute inset-[10px] rounded-[50%] border-2 border-white/85 shadow-[0_0_10px_rgba(255,255,255,0.2)] pointer-events-none" />

              {/* 30-Yard Inner Fielding Circle */}
              <div
                className="absolute w-[62%] h-[68%] rounded-[50%] border-[1.5px] border-dashed border-white/60 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.06) 0%, transparent 75%)',
                }}
              />

              {/* Center Pitch Square (Lighter Mowed Turf Patch) */}
              <div className="absolute w-20 h-36 rounded-lg bg-[#499e30]/45 border border-white/10 pointer-events-none" />

              {/* Cricket Clay Pitch */}
              <div
                className="relative w-11 h-32 rounded-[5px] border border-[#c8a363]/80 shadow-[0_3px_10px_rgba(0,0,0,0.28),inset_0_0_6px_rgba(120,82,28,0.25)]"
                style={{
                  background: 'linear-gradient(180deg, #e7cf9d 0%, #dfc082 50%, #e7cf9d 100%)',
                }}
              >
                {/* Top Bowling & Popping Crease */}
                <div className="absolute top-3.5 inset-x-0.5 h-[1.5px] bg-white/85" />
                <div className="absolute top-6 -left-1.5 -right-1.5 h-[1.5px] bg-white/90" />
                <div className="absolute top-3.5 left-1.5 w-[1.5px] h-2.5 bg-white/80" />
                <div className="absolute top-3.5 right-1.5 w-[1.5px] h-2.5 bg-white/80" />
                {/* Top Stumps */}
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 flex items-center gap-[2px]">
                  <span className="w-[2px] h-1.5 rounded-full bg-amber-950/80" />
                  <span className="w-[2px] h-1.5 rounded-full bg-amber-950/80" />
                  <span className="w-[2px] h-1.5 rounded-full bg-amber-950/80" />
                </div>

                {/* Bottom Bowling & Popping Crease */}
                <div className="absolute bottom-3.5 inset-x-0.5 h-[1.5px] bg-white/85" />
                <div className="absolute bottom-6 -left-1.5 -right-1.5 h-[1.5px] bg-white/90" />
                <div className="absolute bottom-3.5 left-1.5 w-[1.5px] h-2.5 bg-white/80" />
                <div className="absolute bottom-3.5 right-1.5 w-[1.5px] h-2.5 bg-white/80" />
                {/* Bottom Stumps */}
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-[2px]">
                  <span className="w-[2px] h-1.5 rounded-full bg-amber-950/80" />
                  <span className="w-[2px] h-1.5 rounded-full bg-amber-950/80" />
                  <span className="w-[2px] h-1.5 rounded-full bg-amber-950/80" />
                </div>
              </div>
            </div>
          </div>
        );
      case 'Volleyball':
        return (
          <svg
            viewBox="0 0 320 460"
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 w-full h-full rounded-2xl bg-[#18467a]"
          >
            <defs>
              <linearGradient id="vbFreeZone" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e5896" />
                <stop offset="50%" stopColor="#194a80" />
                <stop offset="100%" stopColor="#143c69" />
              </linearGradient>
              <linearGradient id="vbCourtWood" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e59a50" />
                <stop offset="50%" stopColor="#dc893c" />
                <stop offset="100%" stopColor="#e59a50" />
              </linearGradient>
              <pattern id="vbNetMesh" width="6" height="6" patternUnits="userSpaceOnUse">
                <path d="M 6 0 L 0 0 0 6" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.8" />
              </pattern>
            </defs>

            {/* Blue Arena Free Zone */}
            <rect x="0" y="0" width="320" height="460" fill="url(#vbFreeZone)" />

            {/* Playing Court (9m x 18m proportional: 220 x 380 centered) */}
            <rect
              x="50"
              y="40"
              width="220"
              height="380"
              fill="url(#vbCourtWood)"
              stroke="rgba(255,255,255,0.92)"
              strokeWidth="2.5"
            />

            {/* Subtle Front Zone Highlight */}
            <rect x="51.25" y="166.7" width="217.5" height="126.6" fill="rgba(255,255,255,0.06)" />

            {/* Top 3-Meter Attack Line + Dashed Free-Zone Extensions */}
            <line x1="50" y1="166.7" x2="270" y2="166.7" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
            <line x1="30" y1="166.7" x2="46" y2="166.7" stroke="rgba(255,255,255,0.65)" strokeWidth="1.6" strokeDasharray="3 3" />
            <line x1="274" y1="166.7" x2="290" y2="166.7" stroke="rgba(255,255,255,0.65)" strokeWidth="1.6" strokeDasharray="3 3" />

            {/* Bottom 3-Meter Attack Line + Dashed Free-Zone Extensions */}
            <line x1="50" y1="293.3" x2="270" y2="293.3" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
            <line x1="30" y1="293.3" x2="46" y2="293.3" stroke="rgba(255,255,255,0.65)" strokeWidth="1.6" strokeDasharray="3 3" />
            <line x1="274" y1="293.3" x2="290" y2="293.3" stroke="rgba(255,255,255,0.65)" strokeWidth="1.6" strokeDasharray="3 3" />

            {/* Service Zone Hash Marks */}
            <line x1="50" y1="30" x2="50" y2="36" stroke="rgba(255,255,255,0.7)" strokeWidth="1.6" />
            <line x1="270" y1="30" x2="270" y2="36" stroke="rgba(255,255,255,0.7)" strokeWidth="1.6" />
            <line x1="50" y1="424" x2="50" y2="430" stroke="rgba(255,255,255,0.7)" strokeWidth="1.6" />
            <line x1="270" y1="424" x2="270" y2="430" stroke="rgba(255,255,255,0.7)" strokeWidth="1.6" />

            {/* Center Net Bar, Mesh, Posts & Antennas */}
            <rect x="34" y="226" width="252" height="8" rx="2" fill="url(#vbNetMesh)" stroke="rgba(255,255,255,0.95)" strokeWidth="1.5" />
            <line x1="34" y1="230" x2="286" y2="230" stroke="rgba(255,255,255,0.95)" strokeWidth="2" />
            {/* Net Posts */}
            <circle cx="34" cy="230" r="4.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
            <circle cx="286" cy="230" r="4.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
            {/* Sideline Antennas */}
            <circle cx="50" cy="230" r="2.6" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
            <circle cx="270" cy="230" r="2.6" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
          </svg>
        );
      default:
        return <div className="absolute inset-0 bg-surface border-4 border-foreground/10 rounded-xl"></div>;
    }
  };

  return (
    <div
      className="relative w-full max-w-sm mx-auto overflow-hidden rounded-2xl"
      style={{
        aspectRatio:
          sport === 'Football'
            ? '340 / 500'
            : sport === 'Volleyball'
            ? '320 / 460'
            : '4 / 4.6',
      }}
    >
      {/* Background Graphic */}
      {renderFieldBackground()}
      
      {/* Players */}
      {players.map((player, idx) => {
        const coords = getCoordinates(player.position, idx, players.length);
        const isSelected = selectedOutId === player.id;
        
        return (
          <button
            key={player.id}
            onClick={() => onPlayerClick(player)}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center group z-10"
            style={{ top: coords.top, left: coords.left }}
          >
            {/* Avatar Circle */}
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-black shadow-[0_4px_12px_rgba(0,0,0,0.35)] border-2 transition-all duration-200 ${
                isSelected
                  ? 'bg-rose-500 border-white text-white scale-115 ring-4 ring-rose-500/35 z-20'
                  : 'bg-white text-slate-900 border-white/90 group-hover:scale-110'
              }`}
            >
              {player.jerseyNumber || (player.name ? player.name.substring(0, 2).toUpperCase() : '?')}
            </div>
            
            {/* Player Name Badge */}
            <div
              className={`mt-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold tracking-tight whitespace-nowrap shadow-md transition-all border ${
                isSelected
                  ? 'bg-rose-500 text-white border-rose-300/60 z-20'
                  : 'bg-slate-950/80 text-white border-white/15 backdrop-blur-xs'
              }`}
            >
              {player.name || `Player ${idx + 1}`}
            </div>
            
            {/* Sub Out indicator */}
            {isSelected && (
              <div className="absolute -top-6 bg-rose-500 text-white text-[8px] uppercase font-black px-2 py-0.5 rounded-full shadow-lg animate-bounce whitespace-nowrap">
                Sub Out
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
