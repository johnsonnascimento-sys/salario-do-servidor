import React from 'react';
import { Navigate } from 'react-router-dom';
import { useUserAuth } from '../hooks/user/useUserAuth';
import AdminMfaCard from './Admin/AdminMfaCard';

interface AdminRouteProps {
  children: React.ReactNode;
}

export default function AdminRoute({ children }: AdminRouteProps) {
  const {
    user,
    loading,
    isAdmin,
    isAdminCandidate,
    needsMfaChallenge,
    currentAal,
    hasVerifiedTotp,
    verifiedTotpFactors,
    allMfaFactors,
    refreshAdminAccess,
  } = useUserAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-secondary-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isAdminCandidate && needsMfaChallenge) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <AdminMfaCard
          mode="challenge"
          currentAal={currentAal}
          hasVerifiedTotp={hasVerifiedTotp}
          verifiedFactors={verifiedTotpFactors}
          allFactors={allMfaFactors}
          onVerifiedOrUpdated={refreshAdminAccess}
        />
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/minha-area" replace />;
  }

  return <>{children}</>;
}
