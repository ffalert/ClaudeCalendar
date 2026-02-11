'use client';

import { useQuery } from '@tanstack/react-query';
import { Cloud, Sun, CloudRain, CloudSnow, CloudLightning, CloudDrizzle } from 'lucide-react';
import { api } from '@/lib/api/client';
import { format } from 'date-fns';

interface WeatherDay {
  date: string;
  temp_high: number;
  temp_low: number;
  condition: string;
  icon: string;
}

interface WeatherData {
  current: {
    temp: number;
    condition: string;
    icon: string;
  };
  forecast: WeatherDay[];
}

const WEATHER_ICONS: Record<string, React.ElementType> = {
  sunny: Sun,
  clear: Sun,
  cloudy: Cloud,
  rain: CloudRain,
  drizzle: CloudDrizzle,
  snow: CloudSnow,
  storm: CloudLightning,
};

function getWeatherIcon(condition: string) {
  const key = condition.toLowerCase();
  for (const [k, Icon] of Object.entries(WEATHER_ICONS)) {
    if (key.includes(k)) return Icon;
  }
  return Cloud;
}

export function WeatherStrip() {
  const { data, isLoading, isError } = useQuery<WeatherData>({
    queryKey: ['weather'],
    queryFn: () => api.get<WeatherData>('/api/v1/weather'),
    staleTime: 15 * 60 * 1000,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-12 bg-[var(--surface-hover)] rounded-lg" />
        <div className="flex gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 flex-1 bg-[var(--surface-hover)] rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="text-center py-4">
        <Cloud size={24} className="mx-auto text-[var(--text-muted)] mb-1" />
        <p className="text-xs text-[var(--text-muted)]">Weather unavailable</p>
      </div>
    );
  }

  const CurrentIcon = getWeatherIcon(data.current.condition);

  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <CurrentIcon size={28} className="text-[var(--accent)]" />
        <div>
          <p className="text-lg font-bold text-[var(--text-primary)]">
            {Math.round(data.current.temp)}&deg;
          </p>
          <p className="text-xs text-[var(--text-secondary)] capitalize">
            {data.current.condition}
          </p>
        </div>
      </div>

      <div className="flex gap-1.5">
        {data.forecast.slice(0, 5).map((day) => {
          const DayIcon = getWeatherIcon(day.condition);
          return (
            <div
              key={day.date}
              className="flex-1 flex flex-col items-center gap-1 py-2 px-1 rounded-lg bg-[var(--surface)] text-center"
            >
              <span className="text-[10px] text-[var(--text-muted)]">
                {format(new Date(day.date), 'EEE')}
              </span>
              <DayIcon size={14} className="text-[var(--text-secondary)]" />
              <span className="text-[10px] text-[var(--text-primary)]">
                {Math.round(day.temp_high)}&deg;
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
