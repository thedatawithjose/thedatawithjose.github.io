'use client';

import { m } from 'framer-motion';
import Header from '../../components/Header';
import Footer from '../../components/Footer';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Header />
      <main id="main-content" tabIndex={-1}>
      
      <div className="py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <m.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl font-bold mb-8 text-center">Privacy Policy</h1>
            <p className="text-gray-600 text-center mb-12">
              Last updated: November 27, 2026
            </p>

            <div className="prose prose-lg max-w-none">
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Information We Collect</h2>
                <p className="mb-4">
                  We collect information you provide directly to us, such as when you contact us 
                  through our contact form or email. This may include your name, email address, 
                  and any message you send.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">How We Use Your Information</h2>
                <ul className="list-disc pl-6 mb-4">
                  <li>To respond to your inquiries and provide customer support</li>
                  <li>To improve our website and services</li>
                  <li>To analyze website usage and performance</li>
                  <li>To comply with legal obligations</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Cookies and Tracking</h2>
                <p className="mb-4">
                  We use cookies and similar tracking technologies to enhance your browsing experience:
                </p>
                <ul className="list-disc pl-6 mb-4">
                  <li><strong>Necessary Cookies:</strong> Essential for website functionality</li>
                  <li><strong>Analytics Cookies:</strong> Help us understand website usage (Google Analytics)</li>
                  <li><strong>Marketing preferences:</strong> No advertising or remarketing integration is enabled by this website.</li>
                </ul>
                <p className="mb-4">
                  You can manage your cookie preferences using our cookie settings tool.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">External service providers</h2>
                <p className="mb-4">Contact messages are submitted to FormSubmit for forwarding by email. Your browser connects to Calendly when you select a booking link, which opens the calendar in a new tab. Calendly processes any booking information you submit under its own privacy policy. GitHub Pages hosts the website. Google Analytics is configured to load only after analytics consent, if a measurement ID has been configured. External images and other hosted resources may receive ordinary browser request information.</p>
              </section>
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Data Security</h2>
                <p className="mb-4">
                  We implement appropriate security measures to protect your personal information 
                  against unauthorized access, alteration, disclosure, or destruction.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Your Rights</h2>
                <p className="mb-4">
                  You have the right to:
                </p>
                <ul className="list-disc pl-6 mb-4">
                  <li>Access your personal data</li>
                  <li>Correct inaccurate data</li>
                  <li>Request deletion of your data</li>
                  <li>Object to processing of your data</li>
                  <li>Withdraw consent at any time</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Contact Information</h2>
                <p className="mb-4">
                  If you have any questions about this Privacy Policy, please contact us at:
                </p>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p><strong>Email:</strong> datawithjose@outlook.com</p>
                  <p><strong>Website:</strong> ajtradingsystems.com</p>
                </div>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Changes to This Policy</h2>
                <p className="mb-4">
                  We may update this Privacy Policy from time to time. We will notify you of any 
                  changes by posting the new Privacy Policy on this page and updating the &quot;Last updated&quot; date.
                </p>
              </section>
            </div>
          </m.div>
        </div>
      </div>
      
      </main>
      <Footer />
    </div>
  );
}
