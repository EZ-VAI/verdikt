import { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
  delay?: number;
}

const SettingsSection = ({ title, children, delay = 0 }: SettingsSectionProps) => (
  <motion.div
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="mb-6"
  >
    <h2 className="font-display text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
      {title}
    </h2>
    <div className="rounded-2xl bg-card border border-border overflow-hidden divide-y divide-border"
      style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}
    >
      {children}
    </div>
  </motion.div>
);

export default SettingsSection;
