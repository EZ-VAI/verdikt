import { useState, useEffect } from 'react';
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

const STATUS_MESSAGES = [
  'Listening to your vibe…',
  'Tuning your Verdikt…',
  'Almost ready…',
];

const PersonalizingScreen = ({ onDone }: { onDone: () => void }) => {
  const [messageIndex, setMessageIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Progress animation
    const progressInterval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) return 100;
        return p + 1.5;
      });
    }, 25);

    // Cycle status messages
    const msgTimer1 = setTimeout(() => setMessageIndex(1), 900);
    const msgTimer2 = setTimeout(() => setMessageIndex(2), 1800);

    // Complete after ~2.5s
    const doneTimer = setTimeout(() => onDone(), 2600);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(msgTimer1);
      clearTimeout(msgTimer2);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[99] flex flex-col items-center justify-center px-8"
      style={{ background: 'linear-gradient(180deg, #FFF5E4 0%, #FFF0D9 50%, #FFE8CC 100%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.4 }}
    >
      {/* Pulsing glow */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 200,
          height: 200,
          background: 'radial-gradient(circle, rgba(255,65,108,0.12) 0%, rgba(255,107,53,0.06) 50%, transparent 70%)',
        }}
        animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Branded dots animation */}
      <div className="flex items-center gap-2 mb-8">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="rounded-full"
            style={{ width: 10, height: 10 }}
            animate={{
              background: [
                'linear-gradient(135deg, #FF416C, #FF6B35)',
                'linear-gradient(135deg, #FF6B35, #FF416C)',
                'linear-gradient(135deg, #FF416C, #FF6B35)',
              ],
              scale: [1, 1.4, 1],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: i * 0.2,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Status message */}
      <AnimatePresence mode="wait">
        <motion.p
          key={messageIndex}
          className="text-lg font-extrabold text-center mb-6"
          style={{ fontFamily: 'Nunito, sans-serif', color: '#2C1810' }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3 }}
        >
          {STATUS_MESSAGES[messageIndex]}
        </motion.p>
      </AnimatePresence>

      {/* Progress bar */}
      <div className="w-48 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,65,108,0.1)' }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #FF416C, #FF6B35)' }}
          animate={{ width: `${Math.min(progress, 100)}%` }}
          transition={{ duration: 0.05, ease: 'linear' }}
        />
      </div>

      {/* Bottom branding */}
      <motion.p
        className="absolute bottom-8 text-xs font-bold"
        style={{
          background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '0.08em',
        }}
        animate={{ opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        VERDIKT
      </motion.p>
    </motion.div>
  );
};

const OnboardingFlow = ({ onComplete }: OnboardingFlowProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [direction, setDirection] = useState(1);
  const [showPersonalizing, setShowPersonalizing] = useState(false);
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
      // Save data first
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
      // Show personalizing screen instead of completing immediately
      setShowPersonalizing(true);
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
    <AnimatePresence mode="wait">
      {showPersonalizing ? (
        <PersonalizingScreen key="personalizing" onDone={onComplete} />
      ) : (
        <motion.div
          key="questions"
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
      )}
    </AnimatePresence>
  );
};

export { ONBOARDING_FLOW_KEY };
export default OnboardingFlow;
