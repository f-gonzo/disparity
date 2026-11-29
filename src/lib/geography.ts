export const territoryAnchors: Record<string, [number, number]> = {
  AU: [135, -26], CH: [8.2, 46.8], GB: [-3, 55], IS: [-19, 65], NO: [13, 66], NZ: [171, -42], CA: [-101, 58], AT: [16.37, 48.21], BE: [4.35, 50.85], BG: [23.32, 42.7], HR: [15.98, 45.81],
  CY: [33.38, 35.17], CZ: [14.44, 50.08], DK: [12.57, 55.68], EE: [24.75, 59.44],
  FI: [24.94, 60.17], FR: [2.35, 48.86], DE: [13.4, 52.52], GR: [23.73, 37.98],
  HU: [19.04, 47.5], IE: [-6.26, 53.35], IT: [12.5, 41.9], LV: [24.11, 56.95],
  LT: [25.28, 54.69], LU: [6.13, 49.61], MT: [14.51, 35.9], NL: [4.9, 52.37],
  PL: [21.01, 52.23], PT: [-9.14, 38.72], RO: [26.1, 44.43], SK: [17.11, 48.15],
  SI: [14.5, 46.05], ES: [-3.7, 40.42], SE: [18.07, 59.33], US: [-96, 39],
};

export const territoryCodesByNumericId: Record<string, string> = {
  '036': 'AU', '352': 'IS', '554': 'NZ', '578': 'NO', '756': 'CH', '826': 'GB', '124': 'CA', '040': 'AT', '056': 'BE', '100': 'BG', '191': 'HR', '196': 'CY', '203': 'CZ',
  '208': 'DK', '233': 'EE', '246': 'FI', '250': 'FR', '276': 'DE', '300': 'GR',
  '348': 'HU', '372': 'IE', '380': 'IT', '428': 'LV', '440': 'LT', '442': 'LU',
  '470': 'MT', '528': 'NL', '616': 'PL', '620': 'PT', '642': 'RO', '703': 'SK',
  '705': 'SI', '724': 'ES', '752': 'SE', '840': 'US',
};

export const PALETTE = ['#725349', '#98634f', '#b46b52', '#e28663', '#ff6846'];
export const NO_DATA = '#363439';
export const GRID = '#796860';
export const OUTLINE = '#8f7569';
export const HIGHLIGHT = '#ffdac6';

export function mapThresholds(metric: 'top01' | 'top1', equivalence: boolean) {
  if (equivalence) return metric === 'top01' ? [50, 65, 75, 85] : [65, 75, 85, 95];
  return metric === 'top01' ? [5, 10, 15, 20] : [15, 20, 25, 30];
}

