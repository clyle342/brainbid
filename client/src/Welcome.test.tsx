import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Welcome } from './Welcome';

const html = renderToStaticMarkup(<Welcome onPlay={() => {}} />);

describe('Welcome', () => {
  it('shows the logo', () => {
    expect(html).toContain('src="/icon-512.png"');
  });

  it('shows the name of the game as the heading', () => {
    expect(html).toContain('<h1>BrainBid</h1>');
  });

  it('has a Play button', () => {
    expect(html).toMatch(/<button[^>]*>Play<\/button>/);
  });
});
