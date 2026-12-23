import React from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { usePageSEO } from '@/hooks/usePageSEO';

const About = () => {
  usePageSEO({
    title: 'About MiyTube — Independent Video & Digital Ecosystem',
    description: 'MiyTube is an independent video platform built by Mark Hayes, connecting curated archives, AI experiences, games, shopping, CarVehicleInfo and Booksem.',
    path: '/about',
  });

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <p className="text-sm text-muted-foreground mb-2">MiyTube / About</p>
        <h1 className="text-3xl font-bold mb-6 border-b pb-4">About MiyTube</h1>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-3">What MiyTube Is</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              MiyTube is an independent video platform and growing digital ecosystem founded and built by Mark Hayes. It brings curated video archives together with practical tools, AI-powered experiences, games, shopping and creator monetization.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Rather than trying to be another YouTube, MiyTube is being built as a connected network: someone can arrive for one video or useful answer and naturally discover other experiences across the ecosystem.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">One Connected Ecosystem</h2>
            <div className="space-y-4">
              <div className="bg-card p-5 rounded-lg border">
                <h3 className="font-semibold mb-2">Discovery Network</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Curated MiyTube collections, Sports Begins End, Music Legends, automotive guidance from CarVehicleInfo, and books and audiobooks through Booksem give people distinct ways to discover the wider network.
                </p>
              </div>
              <div className="bg-card p-5 rounded-lg border">
                <h3 className="font-semibold mb-2">Experience Network</h3>
                <p className="text-muted-foreground leading-relaxed">
                  The Room, I Be Thinking, the Gaming Room, MiyTube Mall, Avatar Studio, blogs and community discussions turn a visit into an opportunity to watch, learn, create, play and participate.
                </p>
              </div>
              <div className="bg-card p-5 rounded-lg border">
                <h3 className="font-semibold mb-2">Platform Infrastructure</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Shared account and coin systems, media delivery, advertising and payment infrastructure support connected experiences without rebuilding the same foundation for every property.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">Built by One Founder</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              I’m Mark Hayes, the founder of MiyTube. This is a one-person, independently built effort. I design, develop, maintain and improve the platform while working to earn the trust of viewers, creators, partners and advertisers.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              The long-term goal is to build a useful, credible alternative to isolated video sites by connecting content, practical tools and communities in one ecosystem. That work is still in progress, and I’m committed to improving it honestly and consistently.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">What Guides the Work</h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li><span className="font-medium text-foreground">Useful discovery:</span> help people find specific videos, answers and experiences without unnecessary clutter.</li>
              <li><span className="font-medium text-foreground">Independent building:</span> grow through consistent execution rather than inflated claims.</li>
              <li><span className="font-medium text-foreground">Creator opportunity:</span> develop practical ways for creators and the platform to earn from real engagement.</li>
              <li><span className="font-medium text-foreground">Connected value:</span> make each property more useful because it belongs to a wider network.</li>
            </ul>
          </section>

          <section className="bg-card p-5 rounded-lg border">
            <h2 className="text-xl font-semibold">Mark Hayes</h2>
            <p className="text-sm text-muted-foreground mt-1">Founder of MiyTube</p>
            <Link to="/about-mark-hayes" className="text-sm text-primary hover:underline mt-3 inline-block">
              Read the founder’s story
            </Link>
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default About;
