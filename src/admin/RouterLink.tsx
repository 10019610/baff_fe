// M-047 LDS linkAs 어댑터 — LDS 링크 부품은 href 를 받고 react-router Link 는 to 를 받는다.
import type { MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type Props = {
  href: string;
  className?: string;
  children?: ReactNode;
  'aria-current'?: 'page';
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
};

export function RouterLink({ href, ...rest }: Props) {
  return <Link to={href} {...rest} />;
}
