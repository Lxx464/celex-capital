export default function AppleSpinner({ size = 18, className = '', label }) {
  const bars = Array.from({ length: 8 });
  return (
    <div className={`cx-apple-loader-inline ${className}`}>
      <span
        className="cx-apple-spinner"
        style={{ width: size, height: size }}
        role="status"
        aria-label="Loading"
      >
        {bars.map((_, i) => (
          <span
            key={i}
            style={{
              transform: `rotate(${i * 45}deg) translate(0, -145%)`,
              animationDelay: `${-(8 - i) * 0.1}s`,
            }}
          />
        ))}
      </span>
      {label && <span className="cx-apple-loader-text">{label}</span>}
    </div>
  );
}
