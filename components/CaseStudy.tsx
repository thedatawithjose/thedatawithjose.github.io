'use client';

import { m } from 'framer-motion';
import Link from 'next/link';
import Header from './Header';
import Footer from './Footer';
import { getProject } from '../lib/projects';

const highlightColors = ['text-[#00E5A0]', 'text-[#42A5F5]', 'text-[#8B5CF6]'];

function Section({
  icon,
  iconColor,
  title,
  delay,
  children,
}: {
  icon: string;
  iconColor: string;
  title: string;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <m.section
      className="mb-12"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
    >
      <h2 className="text-3xl font-bold mb-4 flex items-center">
        <i className={`fas ${icon} ${iconColor} mr-3`}></i>
        {title}
      </h2>
      <div className="bg-[#0D1B30] border border-[#1E2D45] p-6 rounded-lg shadow-lg">{children}</div>
    </m.section>
  );
}

export default function CaseStudy({ slug }: { slug: string }) {
  const project = getProject(slug);
  const study = project.caseStudy;

  return (
    <div className="min-h-screen bg-[#050B14] text-[#E6EDF3]">
      <Header />
      <main id="main-content" tabIndex={-1}>
        {/* Hero Section */}
        <m.div
          className="page-heading header-text bg-gradient-to-r from-[#0D1B30] via-[#0A1526] to-[#071020] text-white py-32 border-b border-[#1E2D45]"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="container mx-auto px-4">
            <div className="text-center">
              <m.div
                className="mb-4"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                <Link href="/portfolio/" className="text-white/80 hover:text-white transition-colors">
                  <i className="fas fa-arrow-left mr-2"></i>
                  Back to Portfolio
                </Link>
              </m.div>
              <m.h1
                className="text-4xl md:text-5xl font-bold mb-4"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                {project.title}
              </m.h1>
              <span className="text-xl">{study.subtitle}</span>
            </div>
          </div>
        </m.div>

        {/* Project Content */}
        <div className="project-content py-16">
          <div className="container mx-auto px-4 max-w-4xl">
            {/* Highlights */}
            <m.div
              className="metrics-section mb-12 grid md:grid-cols-3 gap-6"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              {study.highlights.map((item, index) => (
                <div
                  key={item.label}
                  className="metric-card bg-[#0A1526] border border-[#1E2D45] p-6 rounded-lg text-center"
                >
                  <div className={`text-3xl font-bold ${highlightColors[index % 3]} mb-2 font-mono`}>
                    {item.value}
                  </div>
                  <div className="text-sm text-gray-400">{item.label}</div>
                </div>
              ))}
            </m.div>

            <Section icon="fa-bullseye" iconColor="text-green-500" title="Objective" delay={0}>
              <p className="text-lg leading-relaxed">{study.objective}</p>
            </Section>

            <Section icon="fa-cogs" iconColor="text-blue-500" title="How It Works" delay={0.1}>
              <p className="text-lg leading-relaxed mb-4">{study.methodIntro}</p>
              <ul className="space-y-3 text-lg">
                {study.method.map((step) => (
                  <li key={step} className="flex items-start">
                    <i className="fas fa-check-circle text-green-500 mr-3 mt-1"></i>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </Section>

            <Section icon="fa-chart-line" iconColor="text-purple-500" title="Results" delay={0.2}>
              <p className="text-lg leading-relaxed mb-4">{study.results}</p>
              <div className="bg-[#00E5A0]/10 p-4 rounded-lg border-l-4 border-[#00E5A0]">
                <p className="text-lg font-semibold text-[#00E5A0]">
                  <i className="fas fa-info-circle mr-2"></i>
                  {study.resultNote}
                </p>
              </div>
            </Section>

            <Section icon="fa-exclamation-triangle" iconColor="text-orange-500" title="Limitations" delay={0.3}>
              <ul className="space-y-3 text-lg">
                {study.limitations.map((item) => (
                  <li key={item} className="flex items-start">
                    <i className="fas fa-chevron-right text-orange-500 mr-3 mt-1"></i>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Section>

            <Section icon="fa-code" iconColor="text-blue-500" title="Technologies Used" delay={0.4}>
              <div className="flex flex-wrap gap-3">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="px-4 py-2 bg-white/5 border border-[#1E2D45] text-gray-300 rounded-full font-medium text-sm"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </Section>

            {/* CTA Buttons */}
            <m.div
              className="flex flex-col sm:flex-row gap-4 justify-center"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#0A1526] border border-[#1E2D45] text-white px-8 py-4 rounded-lg font-semibold hover:bg-[#1E2D45] transition-colors flex items-center justify-center"
              >
                <i className="fab fa-github text-2xl mr-3"></i>
                View on GitHub
              </a>
              <Link
                href="/portfolio/"
                className="bg-[#00E5A0] text-[#050B14] px-8 py-4 rounded-lg font-bold hover:bg-[#00FFB3] transition-colors flex items-center justify-center"
              >
                <i className="fas fa-arrow-left mr-2"></i>
                Back to Portfolio
              </Link>
            </m.div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
