import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from 'lucide-react';

export default function WeatherIcon({ code, size = 24, className = '' }) {
  const props = { size, className: `weather-lucide ${className}`.trim(), strokeWidth: 1.8 };

  if (code === 0 || code === 1) {
    return <Sun {...props} style={{ color: '#f59e0b' }} />;
  }
  if (code === 2) {
    return <CloudSun {...props} style={{ color: '#fbbf24' }} />;
  }
  if (code === 3) {
    return <Cloud {...props} style={{ color: '#94a3b8' }} />;
  }
  if (code === 45 || code === 48) {
    return <CloudFog {...props} style={{ color: '#94a3b8' }} />;
  }
  if (code >= 51 && code <= 57) {
    return <CloudDrizzle {...props} style={{ color: '#38bdf8' }} />;
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain {...props} style={{ color: '#38bdf8' }} />;
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return <CloudSnow {...props} style={{ color: '#bae6fd' }} />;
  }
  if (code >= 95) {
    return <CloudLightning {...props} style={{ color: '#facc15' }} />;
  }
  return <Cloud {...props} style={{ color: '#94a3b8' }} />;
}
