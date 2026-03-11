import { Link } from 'react-router-dom';

const LegalFooter = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card/50 py-5 px-4">
      <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground font-body">
        <span>© {year} Verdikt. All rights reserved.</span>
        <div className="flex items-center gap-4">
          <Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
          <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
        </div>
      </div>
    </footer>
  );
};

export default LegalFooter;
