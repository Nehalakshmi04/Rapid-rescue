
import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
        "./frontend/**/*.{ts,tsx,js,jsx,html}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '1.25rem',
			screens: {
				'2xl': '1240px'
			}
		},
		extend: {
			fontFamily: {
				sans: ['Inter', 'system-ui', 'sans-serif'],
				display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
			},
			boxShadow: {
				soft: '0 1px 2px rgba(16,24,40,.04), 0 4px 16px -4px rgba(16,24,40,.08)',
				lift: '0 2px 4px rgba(16,24,40,.04), 0 18px 40px -12px rgba(16,24,40,.18)',
				glow: '0 10px 30px -8px rgba(224,45,45,.55)',
			},
			colors: {
				// Rapid Rescue palette: one signal red, a deep indigo for trust,
				// muted supporting hues, and a single neutral family.
				red: { 50:'#FFF4F2',100:'#FFE5E0',200:'#FFCAC1',300:'#FFA395',400:'#FC715F',500:'#F2483A',600:'#DE2D2D',700:'#BA2028',800:'#991D25',900:'#7E1C24',950:'#45090D' },
				blue: { 50:'#F2F4FC',100:'#E3E8F8',200:'#C9D2F1',300:'#A3B2E6',400:'#768BD7',500:'#5568C9',600:'#3F4DB8',700:'#343E97',800:'#2D357A',900:'#262C5E',950:'#161937' },
				purple: { 50:'#F9F5FC',100:'#F1E9F8',200:'#E3D3F1',300:'#CDB0E4',400:'#AF85D2',500:'#935FBD',600:'#7A46A3',700:'#653A86',800:'#54326E',900:'#462C5B',950:'#2B153A' },
				green: { 50:'#EFFAF5',100:'#D8F3E6',200:'#B4E6D0',300:'#82D2B3',400:'#4DB792',500:'#2A9C78',600:'#1C7E62',700:'#186551',800:'#165142',900:'#134338',950:'#09261F' },
				gray: { 50:'#F8FAFC',100:'#F1F5F9',200:'#E2E8F0',300:'#CBD5E1',400:'#94A3B8',500:'#64748B',600:'#475569',700:'#334155',800:'#1E293B',900:'#0F172A',950:'#020617' },
				ink: { DEFAULT:'#111733', soft:'#1B2347', muted:'#5B6478' },
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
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
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				'fade-in': {
					'0%': {
						opacity: '0',
						transform: 'translateY(10px)'
					},
					'100%': {
						opacity: '1',
						transform: 'translateY(0)'
					}
				},
				'float': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
				'ping-slow': { '0%': { transform: 'scale(1)', opacity: '.55' }, '100%': { transform: 'scale(1.9)', opacity: '0' } },
				'slide-up': {
					'0%': {
						opacity: '0',
						transform: 'translateY(20px)'
					},
					'100%': {
						opacity: '1',
						transform: 'translateY(0)'
					}
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'fade-in': 'fade-in 0.5s ease-out',
				'slide-up': 'slide-up 0.6s ease-out',
				'float': 'float 5s ease-in-out infinite',
				'ping-slow': 'ping-slow 2.2s cubic-bezier(0,0,.2,1) infinite'
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
