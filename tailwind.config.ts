/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  future: { hoverOnlyWhenSupported: false },
  theme: {
    extend: {
      fontFamily: {
        // Arabic fallbacks kept so RTL Arabic text remains crisp.
        sans: ['Manrope', 'Cairo', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Tajawal', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Midnight Indigo palette
        brand: {
          50: '#eef0ff',
          100: '#dde1ff',
          200: '#bcc3ff',
          300: '#959fff',
          400: '#6e78ff',
          500: '#4f46e5',
          600: '#3f37c8',
          700: '#332da3',
          800: '#252080',
          900: '#1e1e5a',
          950: '#141432',
        },
        ink: {
          950: '#0a0a1a',
          900: '#0f0f24',
          800: '#141432',
          700: '#1e1e5a',
        },
        accent: {
          50: '#fef7ee',
          100: '#fcecd6',
          200: '#f9d5ad',
          300: '#f5b779',
          400: '#f19142',
          500: '#ee761c',
          600: '#de5d10',
          700: '#b8440d',
          800: '#933613',
          900: '#762e13',
        },
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #4f46e5 0%, #1e1e5a 100%)',
        'brand-radial': 'radial-gradient(1200px 600px at 50% -10%, rgba(79,70,229,0.35), transparent 60%)',
        'grid-slate': 'linear-gradient(to right, rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.08) 1px, transparent 1px)',
      },
      boxShadow: {
        'brand-glow': '0 20px 60px -20px rgba(79,70,229,0.55)',
        'card-soft': '0 1px 2px rgba(15,15,36,0.04), 0 8px 24px -12px rgba(15,15,36,0.08)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'slide-in': 'slideIn 0.3s ease-out',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
