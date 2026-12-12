import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Accordion } from './Accordion';

const items = [
  { id: '1', title: 'Първи въпрос', content: 'Първи отговор' },
  { id: '2', title: 'Втори въпрос', content: 'Втори отговор' },
];

describe('Accordion', () => {
  it('отваря един елемент наведнъж с правилни aria-expanded', async () => {
    render(<Accordion items={items} />);
    const first = screen.getByRole('button', { name: 'Първи въпрос' });
    const second = screen.getByRole('button', { name: 'Втори въпрос' });
    await userEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: 'Първи въпрос' })).toHaveTextContent('Първи отговор');
    await userEvent.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'true');
    expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  it('навигация със стрелки', async () => {
    render(<Accordion items={items} />);
    screen.getByRole('button', { name: 'Първи въпрос' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Втори въпрос' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Първи въпрос' })).toHaveFocus();
  });
});
