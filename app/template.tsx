/**
 * Template raiz das páginas.
 *
 * Antes havia aqui uma cortina preta em tela cheia (#transition-element)
 * que deslizava a cada navegação. Ela causava dois problemas: (1) clicar
 * em "Início" já estando na página inicial deixava a tela toda preta,
 * porque a cortina entrava e a "saída" nunca rodava na mesma rota;
 * (2) cada clique custava ~0,8s de animação antes de navegar e mais
 * ~0,8s para revelar a página, deixando o site lento. Removida: a
 * navegação agora é a padrão do Next (instantânea, com prefetch).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}
