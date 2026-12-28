import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openCookieSettings, readConsent } from '@/services/consent';
import { renderWithProviders } from '@/test/utils';
import { CookieConsent } from './CookieConsent';

describe('CookieConsent', () => {
  it('отказът е в настройките и се запазва', async () => {
    renderWithProviders(<CookieConsent />);
    const banner = await screen.findByTestId('cookie-banner');
    expect(banner).toHaveTextContent('Бисквитки и поверителност');
    // В началния банер са само „Настройки“ и „Приеми всички“; отказът е в настройките.
    expect(screen.queryByRole('button', { name: 'Откажи незадължителните' })).not.toBeInTheDocument();
    expect(readConsent(1)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Откажи незадължителните' }));
    await waitFor(() => expect(screen.queryByTestId('cookie-banner')).not.toBeInTheDocument());
    expect(readConsent(1)).toMatchObject({ necessary: true, analytics: false, marketing: false });
  });

  it('„Приеми всички“ включва всички категории', async () => {
    renderWithProviders(<CookieConsent />);
    await userEvent.click(await screen.findByRole('button', { name: 'Приеми всички' }));
    expect(readConsent(1)).toMatchObject({ analytics: true, marketing: true });
  });

  it('настройки по категории; необходимите не могат да се изключат; промяна по-късно', async () => {
    renderWithProviders(<CookieConsent />);
    await userEvent.click(await screen.findByRole('button', { name: 'Настройки' }));
    const dialog = await screen.findByRole('dialog', { name: 'Настройки на бисквитките' });
    expect(screen.getByRole('switch', { name: 'Необходими' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Необходими' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(screen.getByRole('switch', { name: 'Маркетингови' }));
    await userEvent.click(screen.getByRole('button', { name: 'Запази избора' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(readConsent(1)).toMatchObject({ analytics: false, marketing: true });

    // Повторно отваряне (както от линка във footer).
    openCookieSettings();
    expect(await screen.findByRole('dialog', { name: 'Настройки на бисквитките' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Маркетингови' })).toHaveAttribute('aria-checked', 'true');
  });

  it('при нова версия на политиката изисква ново съгласие', () => {
    localStorage.setItem(
      'bs_cookie_consent',
      JSON.stringify({ necessary: true, analytics: true, marketing: true, version: 0 }),
    );
    expect(readConsent(1)).toBeNull();
  });
});
