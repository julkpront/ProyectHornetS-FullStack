import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MapErrorBoundary } from './MapErrorBoundary';
import { SpainMap } from './SpainMap';

afterEach(() => {
  cleanup();
});

function visibleTiles(container: HTMLElement): HTMLImageElement[] {
  const tiles = [...container.querySelectorAll<HTMLImageElement>('img.leaflet-tile')];
  if (tiles.length === 0) throw new Error('No se ha pintado ninguna tesela');
  return tiles;
}

/** Simula el resultado de descargar cada tesela visible: 'load' (bien) o 'error' (fallo). */
function finishTiles(container: HTMLElement, results: Array<'load' | 'error'>) {
  const tiles = visibleTiles(container);
  act(() => {
    tiles.forEach((tile, index) => {
      tile.dispatchEvent(new Event(results[index % results.length] ?? 'error'));
    });
  });
}

describe('SpainMap', () => {
  it('pinta el mapa con la atribución obligatoria de OpenStreetMap', () => {
    const { container } = render(<SpainMap />);
    expect(container.querySelector('.leaflet-container')).not.toBeNull();
    expect(screen.getByText('OpenStreetMap')).toBeTruthy();
    expect(screen.getByText(/contributors/)).toBeTruthy();
  });

  it('pide las teselas a tile.openstreetmap.org enviando solo el origen', () => {
    const { container } = render(<SpainMap />);
    const tile = container.querySelector<HTMLImageElement>('img.leaflet-tile');
    expect(tile?.src).toMatch(/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/);
    // Leaflet la asigna como propiedad de la imagen (jsdom no la refleja como atributo, el navegador sí).
    expect(tile?.referrerPolicy).toBe('strict-origin-when-cross-origin');
  });

  it('el botón alterna entre la península y Canarias', () => {
    render(<SpainMap />);
    const toCanarias = screen.getByRole('button', { name: 'Ver Canarias' });
    fireEvent.click(toCanarias);
    const toPeninsula = screen.getByRole('button', { name: 'Ver península' });
    fireEvent.click(toPeninsula);
    expect(screen.getByRole('button', { name: 'Ver Canarias' })).toBeTruthy();
  });

  it('si no carga ninguna tesela, muestra un mensaje de error en lugar del mapa', () => {
    const { container } = render(<SpainMap />);
    finishTiles(container, ['error']);
    expect(screen.getByRole('alert').textContent).toMatch(/No se pudo cargar el mapa/);
    expect(container.querySelector('.leaflet-container')).toBeNull();
  });

  it('si fallan algunas teselas pero otras cargan, el mapa se mantiene', () => {
    // jsdom no calcula tamaños: se simula un mapa de 800x600 para que Leaflet pida varias teselas.
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    const height = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 800,
    });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get: () => 600,
    });
    try {
      const { container } = render(<SpainMap />);
      expect(visibleTiles(container).length).toBeGreaterThan(1);
      finishTiles(container, ['error', 'load']);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(container.querySelector('.leaflet-container')).not.toBeNull();
    } finally {
      if (width) Object.defineProperty(HTMLElement.prototype, 'clientWidth', width);
      if (height) Object.defineProperty(HTMLElement.prototype, 'clientHeight', height);
    }
  });
});

describe('MapErrorBoundary', () => {
  it('si el mapa lanza un error, muestra el mensaje alternativo', () => {
    function Broken(): never {
      throw new Error('fallo simulado');
    }
    // React escribe el error en la consola aunque esté capturado: se silencia solo en este test.
    const original = console.error;
    console.error = () => undefined;
    try {
      render(
        <MapErrorBoundary fallback={<p role="alert">Mapa no disponible</p>}>
          <Broken />
        </MapErrorBoundary>,
      );
    } finally {
      console.error = original;
    }
    expect(screen.getByRole('alert').textContent).toBe('Mapa no disponible');
  });
});
