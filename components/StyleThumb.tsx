import type { VisualStyleOption } from "@/lib/wizard/options";

const JAR_SHADOW =
  "0 6px 12px -8px rgba(120,86,60,0.55), inset 0 1px 0 rgba(255,255,255,0.7)";

/**
 * Abstract, CSS-drawn product thumbnails. No external or copyrighted imagery —
 * each tile is a handful of gradients and shapes.
 */
export function StyleThumb({ kind }: { kind: VisualStyleOption["thumb"] }) {
  const frame =
    "relative h-[62px] w-full overflow-hidden rounded-[11px] ring-1 ring-inset ring-black/[0.04]";

  if (kind === "lifestyle") {
    return (
      <span
        className={frame}
        style={{
          background: "linear-gradient(158deg,#F6F9EC 0%,#E5EED2 100%)",
        }}
      >
        <span
          className="absolute -left-3 bottom-0 h-[34px] w-[18px] -rotate-[26deg] rounded-full"
          style={{
            background: "linear-gradient(160deg,#D2E0B2,#B6CD8E)",
          }}
        />
        <span
          className="absolute right-1.5 top-1.5 h-[18px] w-[10px] rotate-[28deg] rounded-full"
          style={{ background: "linear-gradient(160deg,#CBDB9F,#B0C784)" }}
        />
        <span
          className="absolute bottom-2 right-4 h-[20px] w-[15px] rounded-[5px]"
          style={{
            background: "linear-gradient(160deg,#FFFFFF,#EFE6D8)",
            boxShadow: JAR_SHADOW,
          }}
        />
      </span>
    );
  }

  if (kind === "bold") {
    return (
      <span
        className={frame}
        style={{
          background: "linear-gradient(140deg,#FFD9B8 0%,#FF9A62 100%)",
        }}
      >
        <span className="absolute -right-3 -top-4 h-[46px] w-[46px] rounded-full bg-white/35" />
        <span className="absolute bottom-2 left-3.5 h-[26px] w-[26px] -rotate-[13deg] rounded-[9px] bg-white/85" />
        <span className="absolute bottom-4 right-4 h-[11px] w-[11px] rounded-full bg-[#EF6E38]" />
      </span>
    );
  }

  if (kind === "luxury") {
    return (
      <span
        className={frame}
        style={{
          background: "linear-gradient(155deg,#F8EFE6 0%,#E7D5C4 100%)",
        }}
      >
        <span
          className="absolute bottom-3 left-1/2 h-[34px] w-[17px] -translate-x-1/2 rounded-[6px]"
          style={{
            background: "linear-gradient(160deg,#F3E4D0,#D3B896)",
            boxShadow: "0 10px 16px -10px rgba(120,86,60,0.9)",
          }}
        />
        <span className="absolute bottom-[46px] left-1/2 h-[7px] w-[11px] -translate-x-1/2 rounded-[2px] bg-[#C9A272]" />
        <span className="absolute bottom-[26px] left-1/2 h-[7px] w-[17px] -translate-x-1/2 bg-[#C9A272]/45" />
        <span className="absolute bottom-[18px] left-1/2 h-[14px] w-[4px] -translate-x-1/2 rounded-full bg-white/45" />
        <span className="absolute right-3.5 top-3 h-2 w-2 rounded-full bg-white/85" />
      </span>
    );
  }

  // clean & minimal
  return (
    <span
      className={frame}
      style={{
        background: "linear-gradient(158deg,#FFF9F1 0%,#FAEEE1 100%)",
      }}
    >
      <span
        className="absolute inset-x-0 bottom-0 h-1/2"
        style={{
          background:
            "linear-gradient(to top, rgba(212,183,157,0.3), rgba(212,183,157,0))",
        }}
      />
      <span
        className="absolute bottom-2 left-1/2 h-[28px] w-[22px] -translate-x-1/2 rounded-[7px]"
        style={{
          background: "linear-gradient(160deg,#FFF6EA,#E9D2BA)",
          boxShadow: JAR_SHADOW,
        }}
      />
      <span className="absolute bottom-[29px] left-1/2 h-[7px] w-[13px] -translate-x-1/2 rounded-[3px] bg-[#DFC3A8]" />
      <span className="absolute bottom-[13px] left-[calc(50%-6px)] h-[9px] w-[3px] rounded-full bg-white/60" />
      <span className="absolute left-3 top-3 h-1.5 w-1.5 rounded-full bg-white/80" />
    </span>
  );
}
