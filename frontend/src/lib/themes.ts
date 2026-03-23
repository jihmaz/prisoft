import { AppTheme } from '@/types/project';

export interface ThemePreset {
    id: string;
    name: string;
    nameAr: string;
    preview: { bg: string; card: string; accent: string };
    theme: AppTheme;
}

export const themePresets: ThemePreset[] = [
    {
        id: 'dark-pro',
        name: 'Dark Pro',
        nameAr: 'داكن احترافي',
        preview: { bg: '#0B0D11', card: '#13161D', accent: '#6C5CE7' },
        theme: {
            primaryColor: '#6C5CE7',
            accentColor: '#00D2FF',
            backgroundColor: '#0B0D11',
            textColor: '#E8ECF1',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '12px',
            direction: 'rtl',
        },
    },
    {
        id: 'ocean',
        name: 'Ocean Blue',
        nameAr: 'أزرق المحيط',
        preview: { bg: '#0A1628', card: '#0F2035', accent: '#00B4D8' },
        theme: {
            primaryColor: '#00B4D8',
            accentColor: '#48CAE4',
            backgroundColor: '#0A1628',
            textColor: '#CAF0F8',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '14px',
            direction: 'rtl',
        },
    },
    {
        id: 'forest',
        name: 'Forest Green',
        nameAr: 'أخضر الغابة',
        preview: { bg: '#0D1912', card: '#132717', accent: '#51CF66' },
        theme: {
            primaryColor: '#51CF66',
            accentColor: '#95E6A6',
            backgroundColor: '#0D1912',
            textColor: '#D4ECD6',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '10px',
            direction: 'rtl',
        },
    },
    {
        id: 'sunset',
        name: 'Sunset Warm',
        nameAr: 'غروب دافئ',
        preview: { bg: '#1A0E0A', card: '#2A1610', accent: '#FF9F43' },
        theme: {
            primaryColor: '#FF9F43',
            accentColor: '#FECA57',
            backgroundColor: '#1A0E0A',
            textColor: '#F5E6D3',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '16px',
            direction: 'rtl',
        },
    },
    {
        id: 'minimal-light',
        name: 'Minimal Light',
        nameAr: 'فاتح بسيط',
        preview: { bg: '#FAFBFC', card: '#FFFFFF', accent: '#5B5FC7' },
        theme: {
            primaryColor: '#5B5FC7',
            accentColor: '#7C83DB',
            backgroundColor: '#FAFBFC',
            textColor: '#1A1D26',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '8px',
            direction: 'rtl',
        },
    },
    {
        id: 'corporate',
        name: 'Corporate',
        nameAr: 'مؤسسي رسمي',
        preview: { bg: '#0E1117', card: '#161B22', accent: '#58A6FF' },
        theme: {
            primaryColor: '#58A6FF',
            accentColor: '#79C0FF',
            backgroundColor: '#0E1117',
            textColor: '#C9D1D9',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '6px',
            direction: 'rtl',
        },
    },
];

export function getThemeById(id: string): ThemePreset | undefined {
    return themePresets.find(t => t.id === id);
}
