/**
 * Listas de muestra del demo, en un módulo sin dependencias pesadas. La
 * landing importa `caudal` para las cifras en vivo; si las listas vivieran en
 * `demo.ts`, ese bundle arrastraría Mesh/Serialization aunque no haya demo.
 */
export type SampleStream = {
  id: string;
  worker: string;
  concept: string;
};

export const sample: {
  txs: string[];
  streams: SampleStream[];
} = {
  txs: [],
  streams: [],
};
