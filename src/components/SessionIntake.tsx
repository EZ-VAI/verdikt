import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

interface SessionIntakeProps {
  onComplete: (data: { relationshipType: string; sessionGoal: string }) => void;
  onBack: () => void;
}

const INTAKE_STEPS = [
  {
    title: "What's the relationship?",
    subtitle: 'This helps Verdikt understand the vibe',
    key: 'relationshipType',
    options: [
      { label: 'Romantic partner', value: 'romantic', icon: '💗' },
      { label: 'Ex / situationship', value: 'ex_situationship', icon: '💔' },
      { label: 'Friends', value: 'friends', icon: '🤝' },
      { label: 'Roommates', value: 'roommates', icon: '🏠' },
      { label: 'Family', value: 'family', icon: '👨‍👩‍👧' },
      { label: 'Coworkers', value: 'coworkers', icon: '💼' },
      { label: 'Other', value: 'other', icon: '🌀' },
    ],
  },
  {
    title: 'What do you want from Verdikt this time?',
    subtitle: 'Pick your priority for this session',
    key: 'sessionGoal',
    options: [
      { label: "Who's more right", value: 'whos_right', icon: '⚡' },
      { label: 'Understand both sides', value: 'understand', icon: '🔍' },
      { label: 'Calm things down', value: 'calm_down', icon: '🕊️' },
      { label: 'What to say next', value: 'what_to_say', icon: '💬' },
      { label: 'Decide if this is worth fixing', value: 'worth_fixing', icon: '🎯' },
    ],
  },
] as const;

const SessionIntake = ({ onComplete, onBack }: SessionIntakeProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [direction, setDirection] = useState(1);

  const handleSelect = (value: string) => {
    const stepKey = INTAKE_STEPS[currentStep].key;
    const newAnswers = { ...answers, [stepKey]: value };
    setAnswers(newAnswers);

    if (currentStep < INTAKE_STEPS.length - 1) {
      setDirection(1);
      setCurrentStep(currentStep + 1);
    } else {
      onComplete({
        relationshipType: newAnswers.relationshipType,
        sessionGoal: newAnswers.sessionGoal,
      });
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(currentStep - 1);
    } else {
      onBack();
    }
  };

  const step = INTAKE_STEPS[currentStep];

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -60 : 60, opacity: 0 }),
  };

  return (
    <div
      className="min-h-screen flex flex-col px-6 py-8"
      style={{ background: 'linear-gradient(180deg, hsl(var(--background)) 0%, #FFF0D9 100%)' }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between mb-4">
        <motion.button
          onClick={handleBack}
          className="p-2.5 -ml-2 rounded-2xl transition-colors"
          style={{ background: 'rgba(255,65,108,0.08)' }}
          whileTap={{ scale: 0.92 }}
        >
          <ArrowLeft className="w-5 h-5" style={{ color: '#FF416C' }} />
        </motion.button>
        <div className="w-10" />
      </div>

      {/* Progress dots */}
      <div className="flex items-center justify-center gap-2 mb-8">
        {INTAKE_STEPS.map((_, i) => (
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

      {/* Step tag */}
      <motion.span
        className="text-xs font-extrabold tracking-wider uppercase px-3 py-1 rounded-full self-start mb-3"
        style={{
          background: 'linear-gradient(135deg, rgba(255,65,108,0.12), rgba(255,107,53,0.12))',
          color: '#FF416C',
          letterSpacing: '0.1em',
        }}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {currentStep + 1} of {INTAKE_STEPS.length}
      </motion.span>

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
              const isSelected = answers[step.key] === opt.value;
              return (
                <motion.button
                  key={opt.value}
                  onClick={() => handleSelect(opt.value)}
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
                  <span className="mr-1.5">{opt.icon}</span>
                  {opt.label}
                  {isSelected && (
                    <motion.div
                      className="absolute inset-0 rounded-2xl"
                      style={{
                        background: 'linear-gradient(135deg, rgba(255,255,255,0.15), transparent)',
                      }}
                      layoutId="intake-selected-glow"
                      transition={{ duration: 0.3 }}
                    />
                  )}
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default SessionIntake;
