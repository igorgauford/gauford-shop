import Link from "next/link";

interface ComponentProps {
  href: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Antigamente este componente chamava uma animação de saída (cortina
 * preta de 0,8s) antes de navegar — era a maior causa da lentidão
 * percebida e do bug da tela preta ao clicar no item da página atual.
 * Agora é um Link comum do Next: navegação instantânea e com prefetch.
 * O nome/assinatura foram mantidos para não tocar nos chamadores.
 */
export default function TransitionLink({
  href,
  children,
  className,
}: ComponentProps) {
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
