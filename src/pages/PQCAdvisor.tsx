import React, { useEffect, useState } from 'react';
import { PQCRecommendation, MigrationCategory } from '@/types';
import { getRecommendations, getMigrationCategories } from '@/services/api';
import ReadinessScore from '@/components/advisor/ReadinessScore';
import RecommendationCard from '@/components/advisor/RecommendationCard';
import LoadingState from '@/components/common/LoadingState';
import { AlertCircle, BookOpen, ShieldAlert } from 'lucide-react';

export default function PQCAdvisor() {
  const [recommendations, setRecommendations] = useState<PQCRecommendation[]>([]);
  const [categories, setCategories] = useState<MigrationCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [recs, cats] = await Promise.all([
          getRecommendations(),
          getMigrationCategories()
        ]);
        setRecommendations(recs);
        setCategories(cats);
      } catch (error) {
        console.error("Error fetching advisor data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto text-white">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Post-Quantum Migration Advisor</h1>
        <p className="text-gray-400">Assess your organization's post-quantum readiness and plan migration.</p>
      </div>

      {isLoading ? (
        <LoadingState message="Loading readiness data..." />
      ) : (
        <>
          <div className="bg-surface-100 rounded-lg p-6 border border-surface-200">
            <ReadinessScore score={42} categories={categories} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-100 rounded-lg p-6 border border-surface-200">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <BookOpen className="text-brand-500" size={20} />
                Why migrate?
              </h2>
              <div className="text-gray-300 space-y-3 text-sm">
                <p>The development of cryptographically relevant quantum computers (CRQCs) threatens widely used public-key cryptography.</p>
                <p>NIST has standardized primary post-quantum algorithms, including ML-KEM, ML-DSA, and SLH-DSA.</p>
                <p>Migration should be planned based on data sensitivity and lifetime, not by universally applying a single algorithm.</p>
              </div>
            </div>

            <div className="bg-surface-100 rounded-lg p-6 border border-surface-200">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <AlertCircle className="text-brand-500" size={20} />
                Migration Considerations
              </h2>
              <ul className="text-gray-300 space-y-2 text-sm list-disc pl-5">
                <li>Hybrid modes (combining classical and PQC) are recommended for transition.</li>
                <li>Performance impact (larger key sizes and signatures).</li>
                <li>Hardware support and firmware update capabilities.</li>
                <li>Third-party dependency readiness.</li>
              </ul>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <ShieldAlert className="text-brand-500" size={24} />
              Recommendations
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendations.map(rec => (
                <RecommendationCard key={rec.id} recommendation={rec} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
