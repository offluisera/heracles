// Medalha: anel na cor do nível (bronze → lenda), ícone no centro; bloqueada fica cinza com progresso
import React from 'react';
import {
  Flame, CalendarCheck, Dumbbell, CalendarDays, Target, Trophy, Crown, TrendingUp, ArrowUpRight, Rocket, Weight, ListChecks,
  Sunrise, Moon, Sun, PartyPopper, Sparkles, Zap, Repeat, Footprints, Shield, Mountain, BicepsFlexed, Triangle, Hexagon, Layers,
  Grid3x3, Timer, Hourglass, QrCode, Users, ClipboardList, ClipboardCheck, Ruler, Activity, Scale, Gift, Megaphone, BarChart3,
  Medal, Heart, RotateCcw, Cake, Smartphone, BellRing, Award, Lock,
} from 'lucide-react';
import { TIERS } from '../../lib/achievements';

const ICONS = {
  Flame, CalendarCheck, Dumbbell, CalendarDays, Target, Trophy, Crown, TrendingUp, ArrowUpRight, Rocket, Weight, ListChecks,
  Sunrise, Moon, Sun, PartyPopper, Sparkles, Zap, Repeat, Footprints, Shield, Mountain, BicepsFlexed, Triangle, Hexagon, Layers,
  Grid3x3, Timer, Hourglass, QrCode, Users, ClipboardList, ClipboardCheck, Ruler, Activity, Scale, Gift, Megaphone, BarChart3,
  Medal, Heart, RotateCcw, Cake, Smartphone, BellRing,
};

export default function BadgeMedal({ badge, size = 56 }) {
  const Icon = ICONS[badge.icon] || Award;
  const tier = TIERS[badge.tier] || TIERS.bronze;
  const on = badge.unlocked;
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill={on ? '#141414' : '#101010'} stroke={on ? tier.color : '#2A2A2A'} strokeWidth="3" />
        {!on && badge.progress > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={tier.color}
            strokeOpacity="0.55"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${c * badge.progress} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
        {on && <circle cx={size / 2} cy={size / 2} r={r - 5} fill="none" stroke={tier.color} strokeOpacity="0.25" strokeWidth="1" />}
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        {on ? (
          <Icon style={{ color: tier.color, width: size * 0.42, height: size * 0.42 }} strokeWidth={2.2} />
        ) : (
          <span className="relative">
            <Icon style={{ color: '#3A3A3A', width: size * 0.38, height: size * 0.38 }} strokeWidth={2} />
            <Lock className="absolute -right-2 -bottom-1.5 text-[#6B6B6B]" style={{ width: size * 0.2, height: size * 0.2 }} />
          </span>
        )}
      </div>
    </div>
  );
}
