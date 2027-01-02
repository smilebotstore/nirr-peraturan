import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import { fetchRegulationBook } from './api/client';

export default function App() {
  const [book, setBook] = useState(null);

  useEffect(() => {
    fetchRegulationBook('rules-nusantara')
      .then((data) => setBook(data.regulation || null))
      .catch(() => {});
  }, []);

  return (
    <Routes>
      <Route path="/" element={<HomePage book={book} />} />
      <Route path="/buku/:slug" element={<HomePage book={book} startOpen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
