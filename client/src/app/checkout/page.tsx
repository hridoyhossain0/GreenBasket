"use client";

import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { formatPrice } from '@/lib/utils';

export default function CheckoutPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['checkout', 'session'],
    queryFn: async () => {
      const res = await fetch('/api/v1/payments/session', {
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(
          isError ? (error instanceof Error ? error.message : 'Unknown error') : 'Failed to create checkout session'
        );
      }
      return res.json();
    },
    staleTime: 30_000,
    retry: 2,
  });

  if (isLoading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center py-12">
        <Loader2 className="w-16 h-16 text-gray-400 mb-4" />
        <span className="text-gray-600">Creating checkout session...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-red-100 text-red-800 p-6 rounded-lg max-w-md mx-auto mb-6">
        <h3 className="font-medium mb-2">Error</h3>
        <p className="text-sm">
          {error instanceof Error ? error.message : 'Failed to create checkout session. Please try again.'}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-red-100 text-red-800 p-6 rounded-lg max-w-md mx-auto">
        <h3 className="font-medium mb-2">Error</h3>
        <p>No checkout data available</p>
      </div>
    );
  }

  const { orderId, paymentUrl, orderStatus } = data;

  return (
    <div className="py-8">
      <div className="max-w-2xl mx-auto px-4">
        {orderStatus === 'pending' && paymentUrl ? (
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Payment Required</h2>
            <p className="text-gray-600 mb-8">
              Please complete your payment to proceed with order {orderId}.
            </p>
            <a
              href={paymentUrl}
              className="w-full py-3 rounded-lg bg-blue-600 text-white font-medium text-lg hover:bg-blue-700 transition-colors"
              target="_blank"
              rel="noopener noreferrer"
            >
              Pay with SSLCommerz
            </a>
          </div>
        ) : orderStatus === 'success' ? (
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-green-600 mb-6">Payment Successful!</h2>
            <p className="text-gray-600 mb-4">
              Your payment of ৳ {formatPrice(data.paymentAmountMinor)} has been received successfully.
            </p>
            <p className="text-gray-500 text-sm mb-8">
              Order <strong>{data.orderId}</strong> is now being processed.
            </p>
            <button
              onClick={() => window.location.href='/orders'}
              className="inline-block px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
            >
              View Order
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-red-600 mb-6">Payment Failed</h2>
            <p className="text-gray-600 mb-4">
              Your payment could not be completed. Please try again or contact support.
            </p>
            <button
              onClick={() => window.location.href='/cart'}
              className="inline-block px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
            >
              Return to Cart
            </button>
          </div>
        )}
      </div>
    </div>
  );
}