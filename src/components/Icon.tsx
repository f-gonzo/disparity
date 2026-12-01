const paths = {
  'arrow-up-right': 'M4 12 12 4M5 4h7v7',
  'arrow-right': 'M2.5 8h11m-4.5-4.5L13.5 8 9 12.5',
  'arrow-left': 'M13.5 8h-11M7 3.5 2.5 8 7 12.5',
  'arrow-down': 'M8 2.5v11m-4.5-4.5L8 13.5 12.5 9',
  'chevron-down': 'm4 6 4 4 4-4',
  close: 'm4 4 8 8m0-8-8 8',
  play: 'm5 3 8 5-8 5Z',
  pause: 'M6 4v8m4-8v8',
  replay: 'M3 7a5 5 0 1 1 1.4 4.5M3 3.5V7h3.5',
  search: 'M10.5 10.5 14 14m-2.5-7.5a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
};

export default function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="ui-icon" viewBox="0 0 16 16" width="1em" height="1em"
      fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}
