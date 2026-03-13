import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface OnboardingFlowProps {
  onComplete: () => void;
}

const STEPS = [
  {
    title: "You'd use Verdikt mostly for…",
    subtitle: 'Pick all that apply',
    key: 'primary_use_case',
    options: [
      { label: 'Relationships', value: 'relationships' },
      { label: 'Friends', value: 'friends' },
      { label: 'Roommates', value: 'roommates' },
      { label: 'Family', value: 'family' },
      { label: 'Everything', value: 'everything' },
    ],
  },
  {
    title: 'What do you want most from Verdikt?',
    subtitle: 'Pick all that apply',
    key: 'desired_outcome',
    options: [
      { label: 'Clarity', value: 'clarity' },
      { label: 'Fairness', value: 'fairness' },
      { label: 'Better replies', value: 'better_replies' },
      { label: 'Conflict repair', value: 'conflict_repair' },
      { label: 'Closure', value: 'closure' },
    ],
  },
  {
    title: 'How do you want to use Verdikt?',
    subtitle: 'Pick all that apply',
    key: 'preferred_input_mode',
    options: [
      { label: 'Type both sides', value: 'type_both' },
      { label: 'Upload a conversation', value: 'upload' },
      { label: 'Talk live', value: 'talk_live' },
      { label: 'Not sure yet', value: 'not_sure' },
    ],
  },
] as const;

const ONBOARDING_FLOW_KEY = 'verdikt-onboarding-flow-done';

