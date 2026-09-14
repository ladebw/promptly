import Link from "next/link";
import { cn } from "@/lib/cn";
import { PRIMARY_BASE, PRIMARY_SIZES, type ControlSize } from "@/lib/ui";

interface CommonProps {
  children: React.ReactNode;
  size?: ControlSize;
  className?: string;
  fullWidth?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

interface LinkProps extends CommonProps {
  href: string;
  onClick?: () => void;
  type?: never;
  disabled?: never;
  ariaLabel?: string;
}

interface ButtonProps extends CommonProps {
  href?: undefined;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  ariaLabel?: string;
}

export type PrimaryButtonProps = LinkProps | ButtonProps;

export function PrimaryButton(props: PrimaryButtonProps) {
  const {
    children,
    size = "md",
    className,
    fullWidth,
    iconLeft,
    iconRight,
    ariaLabel,
  } = props;

  const classes = cn(
    PRIMARY_BASE,
    PRIMARY_SIZES[size],
    fullWidth && "w-full",
    className,
  );

  const content = (
    <>
      {iconLeft}
      <span>{children}</span>
      {iconRight}
    </>
  );

  if (props.href !== undefined) {
    return (
      <Link
        href={props.href}
        onClick={props.onClick}
        aria-label={ariaLabel}
        className={classes}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={props.type ?? "button"}
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={ariaLabel}
      className={classes}
    >
      {content}
    </button>
  );
}
