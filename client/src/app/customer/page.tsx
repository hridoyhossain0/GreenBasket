"use client";

import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchCustomerOverview } from '@/lib/api';

export default function CustomerDashboard() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['customer', 'overview'],
    queryFn: async () => {
      const res = await fetch('/api/v1/customer/overview', {
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(
          isError ? (error instanceof Error ? error.message : 'Unknown error') : 'Failed to load overview'
        );
      }
      return res.json();
    },
    staleTime: 30_000,
    retry: 2,
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense fallback={
        <div className="min-h-[600px] flex flex-col items-center justify-center py-12">
          <Loader2 className="w-16 h-16 text-gray-400 mb-4" />
          <span className="text-gray-600">Loading customer dashboard...</span>
        </div>
      }>
        <div className="max-w-2xl mx-auto px-4">
          {isLoading && (
            <div className="min-h-[600px] flex flex-col items-center justify-center py-12">
              <Loader2 className="w-16 h-16 text-gray-400 mb-4" />
              <span className="text-gray-600">Loading customer dashboard...</span>
            </div>
          )}
          {isError && (
            <div className="bg-red-100 text-red-800 p-6 rounded-lg max-w-md mx-auto mb-6">
              <h3 className="font-medium mb-2">Error</h3>
              <p className="text-sm">
                {error instanceof Error ? error.message : 'Failed to load customer dashboard. Please try again.'}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Retry
              </button>
            </div>
          )}
          {data && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatsCard
                title="Total Orders"
                value={data.totalOrders?.toString() ?? '0'}
                trend="+12.5%"
                className="bg-white"
              />
              <StatsCard
                title="Pending Orders"
                value={data.pendingOrders?.toString() ?? '0'}
                trend="+8.3%"
                className="bg-white"
              />
              <StatsCard
                title="Completed Orders"
                value={data.completedOrders?.toString() ?? '0'}
                trend="+5.7%"
                className="bg-white"
              />
              <StatsCard
                title="Cancelled Orders"
                value={data.cancelledOrders?.toString() ?? '0'}
                trend="+3.2%"
                className="bg-white"
              />
              <StatsCard
                title="Recent Revenue"
                value={data.totalRevenueMinor !== undefined ? (data.totalRevenueMinor / 100).toLocaleString() + ' BDT' : '0 BDT'}
                trend="+15.2%"
                className="bg-white"
              />
            </div>
          )}
        </div>
      </Suspense>
    </div>
  );
}

interface StatsCardProps {
  title: string;
  value: string;
  trend?: string;
  className?: string;
}

function StatsCard({ title, value, trend, className }: StatsCardProps) {
  return (
    <div className={`p-5 rounded-lg ${className || 'bg-white'} shadow-sm border border-gray-200 transition-colors hover:bg-gray-50}`}>
      <p className="text-sm text-gray-500 uppercase tracking-wider mb-1">{title}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {trend && (
        <p className="text-sm mt-1">
          <span className="text-green-500">{trend}</span>
        </p>
      )}
    </div>
  );
}