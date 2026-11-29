export type BillionaireRow = {
  id: string;
  name: string;
  millions: number;
  country: string;
  business: string;
  portrait: string;
  rank: number;
};

export const DIRECTORY_PAGE_SIZE = 24;
export const DIRECTORY_SOURCE = 'https://www.gapminder.org/data/documentation/billionaires-dataset/';
