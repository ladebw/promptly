import Link from "next/link";
import { cn } from "@/lib/cn";
import {
  SECONDARY_BASE,
  SECONDARY_SIZES,
  SECONDARY_VARIANTS,
  type ControlSize,
  type SecondaryVariant,
} from "@/lib/ui";

interface CommonProps {
  children: React.ReactNode;
  size?: ControlSize;
  variant?: SecondaryVariant;
  className?: string;
  fullWidth?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  ariaLabel?: string;
}

interface LinkProps extends CommonProps {
  href: string;
  onClick?: () => void;
  type?: never;
  disabled?: never;
}

interface ButtonProps extends CommonProps {
  href?: undefined;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
}

export type SecondaryButtonProps = LinkProps | ButtonProps;

export function SecondaryButton(props: SecondaryButtonProps) {
  const {
    children,
    size = "md",
    variant = "ghost",
    className,
    fullWidth,
    iconLeft,
    iconRight,
    ariaLabel,
  } = props;

  const classes = cn(
    SECONDARY_BASE,
    SECONDARY_SIZES[size],
    SECONDARY_VARIANTS[variant],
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
