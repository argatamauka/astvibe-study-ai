/* Konfigurasi Tailwind CSS berdasarkan DESIGN.md */
window.tailwind = window.tailwind || {};
window.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#F76703',
          dark: '#C45200',
          hover: '#E04F05',
          wash: '#FFF3EB',
        },
        ink: {
          DEFAULT: '#1A1A2E',
          body: '#4B5063',
          muted: '#5A5A6E',
          faint: '#6B7280',
        },
        hairline: '#DCE9F5',
        navy: '#1B1D4D',
        accentPurple: '#A5A8F5',
        accentSky: '#1CB0F6',
        accentWarning: '#FFC700',
        darkbg: '#150E09',
        darksurface: '#231C18',
        darkraised: '#2F2924',
        darktext: '#FFF9F5',
        darkbody: '#D6CFC9',
        darkmuted: '#A6A09B',
        darkborder: '#3A3530',
      },
      fontFamily: {
        display: ['Quicksand', 'Segoe UI', 'sans-serif'],
        sans: ['Poppins', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        accent: ['Caveat', 'cursive'],
      },
    },
  },
};