const OnboardingFlow = ({ onComplete }: OnboardingFlowProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [direction, setDirection] = useState(1);
  const { user } = useAuth();

  const stepKey = STEPS[currentStep].key;
  const currentSelections = answers[stepKey] || [];

  const toggleOption = (value: string) => {
    const current = answers[stepKey] || [];
    const updated = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setAnswers({ ...answers, [stepKey]: updated });
  };

  const handleContinue = async () => {
    if (currentSelections.length === 0) return;

    if (currentStep < STEPS.length - 1) {
      setDirection(1);
      setCurrentStep(currentStep + 1);
    } else {
      // Save and complete
      try {
        const deviceId = localStorage.getItem('verdikt-device-id') || crypto.randomUUID();
        localStorage.setItem('verdikt-device-id', deviceId);

        await (supabase.from as any)('user_onboarding_preferences').insert({
          user_id: user?.id || null,
          device_id: deviceId,
          primary_use_case: (answers.primary_use_case || []).join(','),
          desired_outcome: (answers.desired_outcome || []).join(','),
          preferred_input_mode: (answers.preferred_input_mode || []).join(','),
        });
      } catch {
        // Non-critical
      }

      localStorage.setItem(ONBOARDING_FLOW_KEY, 'true');
      onComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    localStorage.setItem(ONBOARDING_FLOW_KEY, 'true');
    onComplete();
  };

  const step = STEPS[currentStep];

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -60 : 60, opacity: 0 }),
  };

  return (
    <motion.div
      className="fixed inset-0 z-[99] flex flex-col px-6 py-8"
      style={{ background: 'linear-gradient(180deg, #FFF5E4 0%, #FFF0D9 50%, #FFE8CC 100%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between mb-4">
        {currentStep > 0 ? (
          <motion.button
            onClick={handleBack}
            className="p-2.5 -ml-2 rounded-2xl transition-colors"
            style={{ background: 'rgba(255,65,108,0.08)' }}
            whileTap={{ scale: 0.92 }}
          >
            <ArrowLeft className="w-5 h-5" style={{ color: '#FF416C' }} />
          </motion.button>
        ) : (
          <div className="w-10" />
        )}
        <motion.button
          onClick={handleSkip}
          className="text-sm font-semibold px-4 py-1.5 rounded-full transition-colors"
          style={{ color: '#CC8866', background: 'rgba(204,136,102,0.1)' }}
          whileTap={{ scale: 0.95 }}
        >
          Skip
        </motion.button>
      </div>

      {/* Progress dots */}
      <div className="flex items-center justify-center gap-2 mb-8">
        {STEPS.map((_, i) => (
          <motion.div
            key={i}
            className="rounded-full"
            animate={{
              width: i === currentStep ? 28 : 8,
              height: 8,
              background: i <= currentStep
                ? 'linear-gradient(135deg, #FF416C, #FF6B35)'
                : 'rgba(255,65,108,0.15)',
            }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
          />
        ))}
      </div>

      {/* Brand tag */}
      <motion.div
        className="flex items-center gap-1.5 mb-3"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <span
          className="text-xs font-extrabold tracking-wider uppercase px-3 py-1 rounded-full"
          style={{
            background: 'linear-gradient(135deg, rgba(255,65,108,0.12), rgba(255,107,53,0.12))',
            color: '#FF416C',
            letterSpacing: '0.1em',
          }}
        >
          {currentStep + 1} of {STEPS.length}
        </span>
      </motion.div>

      {/* Question */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={currentStep}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.28, ease: 'easeInOut' }}
          className="flex-1"
        >
          <h1
            className="text-[26px] font-extrabold leading-tight mb-2"
            style={{ fontFamily: 'Nunito, sans-serif', color: '#2C1810' }}
          >
            {step.title}
          </h1>

          <p
            className="text-sm font-medium mb-8"
            style={{ color: '#CC8866', fontFamily: 'Nunito, sans-serif' }}
          >
            {step.subtitle}
          </p>

          <div className="flex flex-wrap gap-3">
            {step.options.map((opt, idx) => {
              const isSelected = currentSelections.includes(opt.value);
              return (
                <motion.button
                  key={opt.value}
                  onClick={() => toggleOption(opt.value)}
                  className="relative px-5 py-3.5 rounded-2xl text-[15px] font-bold transition-all overflow-hidden"
                  style={{
                    fontFamily: 'Nunito, sans-serif',
                    background: isSelected
                      ? 'linear-gradient(135deg, #FF416C, #FF6B35)'
                      : 'rgba(255,255,255,0.85)',
                    color: isSelected ? 'white' : '#2C1810',
                    border: isSelected
                      ? '2px solid transparent'
                      : '2px solid rgba(255,65,108,0.12)',
                    boxShadow: isSelected
                      ? '0 6px 24px rgba(255,65,108,0.3), 0 2px 8px rgba(255,107,53,0.2)'
                      : '0 2px 8px rgba(0,0,0,0.04)',
                  }}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 + 0.1, duration: 0.3 }}
                  whileTap={{ scale: 0.95 }}
                  whileHover={{ scale: 1.03, boxShadow: '0 4px 16px rgba(255,65,108,0.15)' }}
                >
                  {opt.label}
                  {isSelected && (
                    <motion.div
                      className="absolute inset-0 rounded-2xl"
                      style={{
                        background: 'linear-gradient(135deg, rgba(255,255,255,0.15), transparent)',
                      }}
                      transition={{ duration: 0.3 }}
                    />
                  )}
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Continue button */}
      <AnimatePresence>
        {currentSelections.length > 0 && (
          <motion.button
            onClick={handleContinue}
            className="mt-6 w-full py-4 rounded-2xl text-[16px] font-extrabold flex items-center justify-center gap-2"
            style={{
              fontFamily: 'Nunito, sans-serif',
              background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
              color: 'white',
              boxShadow: '0 6px 24px rgba(255,65,108,0.3)',
            }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            whileTap={{ scale: 0.97 }}
          >
            {currentStep < STEPS.length - 1 ? 'Continue' : "Let's go"}
            <ArrowRight className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Bottom Verdikt branding */}
      <motion.p
        className="text-center text-xs font-bold mt-4 mb-2"
        style={{
          background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '0.08em',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        transition={{ delay: 0.4 }}
      >
        VERDIKT
      </motion.p>
    </motion.div>
  );
};

export { ONBOARDING_FLOW_KEY };
export default OnboardingFlow;
