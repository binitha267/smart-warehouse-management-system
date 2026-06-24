import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();

  const [isRegister, setIsRegister] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLogin = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    try {
      const res = await axios.post(
        'http://localhost:4002/auth/login',
        {
          email,
          password,
        }
      );

      login(res.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
        'Invalid credentials'
      );
    }
  };

  const handleRegister = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    try {
      await axios.post(
        'http://localhost:4002/auth/register',
        {
          name,
          email,
          password,
        }
      );

      setSuccess(
        'Account created successfully. Please login.'
      );

      setIsRegister(false);

      setName('');
      setPassword('');
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
        'Registration failed'
      );
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded shadow p-6 mt-10">

      <h2 className="text-2xl font-bold mb-4">
        Smart Warehouse
      </h2>

      {error && (
        <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-100 text-green-700 p-2 rounded mb-3">
          {success}
        </div>
      )}

      <form
        onSubmit={
          isRegister
            ? handleRegister
            : handleLogin
        }
        className="space-y-4"
      >
        {isRegister && (
          <input
            className="w-full border p-2 rounded"
            placeholder="Full Name"
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
            required
          />
        )}

        <input
          className="w-full border p-2 rounded"
          placeholder="Email"
          value={email}
          onChange={(e) =>
            setEmail(e.target.value)
          }
          required
        />

        <input
          type="password"
          className="w-full border p-2 rounded"
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
          required
        />

        <button
          type="submit"
          className="w-full bg-black text-white py-2 rounded"
        >
          {isRegister
            ? 'Create Account'
            : 'Login'}
        </button>
      </form>

      <div className="mt-4 text-center">
        <button
          onClick={() =>
            setIsRegister(!isRegister)
          }
          className="text-blue-600 underline"
        >
          {isRegister
            ? 'Already have an account? Login'
            : "Don't have an account? Create Account"}
        </button>
      </div>
    </div>
  );
}
