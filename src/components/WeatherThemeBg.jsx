export default function WeatherThemeBg({ themeKey = 'sunny' }) {
  return (
    <div className={`wx-bg wx-bg-${themeKey}`} aria-hidden="true">
      {themeKey === 'sunny' && (
        <>
          <div className="wx-sun-orb" />
          <div className="wx-sun-ray" />
        </>
      )}

      {themeKey === 'cloudy' && (
        <>
          <div className="wx-cloud wx-cloud-a" />
          <div className="wx-cloud wx-cloud-b" />
        </>
      )}

      {(themeKey === 'rainy' || themeKey === 'thunderstorm') && (
        <div className="wx-rain-layer">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="wx-raindrop"
              style={{
                left: `${(i * 5.7) % 100}%`,
                animationDelay: `${(i * 0.19) % 1.4}s`,
                animationDuration: `${0.75 + (i % 4) * 0.14}s`,
              }}
            />
          ))}
        </div>
      )}

      {themeKey === 'thunderstorm' && <div className="wx-lightning" />}

      {themeKey === 'foggy' && (
        <>
          <div className="wx-fog wx-fog-1" />
          <div className="wx-fog wx-fog-2" />
        </>
      )}

      {themeKey === 'snowy' && (
        <div className="wx-snow-layer">
          {Array.from({ length: 20 }).map((_, i) => (
            <span
              key={i}
              className="wx-snowflake"
              style={{
                left: `${(i * 5.1) % 100}%`,
                animationDelay: `${(i * 0.35) % 4}s`,
                animationDuration: `${4.5 + (i % 5) * 1.1}s`,
              }}
            />
          ))}
        </div>
      )}

      {themeKey === 'night' && (
        <>
          <div className="wx-moon" />
          <div className="wx-stars">
            {Array.from({ length: 24 }).map((_, i) => (
              <span
                key={i}
                className="wx-star"
                style={{
                  left: `${(i * 13.7) % 98}%`,
                  top: `${(i * 9.3) % 62}%`,
                  animationDelay: `${(i * 0.4) % 3}s`,
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
