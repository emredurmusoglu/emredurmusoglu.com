function Icon({ className = "h-5 w-5", children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

type Props = { className?: string };

export const CloseIcon = (p: Props) => <Icon {...p}><path d="M6 6l12 12M18 6 6 18" /></Icon>;
export const BackIcon = (p: Props) => <Icon {...p}><path d="M15 5l-7 7 7 7" /></Icon>;
export const PauseIcon = (p: Props) => <Icon {...p}><path d="M8.5 5v14M15.5 5v14" /></Icon>;
export const PlayIcon = (p: Props) => <Icon {...p}><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></Icon>;
export const InfoIcon = (p: Props) => <Icon {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.8v.1" /></Icon>;
export const CheckIcon = (p: Props) => <Icon {...p}><path d="m5 13 4 4L19 7" /></Icon>;
export const MicIcon = (p: Props) => (
  <Icon {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></Icon>
);
export const MicOffIcon = (p: Props) => (
  <Icon {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M4 4l16 16" /></Icon>
);
export const SoundIcon = (p: Props) => (
  <Icon {...p}><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /></Icon>
);
export const SoundOffIcon = (p: Props) => (
  <Icon {...p}><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5" /></Icon>
);
/** Kickboks takvimindeki işaretle aynı ev */
export const HouseIcon = (p: Props) => (
  <Icon {...p}><path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9" /></Icon>
);
