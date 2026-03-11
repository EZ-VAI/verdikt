import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { safeGoBack } from '@/lib/navigation';
import SEO from '@/components/SEO';
import LegalFooter from '@/components/LegalFooter';

const Terms = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEO title="Terms of Service – Verdikt" description="Verdikt terms of service. Read about how you can use Verdikt responsibly." path="/terms" />
      <div className="max-w-2xl mx-auto px-5 pt-6 pb-16">
        <button onClick={() => safeGoBack(navigate)} className="p-2 rounded-xl bg-card border border-border mb-6" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>

        <h1 className="font-display text-2xl font-extrabold text-foreground mb-2">Terms of Service</h1>
        <p className="text-xs text-muted-foreground font-body mb-8">Last updated: March 2026</p>

        <div className="space-y-6 text-sm text-foreground/90 font-body leading-relaxed">
          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">1. Acceptance of Terms</h2>
            <p>By accessing or using Verdikt ("the Service"), you agree to be bound by these Terms of Service. If you do not agree, please do not use the Service.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">2. Description of Service</h2>
            <p>Verdikt is a relationship reflection tool that uses AI to help couples explore disagreements, understand different perspectives, and find common ground. The Service generates verdicts, insights, and suggestions based on user-submitted stories.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">3. Important Disclaimer</h2>
            <p>Verdikt is for <strong>informational, entertainment, and relationship reflection purposes only</strong>. It is <strong>not</strong> legal, medical, therapeutic, or mental health advice. Verdikt verdicts are AI-generated opinions and should not be treated as professional guidance. If you are experiencing serious relationship difficulties, please consult a qualified professional.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">4. User Responsibilities</h2>
            <p>You agree to use the Service honestly and respectfully. You are responsible for the content you submit. Do not submit content that is abusive, threatening, harassing, or that violates any laws. Both partners should participate voluntarily.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">5. No Guarantee of Accuracy</h2>
            <p>AI-generated verdicts and insights are not guaranteed to be accurate, fair, or complete. The Service makes its best effort to be balanced, but outcomes should be taken lightly and used as conversation starters — not final answers.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">6. Acceptable Use</h2>
            <p>You may not use Verdikt to harass, manipulate, or harm others. You may not attempt to exploit, reverse-engineer, or interfere with the Service. We reserve the right to suspend accounts that violate these guidelines.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">7. Intellectual Property</h2>
            <p>All branding, design, and AI models powering Verdikt are owned by Verdikt. Content you submit remains yours, but you grant us a limited license to process it in order to deliver the Service. We do not claim ownership of your stories.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">8. Termination</h2>
            <p>We may suspend or terminate your access to the Service at any time if we believe you have violated these terms. You may also stop using the Service at any time.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">9. Disclaimer of Warranties</h2>
            <p>The Service is provided "as is" and "as available" without warranties of any kind, either express or implied. We do not warrant that the Service will be uninterrupted, error-free, or meet your expectations.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">10. Limitation of Liability</h2>
            <p>To the fullest extent permitted by law, Verdikt and its creators shall not be liable for any indirect, incidental, or consequential damages arising from your use of the Service.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">11. Changes to These Terms</h2>
            <p>We may update these terms from time to time. Continued use of the Service after changes constitutes acceptance of the updated terms. We'll make reasonable efforts to communicate significant changes.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">12. Contact</h2>
            <p>If you have questions about these terms, you can reach us at <a href="mailto:hello@getverdikt.app" className="text-primary underline">hello@getverdikt.app</a>.</p>
          </section>
        </div>
      </div>
      <LegalFooter />
    </div>
  );
};

export default Terms;
