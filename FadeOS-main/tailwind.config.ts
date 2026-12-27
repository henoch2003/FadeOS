import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0B0D',
        surface: '#121215',
        card: '#18181B',
        borderSubtle: '#27272A',
        gold: '#EAB308',
        goldBright: '#FACC15',
      },
    },
  },
  plugins: [],
};

export default config;
