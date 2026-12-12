import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dropdown } from './Dropdown';

const OPTIONS = [
  { value: 'a', label: 'Ананас' },
  { value: 'b', label: 'Банан', disabled: true },
  { value: 'c', label: 'Череша' },
  { value: 'd', label: 'Диня' },
];

function Harness({ onChange = vi.fn() }: { onChange?: (v: string) => void }) {
  const [v, setV] = useState('');
  return (
    <>
      <Dropdown
        label="Плод"
        value={v}
        onChange={(x) => {
          setV(x);
          onChange(x);
        }}
        options={OPTIONS}
      />
      <button type="button">Извън</button>
    </>
  );
}

describe('Dropdown', () => {
  it('не използва native select и има правилни ARIA атрибути', () => {
    const { container } = render(<Harness />);
    expect(container.querySelector('select')).toBeNull();
    const combo = screen.getByRole('combobox', { name: /Плод/ });
    expect(combo).toHaveAttribute('aria-haspopup', 'listbox');
    expect(combo).toHaveAttribute('aria-expanded', 'false');
    expect(combo).toHaveTextContent('Изберете…');
  });

  it('избор с мишка', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('option', { name: 'Череша' }));
    expect(onChange).toHaveBeenCalledWith('c');
    expect(screen.getByRole('combobox')).toHaveTextContent('Череша');
  });

  it('клавиатура: стрелки (прескача disabled), Enter, Escape', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const combo = screen.getByRole('combobox');
    combo.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(combo).toHaveAttribute('aria-expanded', 'true');
    expect(combo.getAttribute('aria-activedescendant')).toMatch(/opt-0$/);
    await userEvent.keyboard('{ArrowDown}');
    expect(combo.getAttribute('aria-activedescendant')).toMatch(/opt-2$/);
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('c');
    expect(combo).toHaveAttribute('aria-expanded', 'false');

    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Escape}');
    expect(combo).toHaveAttribute('aria-expanded', 'false');
    expect(combo).toHaveFocus();
  });

  it('търсене по първа буква и End', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    screen.getByRole('combobox').focus();
    await userEvent.keyboard('{ArrowDown}д{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('d');
    await userEvent.keyboard('{ArrowDown}{Home}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('a');
  });

  it('затваря се при клик извън', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Извън' }));
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  });
});
