'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { authAPI } from '@/lib/api';
import { validators } from '@/lib/validation';

export default function LoginPage() {
  const router = useRouter();
  const { setAuth, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setErrors({});

    // Validate form
    const emailError = validators.email(email);
    const passwordError = validators.password(password);
    
    if (emailError || passwordError) {
      setErrors({
        email: emailError || '',
        password: passwordError || '',
      });
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.login({ email, password });
      if (response.success) {
        setAuth(response.data.user, response.data.token);
        router.push('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-background-light p-4 dark:bg-background-dark">
      <div className="w-full max-w-md">
        <div className="w-full rounded-xl bg-white p-6 shadow-sm dark:bg-gray-800 sm:p-8 md:p-10">
          <div className="flex flex-col items-center gap-4">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              EduMitra
            </h1>
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Welcome Back
              </h2>
              <p className="mt-1 text-base text-gray-600 dark:text-gray-400">
                Sign in to manage your dashboard.
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <label className="flex flex-col flex-1">
                <p className="text-base font-medium text-gray-900 pb-2 dark:text-white">
                  Email Address
                </p>
                <input
                  className={`form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 focus:outline-0 focus:ring-2 focus:ring-primary/50 border ${
                    errors.email
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-gray-300 dark:border-gray-600'
                  } bg-white focus:border-primary h-12 placeholder:text-gray-400 p-3 text-base font-normal dark:bg-gray-700 dark:text-white dark:placeholder-gray-500 dark:focus:border-primary dark:focus:ring-primary/50`}
                  placeholder="Enter your email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors({ ...errors, email: '' });
                  }}
                  onBlur={() => {
                    const error = validators.email(email);
                    if (error) setErrors({ ...errors, email: error });
                  }}
                  required
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.email}
                  </p>
                )}
              </label>
              <label className="flex flex-col flex-1">
                <div className="flex items-center justify-between pb-2">
                  <p className="text-base font-medium text-gray-900 dark:text-white">
                    Password
                  </p>
                  <a
                    className="text-sm font-medium text-primary hover:underline"
                    href="#"
                  >
                    Forgot Password?
                  </a>
                </div>
                <div className="flex w-full flex-1 items-stretch">
                  <input
                    className={`form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-l-lg text-gray-900 focus:outline-0 focus:ring-2 focus:ring-primary/50 border ${
                      errors.password
                        ? 'border-red-500 dark:border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    } bg-white focus:border-primary h-12 placeholder:text-gray-400 p-3 border-r-0 pr-2 text-base font-normal dark:bg-gray-700 dark:text-white dark:placeholder-gray-500 dark:focus:border-primary dark:focus:ring-primary/50`}
                    placeholder="Enter your password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors({ ...errors, password: '' });
                    }}
                    onBlur={() => {
                      const error = validators.password(password);
                      if (error) setErrors({ ...errors, password: error });
                    }}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    className="text-gray-500 flex border border-gray-300 bg-white items-center justify-center px-3 rounded-r-lg border-l-0 hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-600"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <span className="material-symbols-outlined text-xl">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-primary px-6 text-base font-semibold text-white transition-colors duration-200 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Need to register as admin?{' '}
              <Link
                href="/admin/register"
                className="font-medium text-primary hover:underline"
              >
                Register
              </Link>
            </p>
          </div>

          <div className="mt-8 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              © 2024 EduMitra. All Rights Reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

