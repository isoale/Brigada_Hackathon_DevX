import { useEffect, useState } from "react";

import { fetchFiatRate, type FiatRate } from "../lib/fiat";

/**
 * Cotización de ADA en moneda local. Se pide una vez, con caché corta en
 * `fiat.ts`. Si falla, `rate` queda `null` y el consumidor no muestra nada.
 */
export function useFiatRate(): FiatRate | null {
  const [rate, setRate] = useState<FiatRate | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchFiatRate().then((next) => {
      if (alive && next) setRate(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  return rate;
}
