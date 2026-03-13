import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface OnboardingFlowProps {
  onComplete: () => void;
}

const STEPS = [
  {
    title: "You'd use Verdikt mostly for…",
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
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [direction, setDirection] = useState(1);
  const { user } = useAuth();

  const handleSelect = async (value: string) => {
    const stepKey = STEPS[currentStep].key;
    const newAnswers = { ...answers, [stepKey]: value };
    setAnswers(newAnswers);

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
          primary_use_case: newAnswers.primary_use_case,
          desired_outcome: newAnswers.desired_outcome,
          preferred_input_mode: newAnswers.preferred_input_mode,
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
    enter: (d: number) => ({ x: d > 0 ? 80 : -80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -80 : 80, opacity: 0 }),
  };

  return (
    <motion.div
      className="fixed inset-0 z-[99] flex flex-col px-6 py-10"
      style={{ background: '#FFF5E4' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between mb-2">
        {currentStep > 0 ? (
          <button onClick={handleBack} className="p-2 -ml-2 rounded-xl hover:bg-black/5 transition-colors">
            <ArrowLeft className="w-5 h-5" style={{ color: '#1A1A1A' }} />
          </button>
        ) : (
          <div className="w-9" />
        )}
        <button
          onClick={handleSkip}
          className="text-sm font-medium px-3 py-1 rounded-full transition-colors"
          style={{ color: '#999' }}
        >
          Skip
        </button>
      </div>

      {/* Progress */}
      <div className="flex gap-2 mb-10">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className="flex-1 h-1 rounded-full transition-all duration-500"
            style={{
              background: i <= currentStep
                ? 'linear-gradient(135deg, #FF416C, #FF6B35)'
                : 'rgba(0,0,0,0.08)',
            }}
          />
        ))}
      </div>

      {/* Header */}
      <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: '#999' }}>
        {currentStep + 1} of {STEPS.length}
      </p>
      <h2
        className="text-sm font-medium mb-8"
        style={{ color: '#BBB', fontFamily: 'Nunito, sans-serif' }}
      >
        Before we start, a few quick things
      </h2>

      {/* Question */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={currentStep}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.25, ease: 'easeInOut' }}
          className="flex-1"
        >
          <h1
            className="text-2xl font-bold mb-8"
            style={{ color: '#1A1A1A', fontFamily: 'Nunito, sans-serif' }}
          >
            {step.title}
          </h1>

          <div className="flex flex-wrap gap-2.5">
            {step.options.map((opt) => {
              const isSelected = answers[step.key] === opt.value;
              return (
                <motion.button
                  key={opt.value}
                  onClick={() => handleSelect(opt.value)}
                  className="px-5 py-3 rounded-full text-[15px] font-semibold transition-all border-2"
                  style={{
                    fontFamily: 'Nunito, sans-serif',
                    background: isSelected
                      ? 'linear-gradient(135deg, #FF416C, #FF6B35)'
                      : 'white',
                    color: isSelected ? 'white' : '#1A1A1A',
                    borderColor: isSelected ? 'transparent' : 'rgba(0,0,0,0.08)',
                    boxShadow: isSelected
                      ? '0 4px 16px rgba(255,65,108,0.25)'
                      : '0 1px 4px rgba(0,0,0,0.04)',
                  }}
                  whileTap={{ scale: 0.96 }}
                  whileHover={{ scale: 1.02 }}
                >
                  {opt.label}
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
};

export { ONBOARDING_FLOW_KEY };
export default OnboardingFlow;
