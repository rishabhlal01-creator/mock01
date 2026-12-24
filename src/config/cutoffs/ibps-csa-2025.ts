import type { CutoffTable } from '../../engine/types';

/**
 * Lowest Main exam scores provisionally allotted under CRP CSA-XV, from
 * Annexure B of the IBPS notice dated 2 March 2026. Chandigarh is missing
 * because its allotment was on hold by court order. IBPS has taken the notice
 * down, so the link is to a copy of the original file.
 *
 * Earlier years are left out: the official lists are gone, and only retyped
 * tables on other sites remain.
 */
export const ibpsCsa2025: CutoffTable = {
  year: '2025',
  outOf: 100,
  source: 'IBPS notice of 2 March 2026',
  sourceUrl: 'https://img2.freejobalert.com/news/2026/03/ibps-clerk-mains-cut-off-marks-69a52c97b65ba85887708.pdf',
  categories: ['SC', 'ST', 'OBC (NCL)', 'EWS', 'General (UR)', 'Hearing (HI)', 'Orthopaedic (OC)', 'Visual (VI)', 'Intellectual (ID)', 'Ex-servicemen', 'Disabled ex-servicemen'],
  rows: {
    'Andaman & Nicobar': [null, null, 35.63, 31.88, 35.38, null, null, null, null, 37.38, null],
    'Andhra Pradesh': [40.25, 34.88, 46, 43.13, 46, 19.38, 38.38, 33.38, 40.88, 30, 26.5],
    'Arunachal Pradesh': [null, 26.75, null, 28.88, 33, null, null, null, null, 23.25, null],
    'Assam': [34.13, 29.25, 34.75, 30, 39.25, null, 25.38, 21.75, null, 20.13, 19.63],
    'Bihar': [26, 24.5, 41, 41.88, 42.88, 25.38, 23.13, 25.63, null, 22.13, 21.5],
    'Chhattisgarh': [33.25, 28, 44.25, 35.88, 41.25, 33.5, 25.38, 24.13, null, 23, null],
    'Dadra & Nagar Haveli and Daman & Diu': [null, 20, 41, 22.88, 31.88, null, null, null, null, null, null],
    'Delhi': [37.38, 29.88, 43.13, 45.25, 47.88, null, 27.63, 34.75, 24.38, 37.38, 28],
    'Goa': [null, 21.88, 34.38, 28.38, 30.63, null, null, null, null, 18.5, null],
    'Gujarat': [34.75, 23.25, 37, 34.38, 38.25, null, 25.25, 33.38, null, 23.25, 18.88],
    'Haryana': [33.5, null, 41.13, 40.5, 44.38, 26, 27.63, null, null, 25.25, 34.25],
    'Himachal Pradesh': [38, 42.25, 40.13, 41.75, 45.25, null, 35.75, 30, 41.13, 31.5, null],
    'Jammu & Kashmir': [41.63, 37.25, 35.38, 41.63, 44.88, null, 37.5, null, null, 32.63, 33.25],
    'Jharkhand': [29.38, 30.13, 41.5, 38, 42.13, null, 25.38, 33.88, null, 24.5, 25.75],
    'Karnataka': [32.38, 28.75, 39.38, 33.5, 39.38, 21.25, 28.5, 27.38, null, 15.75, 33.75],
    'Kerala': [32, 29.25, 44.5, 30.5, 45.5, 23.38, 28.38, 24.38, 15.88, 29.88, 19.75],
    'Ladakh': [null, 36.13, null, null, 24.63, null, null, null, null, null, null],
    'Lakshadweep': [null, 24.25, null, null, 25.75, null, 22.63, null, null, null, null],
    'Madhya Pradesh': [31.25, 26.13, 42.63, 39.88, 43.63, null, 33.63, 24.5, null, 26.38, 30],
    'Maharashtra': [38.88, 27.88, 40.25, 38.13, 41.13, 23.63, 30.13, 36.25, 21.75, 20.38, 22.5],
    'Manipur': [null, 34.5, 49.13, 29, 42, null, 31.5, null, null, 27.63, null],
    'Meghalaya': [null, 35.75, null, null, 34.38, null, null, null, null, null, null],
    'Mizoram': [null, 34, null, null, 28.88, null, null, null, null, 25.13, null],
    'Nagaland': [null, 33.5, null, null, 33.63, null, null, null, null, 19.25, null],
    'Odisha': [28.88, 22.38, 43.75, 38.13, 44.38, 21.63, 25.38, 25.13, null, 26.25, 16.5],
    'Puducherry': [37.38, null, 40, null, 37.5, null, null, null, null, null, null],
    'Punjab': [32.88, null, 41, 43.13, 47.13, null, 25.75, 35, null, 27.25, null],
    'Rajasthan': [33.5, 28.25, 46, 45.13, 46.63, null, 36.75, 31.5, 30, 29.38, 26],
    'Sikkim': [null, 29.13, 40.75, null, 42, null, null, null, null, null, null],
    'Tamil Nadu': [35.63, 30.5, 45.88, 18.38, 45.88, 19, 27.5, 26.75, 14.75, 19.25, 19],
    'Telangana': [37.13, 39.38, 43.63, 40.88, 43.75, null, 36.63, 29.5, null, 18, null],
    'Tripura': [41, 25, null, null, 39.75, null, null, null, null, 22.5, null],
    'Uttar Pradesh': [29.5, 25.5, 38.25, 40.25, 42.25, 22.13, 29.13, 29.25, 21, 21.75, 23.5],
    'Uttarakhand': [36.13, null, 44.75, 45, 47.38, null, 43.75, null, null, 34.5, 37.13],
    'West Bengal': [34.38, 29.38, 36.25, 31.75, 44.75, 24.13, 22.5, 20, 29.13, 15.88, 24.75],
  },
};
