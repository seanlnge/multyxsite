import { type Config } from "tailwindcss";
import { fontFamily } from "tailwindcss/defaultTheme";

export default {
    darkMode: ["class"],
    content: ["./src/**/*.tsx"],
    theme: {
    	extend: {
    		fontFamily: {
    			sans: [
    				'var(--font-chocolate)',
                    ...fontFamily.sans
                ],
				header: [
					'var(--font-chakra-petch)',
					...fontFamily.sans
				]
    		},
    		borderRadius: {
    			lg: 'var(--radius)',
    			md: 'calc(var(--radius) - 2px)',
    			sm: 'calc(var(--radius) - 4px)'
    		},
    		colors: {
    			background: 'hsl(var(--background))',
    			foreground: 'hsl(var(--foreground))',
    			card: {
    				DEFAULT: 'hsl(var(--card))',
    				foreground: 'hsl(var(--card-foreground))'
    			},
    			popover: {
    				DEFAULT: 'hsl(var(--popover))',
    				foreground: 'hsl(var(--popover-foreground))'
    			},
    			primary: {
    				DEFAULT: 'hsl(var(--primary))',
    				foreground: 'hsl(var(--primary-foreground))'
    			},
    			secondary: {
    				DEFAULT: 'hsl(var(--secondary))',
    				foreground: 'hsl(var(--secondary-foreground))'
    			},
    			muted: {
    				DEFAULT: 'hsl(var(--muted))',
    				foreground: 'hsl(var(--muted-foreground))'
    			},
    			accent: {
    				DEFAULT: 'hsl(var(--accent))',
    				foreground: 'hsl(var(--accent-foreground))'
    			},
    			destructive: {
    				DEFAULT: 'hsl(var(--destructive))',
    				foreground: 'hsl(var(--destructive-foreground))'
    			},
    			border: 'hsl(var(--border))',
    			input: 'hsl(var(--input))',
    			ring: 'hsl(var(--ring))',
    			chart: {
    				'1': 'hsl(var(--chart-1))',
    				'2': 'hsl(var(--chart-2))',
    				'3': 'hsl(var(--chart-3))',
    				'4': 'hsl(var(--chart-4))',
    				'5': 'hsl(var(--chart-5))'
    			},
    			sidebar: {
    				DEFAULT: 'hsl(var(--sidebar-background))',
    				foreground: 'hsl(var(--sidebar-foreground))',
    				primary: 'hsl(var(--sidebar-primary))',
    				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
    				accent: 'hsl(var(--sidebar-accent))',
    				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
    				border: 'hsl(var(--sidebar-border))',
    				ring: 'hsl(var(--sidebar-ring))'
    			},
				m: {
					primary: {
						DEFAULT: 'var(--m-primary)',
						light: 'var(--m-primary-light)',
						ultralight: 'var(--m-primary-ultralight)',
						white: 'var(--m-primary-white)',
						dark: 'var(--m-primary-dark)',
						ultradark: 'var(--m-primary-ultradark)',
						black: 'var(--m-primary-black)',
						blueshift: 'var(--m-primary-blueshift)',
						shallow: 'var(--m-primary-shallow)',
						ultrashallow: 'var(--m-primary-ultrashallow)',
						shallowultralight: 'var(--m-primary-shallowultralight)',
						shallowdark: 'var(--m-primary-shallowdark)'
					},
					accent: {
						DEFAULT: 'var(--m-accent)',
						light: 'var(--m-accent-light)',
						ultralight: 'var(--m-accent-ultralight)',
						dark: 'var(--m-accent-dark)',
						ultradark: 'var(--m-accent-ultradark)',
						shallow: 'var(--m-accent-shallow)',
						ultrashallow: 'var(--m-accent-ultrashallow)'
					},
					white: {
						DEFAULT: 'var(--m-white)',
						hover: 'var(--m-white-hover)'
					},
					grey: {
						DEFAULT: 'var(--m-grey)'
					},
					black: {
						DEFAULT: 'var(--m-black)'
					}
				}
    		}
    	}
    },
    plugins: [require("tailwindcss-animate")],
} satisfies Config;
