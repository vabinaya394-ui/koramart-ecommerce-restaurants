import { X } from 'lucide-react';

interface SubmissionGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function SubmissionGuideModal({ open, onClose }: SubmissionGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Django MySQL & Vercel Deployment Guide"
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#111827] rounded-2xl border border-[#e3e7ee] dark:border-[#1e293b] shadow-2xl max-h-[85vh] overflow-y-auto p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#e3e7ee] dark:border-[#1e293b]">
          <div>
            <h2 className="text-xl font-bold text-[#172337] dark:text-[#f1f5f9]">
              Django + MySQL Submission &amp; Vercel Guide
            </h2>
            <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-1">
              Ready-to-submit backend files are included in{' '}
              <span className="font-mono text-[#172337] dark:text-[#f1f5f9]">
                django_mysql_backend/
              </span>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="w-9 h-9 rounded-full hover:bg-[#f1f3f6] dark:hover:bg-[#1e293b] flex items-center justify-center text-[#172337] dark:text-[#f1f5f9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm text-[#475569] dark:text-[#cbd5e1] leading-relaxed">
          <div>
            <h3 className="font-bold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
              1. Live preview vs. submission stack
            </h3>
            <p>
              This live preview runs <strong>React + Express + Cloud SQL (PostgreSQL)</strong>.
              For your exact project brief, the matching <strong>Django + MySQL</strong> REST
              API (models, serializers, views, admin registration, SQL schema, and setup README)
              is included inside{' '}
              <code className="font-mono text-xs bg-[#f1f3f6] dark:bg-[#0b1120] px-1.5 py-0.5 rounded">
                django_mysql_backend/
              </code>
              .
            </p>
          </div>

          <div>
            <h3 className="font-bold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
              2. Running the Django + MySQL backend locally
            </h3>
            <pre className="p-4 rounded-xl bg-[#0c1b3a] text-[#f1f5f9] text-xs font-mono overflow-x-auto leading-relaxed">
{`cd django_mysql_backend
pip install -r requirements.txt
# Import schema.sql into MySQL (database: koramart_db)
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver`}
            </pre>
          </div>

          <div>
            <h3 className="font-bold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
              3. Deploying frontend to Vercel
            </h3>
            <p className="mb-2">
              A{' '}
              <code className="font-mono text-xs bg-[#f1f3f6] dark:bg-[#0b1120] px-1.5 py-0.5 rounded">
                vercel.json
              </code>{' '}
              configuration is included at the repository root. Push the code to GitHub, import
              it on Vercel, host the backend separately (Render or Railway with Aiven/Railway
              MySQL), and connect it via API URL.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
