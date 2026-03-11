import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { safeGoBack } from '@/lib/navigation';
import SEO from '@/components/SEO';
import LegalFooter from '@/components/LegalFooter';

const Privacy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEO title="Privacy Policy – Verdikt" description="Learn how Verdikt handles your data. We keep it simple and honest." path="/privacy" />
      <div className="max-w-2xl mx-auto px-5 pt-6 pb-16">
        <button onClick={() => safeGoBack(navigate)} className="p-2 rounded-xl bg-card border border-border mb-6" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>

        <h1 className="font-display text-2xl font-extrabold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-xs text-muted-foreground font-body mb-8">Last updated: March 2026</p>

        <div className="space-y-6 text-sm text-foreground/90 font-body leading-relaxed">
          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">1. What We Collect</h2>
            <p className="mb-2"><strong>Information you provide:</strong> When you use Verdikt, you may submit stories, names, and other content as part of the verdict process. If you create an account, we collect your email address and display name.</p>
            <p><strong>Technical data:</strong> We may collect basic technical information such as device type, browser, and general usage patterns to help us improve the Service. We do not sell this data.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">2. How We Use Your Information</h2>
            <p>We use the information you provide to deliver the Service — generating verdicts, tracking your case history, and providing insights. Technical data may be used to improve performance, fix bugs, and understand how the app is used.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">3. AI Processing</h2>
            <p>Stories and content you submit are processed by AI models to generate verdicts and insights. This content is sent to third-party AI providers for processing. We do not use your stories to train AI models.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">4. Sharing</h2>
            <p>We do not sell your personal information. We may share data with service providers (such as hosting and AI providers) that help us run the Service. These providers are bound by their own privacy obligations.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">5. Data Retention</h2>
            <p>We retain your case data and account information for as long as your account is active or as needed to provide the Service. You may request deletion of your data by contacting us.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">6. Security</h2>
            <p>We take reasonable measures to protect your information. However, no system is perfectly secure. We encourage you to use the Service responsibly and avoid sharing sensitive personal information in your stories.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">7. Your Choices</h2>
            <p>You can use Verdikt without creating an account for basic features. If you have an account, you can request data deletion by reaching out to us. You may also stop using the Service at any time.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">8. Children's Privacy</h2>
            <p>Verdikt is not intended for use by anyone under the age of 13. We do not knowingly collect information from children. If you believe a child has provided us with personal information, please contact us so we can take appropriate action.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">9. Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We'll make reasonable efforts to communicate significant changes. Continued use of the Service after changes constitutes acceptance of the updated policy.</p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-foreground mb-2">10. Contact</h2>
            <p>Questions about your privacy? Reach us at <a href="mailto:hello@getverdikt.app" className="text-primary underline">hello@getverdikt.app</a>.</p>
          </section>
        </div>
      </div>
      <LegalFooter />
    </div>
  );
};

export default Privacy;
