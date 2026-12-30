/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        stage: {
          DEFAULT: '#123C42',
          deep: '#0C2B30',
          mid: '#1B5058',
          soft: '#24646B',
        },
        cream: {
          DEFAULT: '#F5EFE3',
          warm: '#EDE4D3',
          light: '#FBF7F0',
          edge: '#DFD2BC',
        },
        terracotta: {
          DEFAULT: '#D25A43',
          dark: '#A9412E',
          soft: '#F4DFD9',
        },
        mustard: {
          DEFAULT: '#E5A931',
          dark: '#C08617',
          ink: '#8C6210',
          soft: '#FBF0D1',
        },
        sage: {
          DEFAULT: '#5B7E62',
          dark: '#436049',
          soft: '#E3ECE4',
        },
        denim: {
          DEFAULT: '#3F6A8A',
          dark: '#2C4E67',
          soft: '#E1EAF1',
        },
        espresso: {
          DEFAULT: '#2B231D',
          muted: '#5D5045',
          light: '#867668',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        hand: ['"Mali"', '"Be Vietnam Pro"', 'cursive'],
      },
      boxShadow: {
        felt: '0 6px 0 rgba(43,35,29,0.14), 0 14px 28px rgba(43,35,29,0.12)',
        'felt-sm': '0 4px 0 rgba(43,35,29,0.13), 0 8px 16px rgba(43,35,29,0.10)',
        'felt-deep': '0 8px 0 rgba(12,43,48,0.45), 0 20px 40px rgba(12,43,48,0.28)',
        'felt-btn-terracotta': '0 5px 0 #8F3524, 0 12px 22px rgba(169,65,46,0.26)',
        'felt-btn-stage': '0 5px 0 #0C2B30, 0 12px 22px rgba(12,43,48,0.28)',
        'felt-btn-mustard': '0 5px 0 #A7720E, 0 12px 22px rgba(192,134,23,0.26)',
        'felt-btn-cream': '0 5px 0 #CFC0A6, 0 10px 18px rgba(43,35,29,0.12)',
        'felt-pressed': '0 2px 0 rgba(43,35,29,0.20), 0 4px 8px rgba(43,35,29,0.12)',
      },
    },
  },
  plugins: [],
};
