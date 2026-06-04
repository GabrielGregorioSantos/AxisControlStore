import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  showText?: boolean;
  size?: number;
};

export function Logo({ className, showText = true, size = 36 }: Props) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow"
      >
        <defs>
          <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="hsl(199, 89%, 55%)" />
            <stop offset="100%" stopColor="hsl(243, 75%, 59%)" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="url(#logo-gradient)" />
        <path
          d="M9 22 L16 9 L23 22 M12 18 H20"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      {showText && (
        <div className="flex flex-col leading-tight">
          <span className="font-bold text-lg tracking-tight bg-gradient-to-br from-primary to-accent bg-clip-text text-transparent">
            AxisControl
          </span>
          <span className="text-[10px] text-muted-foreground -mt-0.5 tracking-widest uppercase">
            by GregEstoque
          </span>
        </div>
      )}
    </div>
  );
}
