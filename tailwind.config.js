/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./pages/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        // Webycitas home brand palette. Text on green uses ink (night), not white: white on #16A34A is 3.3:1.
        wyc: {
          night: '#020617',
          slate: '#0F172A',
          line: '#1E293B',
          bone: '#F8FAFC',
          ink: '#111827',
          gray: '#64748B',
          green: '#16A34A',
          'green-hover': '#22C55E',
          whatsapp: '#15803D',
          'whatsapp-hover': '#166534',
          amber: '#FBBF24',
          'amber-soft': '#FDE68A',
        },
        'lp-accent': 'var(--lp-accent)',
        'lp-primary': 'var(--lp-primary)',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      fontFamily: {
        display: ['var(--font-wyc-display)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['var(--font-wyc-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '16px',
        md: '12px',
      },
      boxShadow: {
        glass: '0 8px 30px rgba(0,0,0,0.20)',
      },
      backdropBlur: {
        xs: '2px',
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '24px',
      },
    },
  },
  plugins: [],
}
