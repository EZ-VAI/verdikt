import { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

interface SettingsRowProps {
  icon?: ReactNode;
  label: string;
  value?: string | ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  danger?: boolean;
  children?: ReactNode;
}

const SettingsRow = ({ icon, label, value, onClick, chevron = false, danger = false, children }: SettingsRowProps) => {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors ${
        onClick ? 'hover:bg-muted/50 active:bg-muted/70 cursor-pointer' : ''
      }`}
    >
      {icon && (
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
          danger ? 'bg-destructive/10' : 'bg-primary/10'
        }`}>
          <span className={danger ? 'text-destructive' : 'text-primary'}>{icon}</span>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className={`font-display text-sm font-bold ${danger ? 'text-destructive' : 'text-foreground'}`}>
          {label}
        </p>
      </div>
      {children}
      {value && !children && (
        <span className="text-xs text-muted-foreground font-body flex-shrink-0">{value}</span>
      )}
      {chevron && <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
    </Wrapper>
  );
};

export default SettingsRow;
