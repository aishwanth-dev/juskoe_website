import { useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { requestDownload } from "@/lib/download";
import { usePlatform } from "@/lib/platform";
import MacInstructionsModal from "./MacInstructionsModal";

/** The four-square Windows logo. */
export const WindowsIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801" />
  </svg>
);

/** The Apple glyph. */
export const AppleIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
  </svg>
);

type Variant = "purple" | "black" | "white" | "ghost-dark" | "ghost-light";

interface PlatformDownloadButtonProps {
  target: "windows" | "mac";
  variant?: Variant;
  /** Overrides the default label. */
  label?: string;
  className?: string;
  /** Called after a click, for example to close a mobile menu. */
  onAfterClick?: () => void;
  /** Smaller paddings for tight places such as the navbar. */
  compact?: boolean;
}

const variantClass: Record<Variant, string> = {
  purple: "btn-purple",
  black: "btn-black",
  white: "btn-white",
  "ghost-dark": "btn-ghost-dark",
  "ghost-light": "btn-ghost-light",
};

/**
 * One explicit download button for one platform. Both platforms are always
 * offered; this component never hides one based on the visitor's OS.
 * The real download flow (sign-in gate, tracking) lives in src/lib/download.ts.
 */
const PlatformDownloadButton = ({
  target,
  variant = target === "windows" ? "purple" : "black",
  label,
  className = "",
  onAfterClick,
  compact = false,
}: PlatformDownloadButtonProps) => {
  const [modalOpen, setModalOpen] = useState(false);
  const isMac = target === "mac";

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (isMac) {
      // The setup modal is the feedback here, so no toast.
      void requestDownload({ target: "mac", notify: false });
      setModalOpen(true);
    } else {
      void requestDownload({ target: "windows" });
    }
    onAfterClick?.();
  };

  const text = label ?? (isMac ? "Download for macOS" : "Download for Windows");
  const Icon = isMac ? AppleIcon : WindowsIcon;

  return (
    <>
      <a
        href="/download"
        onClick={handleClick}
        className={`btn ${variantClass[variant]} ${compact ? "!min-h-[40px] !px-4 !text-sm" : ""} ${className}`}
      >
        <Icon className={compact ? "h-4 w-4" : "h-[18px] w-[18px]"} />
        {text}
        {isMac && !compact && (
          <span className="rounded-md bg-amber-400 px-1.5 py-[3px] text-[10px] font-extrabold uppercase leading-none tracking-wider text-[#1a1305]">
            Beta
          </span>
        )}
      </a>
      {isMac && <MacInstructionsModal open={modalOpen} onClose={() => setModalOpen(false)} />}
    </>
  );
};

/**
 * Navbar style button: resolves to the visitor's platform download, and sends
 * unknown platforms (phones, Linux, detection failures) to the /download chooser
 * instead of serving the wrong installer.
 */
export const SmartDownloadButton = ({
  className = "",
  onAfterClick,
  compact = true,
  label = "Download now",
  variant = "purple",
}: {
  className?: string;
  onAfterClick?: () => void;
  compact?: boolean;
  label?: string;
  variant?: Variant;
}) => {
  const platform = usePlatform();
  if (platform === "other") {
    return (
      <Link
        to="/download"
        onClick={onAfterClick}
        className={`btn ${variantClass[variant]} ${compact ? "!min-h-[40px] !px-4 !text-sm" : ""} ${className}`}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        {label}
      </Link>
    );
  }
  return (
    <PlatformDownloadButton
      target={platform === "mac" ? "mac" : "windows"}
      variant={variant}
      label={label}
      compact={compact}
      className={className}
      onAfterClick={onAfterClick}
    />
  );
};

export default PlatformDownloadButton;
