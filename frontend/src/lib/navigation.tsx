import React, { useMemo } from "react";
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
  useSearchParams as useRouterSearchParams,
  type LinkProps,
} from "react-router-dom";

export type Route = string;

export interface AppLinkProps extends Omit<LinkProps, "to" | "prefetch"> {
  href: string | { pathname?: string; search?: string; hash?: string };
  prefetch?: boolean;
}

export const Link = React.forwardRef<HTMLAnchorElement, AppLinkProps>(
  function Link({ href, prefetch: _prefetch, ...props }, ref) {
    const to =
      typeof href === "string"
        ? href
        : `${href.pathname || ""}${href.search || ""}${href.hash || ""}`;
    return <RouterLink ref={ref} to={to} {...props} />;
  }
);

export interface AppImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
  quality?: number;
  sizes?: string;
}

export function Image({
  src,
  alt,
  fill,
  priority,
  unoptimized: _unoptimized,
  quality: _quality,
  style,
  className,
  ...props
}: AppImageProps) {
  const fillStyle: React.CSSProperties | undefined = fill
    ? {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        ...style,
      }
    : style;

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={className}
      style={fillStyle}
      {...props}
    />
  );
}

export function usePathname(): string {
  return useLocation().pathname;
}

export function useSearchParams(): URLSearchParams {
  const [searchParams] = useRouterSearchParams();
  return searchParams;
}

export function useRouter() {
  const navigate = useNavigate();

  return useMemo(
    () => ({
      push: (href: string, _options?: { scroll?: boolean }) => navigate(href),
      replace: (href: string, _options?: { scroll?: boolean }) =>
        navigate(href, { replace: true }),
      back: () => navigate(-1),
      forward: () => navigate(1),
      refresh: () => window.location.reload(),
      prefetch: () => {},
    }),
    [navigate]
  );
}
