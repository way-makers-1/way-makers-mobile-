import { ShieldAlert, Users, Target, ScrollText, ArrowLeft, Ban } from "lucide-react";
import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-surface-base text-ink font-sans selection:bg-brand/20">
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 inset-x-0 h-16 z-50 bg-surface/80 backdrop-blur-md border-b border-surface-border flex items-center px-6">
        <Link 
          href="/signup" 
          className="flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-ink transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Signup
        </Link>
      </nav>

      {/* Main Content Area */}
      <main className="pt-24 pb-20 px-6 max-w-4xl mx-auto">
        <header className="mb-12">
          <div className="w-16 h-16 bg-brand/10 rounded-2xl flex items-center justify-center mb-6">
            <ScrollText className="w-8 h-8 text-brand" />
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-ink mb-4">
            Platform Rules &amp; Culture
          </h1>
          <p className="text-lg text-ink-muted leading-relaxed max-w-2xl">
            Way Makers is not just another learning platform. It is an execution-driven community. 
            Before joining, you must understand our culture, your commitments, and the strict rules we enforce.
          </p>
        </header>

        <div className="space-y-8">
          
          {/* Section 1: Purpose */}
          <section className="bg-surface border border-surface-border rounded-2xl p-6 md:p-8 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-3 mb-4">
              <Target className="w-6 h-6 text-blue-500" />
              <h2 className="text-2xl font-bold">1. The Purpose of Way Makers</h2>
            </div>
            <p className="text-ink-muted leading-relaxed mb-4">
              We are an execution and accountability Operating System. The primary goal of this platform is not passive learning, but active creation, application, and mastery. 
              We measure success by what you build and the value you add, not just by the hours of videos you watch.
            </p>
            <ul className="list-disc list-inside text-ink-muted space-y-2 ml-2">
              <li>Focus on delivering results.</li>
              <li>Learning is always paired with execution.</li>
              <li>Every concept mastered must be proven through final comprehensive reports.</li>
            </ul>
          </section>

          {/* Section 2: Commitment */}
          <section className="bg-surface border border-surface-border rounded-2xl p-6 md:p-8 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-3 mb-4">
              <Users className="w-6 h-6 text-green-500" />
              <h2 className="text-2xl font-bold">2. Commitment &amp; Dedication</h2>
            </div>
            <p className="text-ink-muted leading-relaxed mb-4">
              Joining Way Makers means committing your time and energy. We expect serious dedication to personal and professional growth.
            </p>
            <ul className="list-disc list-inside text-ink-muted space-y-2 ml-2">
              <li><strong>Time Management:</strong> You are expected to respect deadlines. A missed deadline without a prior valid excuse reflects poorly on your commitment.</li>
              <li><strong>Course Reports:</strong> Courses are not considered "completed" until a comprehensive report is submitted, evaluated by AI, and approved by the administration.</li>
              <li><strong>Active Participation:</strong> Be present, be engaged, and contribute to your team&apos;s momentum.</li>
            </ul>
          </section>

          {/* Section 3: Team Goals */}
          <section className="bg-surface border border-surface-border rounded-2xl p-6 md:p-8 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-3 mb-4">
              <ShieldAlert className="w-6 h-6 text-purple-500" />
              <h2 className="text-2xl font-bold">3. Team Goals (One Team)</h2>
            </div>
            <p className="text-ink-muted leading-relaxed mb-4">
              We operate under the philosophy that we rise together. The platform supports multiple teams, but our overarching culture is one of mutual support.
            </p>
            <ul className="list-disc list-inside text-ink-muted space-y-2 ml-2">
              <li>Help others when they are stuck.</li>
              <li>Share knowledge and resources freely within the community.</li>
              <li>Constructive feedback is a gift; give it respectfully and receive it gracefully.</li>
            </ul>
          </section>

          {/* Section 4: Strict Prohibitions */}
          <section className="bg-surface border border-red-500/30 rounded-2xl p-6 md:p-8 relative overflow-hidden group">
            <div className="absolute inset-0 bg-red-500/5 transition-colors duration-300 group-hover:bg-red-500/10" />
            <div className="relative">
              <div className="flex items-center gap-3 mb-4">
                <Ban className="w-6 h-6 text-red-500" />
                <h2 className="text-2xl font-bold text-red-600 dark:text-red-400">4. Strict Rules &amp; Prohibitions</h2>
              </div>
              <p className="text-ink-muted leading-relaxed mb-4">
                Violating these rules may result in immediate account suspension or permanent bans. We maintain a professional environment with zero tolerance for the following:
              </p>
              <ul className="list-disc list-inside text-ink-muted space-y-3 ml-2 font-medium">
                <li><span className="text-ink">Disrespect:</span> Harassment, bullying, or disrespectful behavior towards administration or any team member is strictly forbidden.</li>
                <li><span className="text-ink">Plagiarism &amp; Fake Reports:</span> Submitting AI-generated reports without actual understanding, or copying others&apos; work, will result in course failure and possible account review.</li>
                <li><span className="text-ink">Account Sharing:</span> Sharing your login credentials or attempting to distribute exclusive platform content to non-members.</li>
                <li><span className="text-ink">Inactivity:</span> Repeatedly failing to meet deadlines or abandoning the platform without notice.</li>
              </ul>
            </div>
          </section>

        </div>

        <div className="mt-12 text-center">
          <Link 
            href="/signup" 
            className="inline-flex items-center justify-center px-8 py-3 rounded-lg font-bold text-white bg-brand hover:bg-brand-light transition-all shadow-lg hover:shadow-brand/25"
          >
            I Understand, Return to Signup
          </Link>
        </div>
      </main>
    </div>
  );
}
