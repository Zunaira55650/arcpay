/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a1224',
        panel: '#14213d',
        raised: '#1a2a4e',
        accent: { DEFAULT: '#2f7bff', hi: '#7db2ff', deep: '#1f5fe0' },
        cyan: { DEFAULT: '#4fd8f5', soft: '#8fe9fb' },
        ink: '#f5f8ff',
        muted: '#b0bfdc',
        subtle: '#8296bc',
        ok: '#34e0a1',
        warn: '#ffc247',
        bad: '#ff6b81',
      },
      fontFamily: {
        sans: ['"DM Sans Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk Variable"', '"DM Sans Variable"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 18px rgba(47,123,255,0.5)',
        'glow-cyan': '0 0 10px rgba(79,216,245,0.65)',
      },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        tick: { from: { opacity: '0', transform: 'translateY(6px) scale(0.98)' }, to: { opacity: '1', transform: 'translateY(0) scale(1)' } },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(47,123,255,0.55)' },
          '100%': { boxShadow: '0 0 0 12px rgba(47,123,255,0)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        drift: {
          '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(3%,4%,0) scale(1.08)' },
        },
        sweep: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '15%': { opacity: '1' },
          '100%': { transform: 'translateY(100%)', opacity: '0' },
        },
        pop: {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '60%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)' },
        },
        draw: { to: { strokeDashoffset: '0' } },
      },
      animation: {
        rise: 'rise 0.6s cubic-bezier(0.22,1,0.36,1) both',
        tick: 'tick 0.3s cubic-bezier(0.22,1,0.36,1) both',
        'pulse-ring': 'pulseRing 1.6s ease-out infinite',
        shimmer: 'shimmer 1.4s ease-in-out infinite',
        drift: 'drift 22s ease-in-out infinite',
        sweep: 'sweep 1.1s ease-out 0.35s both',
        pop: 'pop 0.55s cubic-bezier(0.34,1.56,0.64,1) both',
      },
    },
  },
  plugins: [],
}
