import { deTexto, paraTexto, type Gravacao } from './regras/gravacao';

const CHAVE = 'greedlock';
/** O progresso fica no navegador, sem conta, com cópia em arquivo (D-143). */
export function ler(): Gravacao | undefined {
  let texto: string | null = null;
  try { texto = localStorage.getItem(CHAVE); return texto ? deTexto(texto) : undefined; } catch {
    // não apaga o que não entende: guarda ao lado, para dar para recuperar
    if (texto) try { localStorage.setItem(`${CHAVE}-ilegivel`, texto); } catch { /* sem espaço */ }
    return undefined;
  }
}
export function escrever(g: Gravacao): boolean {
  try { localStorage.setItem(CHAVE, paraTexto(g)); return true; } catch { return false; }
}
export const apagar = (): void => localStorage.removeItem(CHAVE);

export function baixar(g: Gravacao): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([paraTexto(g)], { type: 'application/json' }));
  a.download = `greedlock-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const abrir = async (arquivo: File): Promise<Gravacao> => deTexto(await arquivo.text());
