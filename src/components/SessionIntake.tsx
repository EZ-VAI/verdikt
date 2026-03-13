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
    key: 'relationshipType',
    options: [
      { label: 'Romantic partner', value: 'romantic' },
      { label: 'Ex / situationship', value: 'ex_situationship' },
      { label: 'Friends', value: 'friends' },
      { label: 'Roommates', value: 'roommates' },
      { label: 'Family', value: 'family' },
      { label: 'Coworkers', value: 'coworkers' },
      { label: 'Other', value: 'other' },
    ],
  },
  {
    title: 'What do you want from Verdikt this time?',
    key: 'sessionGoal',
    options: [
      { label: "Who's more right", value: 'whos_right' },
      { label: 'Understand both sides', value: 'understand' },
      { label: 'Calm things down', value: 'calm_down' },
      { label: 'What to say next', value: 'what_to_say' },
      { label: 'Decide if this is worth fixing', value: 'worth_fixing' },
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
    enter: (d: number) => ({ x: d > 0 ? 80 : -80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -80 : 80, opacity: 0 }),
  };

  return (
    <div className="min-h-screen flex flex-col px-6 py-10 bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-2">
        <button onClick={handleBack} className="p-2 -ml-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="w-9" />
      </div>

      {/* Progress */}
      <div className="flex gap-2 mb-10">
        {INTAKE_STEPS.map((_, i) => (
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
      <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-muted-foreground">
        {currentStep + 1} of {INTAKE_STEPS.length}
      </p>
      <h2 className="text-sm font-medium mb-8 text-muted-foreground/70" style={{ fontFamily: 'Nunito, sans-serif' }}>
        A couple quick things before you start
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
            className="text-2xl font-bold mb-8 text-foreground"
            style={{ fontFamily: 'Nunito, sans-serif' }}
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
                      : 'hsl(var(--card))',
                    color: isSelected ? 'white' : 'hsl(var(--foreground))',
                    borderColor: isSelected ? 'transparent' : 'hsl(var(--border))',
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
    </div>
  );
};

export default SessionIntake;
